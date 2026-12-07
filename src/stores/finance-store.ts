import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { db } from '../lib/database'
import { createDefaultCategories, findCategory } from '../lib/categories'
import { demoBudgets, demoProfile, demoTransactions } from '../lib/demo-data'
import { isDuplicate } from '../lib/finance/calculations'
import type { Budget, Category, Profile, SheetConnection, SyncOperation, Transaction, TransactionType, UserPreferences } from '../types/finance'

const currentMonth = new Date().toISOString().slice(0, 7)

interface FinanceState {
  profile: Profile | null
  connection: SheetConnection | null
  transactions: Transaction[]
  budgets: Budget[]
  categories: Category[]
  selectedMonth: string
  preferences: UserPreferences
  hydrated: boolean
  setSelectedMonth: (month: string) => void
  setAppearance: (appearance: UserPreferences['appearance']) => void
  toggleHideAmounts: () => void
  enterDemo: () => Promise<void>
  setAccount: (profile: Profile, connection: SheetConnection | null) => void
  resetAccount: () => void
  hydrateUserData: () => Promise<void>
  addTransaction: (input: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'version' | 'syncStatus'>, options?: { allowDuplicate?: boolean }) => Promise<Transaction>
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>
  upsertBudget: (category: string, amount: number) => Promise<void>
  deleteBudget: (id: string) => Promise<void>
  addCategory: (input: { name: string; type: TransactionType; icon: string; color: string; description?: string }) => Promise<Category>
  updateCategory: (id: string, updates: Pick<Category, 'name' | 'icon' | 'color' | 'description'>) => Promise<Category>
  setCategoryActive: (id: string, active: boolean) => Promise<void>
  moveCategory: (id: string, direction: -1 | 1) => Promise<void>
  setConnection: (connection: SheetConnection | null) => void
}

const defaultPreferences: UserPreferences = {
  currency: 'INR', locale: 'en-IN', timeZone: 'Asia/Kolkata', monthStartDay: 1,
  defaultPaymentMethod: 'UPI', appearance: 'system', hideAmounts: false,
}

const queueOperation = async (operation: Omit<SyncOperation, 'id' | 'createdAt' | 'attempts' | 'idempotencyKey'>) => {
  const id = crypto.randomUUID()
  await db.syncQueue.add({ ...operation, id, createdAt: new Date().toISOString(), attempts: 0, idempotencyKey: `${operation.userId}:${operation.entity}:${operation.entityId}:${operation.action}:${id}` })
}

export const useFinanceStore = create<FinanceState>()(persist((set, get) => ({
  profile: null,
  connection: null,
  transactions: [],
  budgets: [],
  categories: [],
  selectedMonth: currentMonth,
  preferences: defaultPreferences,
  hydrated: false,
  setSelectedMonth: (selectedMonth) => set({ selectedMonth }),
  setAppearance: (appearance) => set((state) => ({ preferences: { ...state.preferences, appearance } })),
  toggleHideAmounts: () => set((state) => ({ preferences: { ...state.preferences, hideAmounts: !state.preferences.hideAmounts } })),
  enterDemo: async () => {
    const categories = createDefaultCategories(demoProfile.id, true)
    const transactions = demoTransactions.map((item) => ({ ...item, categoryId: findCategory(categories, item.type, item.category)?.id }))
    const budgets = demoBudgets.map((item) => ({ ...item, categoryId: findCategory(categories, 'expense', item.category)?.id ?? findCategory(categories, 'investment', item.category)?.id }))
    await db.transaction('rw', db.transactions, db.budgets, db.categories, async () => {
      await db.transactions.bulkPut(transactions)
      await db.budgets.bulkPut(budgets)
      await db.categories.bulkPut(categories)
    })
    set({ profile: demoProfile, transactions, budgets, categories, hydrated: true })
  },
  setAccount: (profile, connection) => set({ profile, connection, hydrated: false }),
  resetAccount: () => set({ profile: null, connection: null, transactions: [], budgets: [], categories: [], hydrated: true }),
  hydrateUserData: async () => {
    const userId = get().profile?.id
    if (!userId) { set({ hydrated: true }); return }
    let [transactions, budgets, categories] = await Promise.all([
      db.transactions.where('userId').equals(userId).toArray(),
      db.budgets.where('userId').equals(userId).toArray(),
      db.categories.where('userId').equals(userId).toArray(),
    ])
    if (!categories.length) {
      categories = createDefaultCategories(userId, Boolean(get().profile?.demo))
      await db.categories.bulkPut(categories)
      if (!get().profile?.demo) await Promise.all(categories.map((category) => queueOperation({ userId, entityId: category.id, entity: 'category', action: 'upsert', payload: category })))
    }
    const legacyTransactionIds = new Set(transactions.filter((item) => !item.categoryId).map((item) => item.id))
    const legacyBudgetIds = new Set(budgets.filter((item) => !item.categoryId).map((item) => item.id))
    transactions = transactions.map((item) => item.categoryId ? item : ({ ...item, categoryId: findCategory(categories, item.type, item.category)?.id, syncStatus: get().profile?.demo ? item.syncStatus : 'pending' }))
    budgets = budgets.map((item) => item.categoryId ? item : ({ ...item, categoryId: findCategory(categories, 'expense', item.category)?.id, syncStatus: get().profile?.demo ? item.syncStatus : 'pending' }))
    await db.transaction('rw', db.transactions, db.budgets, async () => {
      await db.transactions.bulkPut(transactions)
      await db.budgets.bulkPut(budgets)
    })
    if (!get().profile?.demo) {
      await Promise.all([
        ...transactions.filter((item) => legacyTransactionIds.has(item.id) && item.categoryId).map((item) => queueOperation({ userId, entityId: item.id, entity: 'transaction', action: 'upsert', payload: { ...item, syncStatus: 'pending' } })),
        ...budgets.filter((item) => legacyBudgetIds.has(item.id) && item.categoryId).map((item) => queueOperation({ userId, entityId: item.id, entity: 'budget', action: 'upsert', payload: { ...item, syncStatus: 'pending' } })),
      ])
    }
    set({ transactions, budgets, categories, hydrated: true })
  },
  addTransaction: async (input, options) => {
    const userId = get().profile?.id
    if (!userId) throw new Error('Sign in before adding a transaction.')
    const now = new Date().toISOString()
    const transaction: Transaction = { ...input, id: crypto.randomUUID(), userId, createdAt: now, updatedAt: now, version: 1, syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    if (!options?.allowDuplicate && isDuplicate(transaction, get().transactions)) throw new Error('A matching transaction already exists.')
    await db.transactions.add(transaction)
    if (!get().profile?.demo) await queueOperation({ userId, entityId: transaction.id, entity: 'transaction', action: 'upsert', payload: transaction })
    set((state) => ({ transactions: [transaction, ...state.transactions] }))
    return transaction
  },
  updateTransaction: async (id, updates) => {
    const current = get().transactions.find((item) => item.id === id)
    if (!current) throw new Error('Transaction not found.')
    const transaction: Transaction = { ...current, ...updates, id, updatedAt: new Date().toISOString(), version: current.version + 1, syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    await db.transactions.put(transaction)
    if (!get().profile?.demo) await queueOperation({ userId: current.userId, entityId: id, entity: 'transaction', action: 'upsert', payload: transaction })
    set((state) => ({ transactions: state.transactions.map((item) => item.id === id ? transaction : item) }))
  },
  deleteTransaction: async (id) => {
    const transaction = get().transactions.find((item) => item.id === id)
    if (!transaction) return
    await db.transactions.delete(id)
    if (!get().profile?.demo) await queueOperation({ userId: transaction.userId, entityId: id, entity: 'transaction', action: 'delete' })
    set((state) => ({ transactions: state.transactions.filter((item) => item.id !== id) }))
  },
  upsertBudget: async (category, amount) => {
    const userId = get().profile?.id
    if (!userId) throw new Error('Sign in before updating a budget.')
    const selectedCategory = get().categories.find((item) => item.id === category && item.type === 'expense')
    if (!selectedCategory) throw new Error('Choose an active expense category.')
    const existing = get().budgets.find((item) => item.userId === userId && item.month === get().selectedMonth && (item.categoryId === category || (!item.categoryId && item.category === selectedCategory.name)))
    const budget: Budget = { id: existing?.id ?? crypto.randomUUID(), userId, month: get().selectedMonth, category: selectedCategory.name, categoryId: selectedCategory.id, amount, updatedAt: new Date().toISOString(), syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    await db.budgets.put(budget)
    if (!get().profile?.demo) await queueOperation({ userId, entityId: budget.id, entity: 'budget', action: 'upsert', payload: budget })
    set((state) => ({ budgets: existing ? state.budgets.map((item) => item.id === budget.id ? budget : item) : [...state.budgets, budget] }))
  },
  deleteBudget: async (id) => {
    const budget = get().budgets.find((item) => item.id === id)
    const userId = get().profile?.id
    if (!budget || !userId || budget.userId !== userId) throw new Error('Budget not found.')
    await db.budgets.delete(id)
    if (!get().profile?.demo) await queueOperation({ userId, entityId: id, entity: 'budget', action: 'delete' })
    set((state) => ({ budgets: state.budgets.filter((item) => item.id !== id) }))
  },
  addCategory: async (input) => {
    const userId = get().profile?.id
    if (!userId) throw new Error('Sign in before adding a category.')
    const name = input.name.trim().replace(/\s+/g, ' ')
    if (!name) throw new Error('Enter a category name.')
    if (get().categories.some((item) => item.type === input.type && item.name.toLowerCase() === name.toLowerCase())) throw new Error('A category with this name already exists for this transaction type.')
    const now = new Date().toISOString()
    const category: Category = { ...input, name, description: input.description?.trim(), id: crypto.randomUUID(), userId, isDefault: false, active: true, displayOrder: get().categories.filter((item) => item.type === input.type).length, createdAt: now, updatedAt: now, syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    await db.categories.add(category)
    if (!get().profile?.demo) await queueOperation({ userId, entityId: category.id, entity: 'category', action: 'upsert', payload: category })
    set((state) => ({ categories: [...state.categories, category] }))
    return category
  },
  updateCategory: async (id, updates) => {
    const current = get().categories.find((item) => item.id === id)
    if (!current) throw new Error('Category not found.')
    const name = updates.name.trim().replace(/\s+/g, ' ')
    if (!name) throw new Error('Enter a category name.')
    if (get().categories.some((item) => item.id !== id && item.type === current.type && item.name.toLowerCase() === name.toLowerCase())) throw new Error('A category with this name already exists for this transaction type.')
    const category: Category = { ...current, ...updates, name, description: updates.description?.trim(), updatedAt: new Date().toISOString(), syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    await db.categories.put(category)
    if (!get().profile?.demo) await queueOperation({ userId: current.userId, entityId: id, entity: 'category', action: 'upsert', payload: category })
    set((state) => ({ categories: state.categories.map((item) => item.id === id ? category : item) }))
    return category
  },
  setCategoryActive: async (id, active) => {
    const current = get().categories.find((item) => item.id === id)
    if (!current) throw new Error('Category not found.')
    const category: Category = { ...current, active, updatedAt: new Date().toISOString(), syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    await db.categories.put(category)
    if (!get().profile?.demo) await queueOperation({ userId: current.userId, entityId: id, entity: 'category', action: 'upsert', payload: category })
    set((state) => ({ categories: state.categories.map((item) => item.id === id ? category : item) }))
  },
  moveCategory: async (id, direction) => {
    const current = get().categories.find((item) => item.id === id)
    if (!current) throw new Error('Category not found.')
    const ordered = get().categories.filter((item) => item.type === current.type && item.active === current.active).sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
    const currentIndex = ordered.findIndex((item) => item.id === id)
    const swap = ordered[currentIndex + direction]
    if (!swap) return
    const now = new Date().toISOString()
    const pending = get().profile?.demo ? 'synced' as const : 'pending' as const
    const moved = { ...current, displayOrder: swap.displayOrder, updatedAt: now, syncStatus: pending }
    const displaced = { ...swap, displayOrder: current.displayOrder, updatedAt: now, syncStatus: pending }
    await db.categories.bulkPut([moved, displaced])
    if (!get().profile?.demo) await Promise.all([moved, displaced].map((category) => queueOperation({ userId: category.userId, entityId: category.id, entity: 'category', action: 'upsert', payload: category })))
    set((state) => ({ categories: state.categories.map((item) => item.id === moved.id ? moved : item.id === displaced.id ? displaced : item) }))
  },
  setConnection: (connection) => set({ connection }),
}), {
  name: 'spendsync-preferences',
  version: 2,
  partialize: (state) => ({
    preferences: state.preferences,
    selectedMonth: state.selectedMonth,
    profile: state.profile?.demo ? state.profile : null,
  }),
}))
