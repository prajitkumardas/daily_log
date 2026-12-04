import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { db } from '../lib/database'
import { demoBudgets, demoProfile, demoTransactions } from '../lib/demo-data'
import { isDuplicate } from '../lib/finance/calculations'
import type { Budget, Profile, SheetConnection, SyncOperation, Transaction, UserPreferences } from '../types/finance'

const currentMonth = new Date().toISOString().slice(0, 7)

interface FinanceState {
  profile: Profile | null
  connection: SheetConnection | null
  transactions: Transaction[]
  budgets: Budget[]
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
  addTransaction: (input: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'version' | 'syncStatus'>) => Promise<Transaction>
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>
  upsertBudget: (category: string, amount: number) => Promise<void>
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
  selectedMonth: currentMonth,
  preferences: defaultPreferences,
  hydrated: false,
  setSelectedMonth: (selectedMonth) => set({ selectedMonth }),
  setAppearance: (appearance) => set((state) => ({ preferences: { ...state.preferences, appearance } })),
  toggleHideAmounts: () => set((state) => ({ preferences: { ...state.preferences, hideAmounts: !state.preferences.hideAmounts } })),
  enterDemo: async () => {
    await db.transaction('rw', db.transactions, db.budgets, async () => {
      await db.transactions.bulkPut(demoTransactions)
      await db.budgets.bulkPut(demoBudgets)
    })
    set({ profile: demoProfile, transactions: demoTransactions, budgets: demoBudgets, hydrated: true })
  },
  setAccount: (profile, connection) => set({ profile, connection, hydrated: false }),
  resetAccount: () => set({ profile: null, connection: null, transactions: [], budgets: [], hydrated: true }),
  hydrateUserData: async () => {
    const userId = get().profile?.id
    if (!userId) { set({ hydrated: true }); return }
    const [transactions, budgets] = await Promise.all([
      db.transactions.where('userId').equals(userId).toArray(),
      db.budgets.where('userId').equals(userId).toArray(),
    ])
    set({ transactions, budgets, hydrated: true })
  },
  addTransaction: async (input) => {
    const userId = get().profile?.id
    if (!userId) throw new Error('Sign in before adding a transaction.')
    const now = new Date().toISOString()
    const transaction: Transaction = { ...input, id: crypto.randomUUID(), userId, createdAt: now, updatedAt: now, version: 1, syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    if (isDuplicate(transaction, get().transactions)) throw new Error('A matching transaction already exists.')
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
    const existing = get().budgets.find((item) => item.userId === userId && item.month === get().selectedMonth && item.category === category)
    const budget: Budget = { id: existing?.id ?? crypto.randomUUID(), userId, month: get().selectedMonth, category, amount, updatedAt: new Date().toISOString(), syncStatus: get().profile?.demo ? 'synced' : 'pending' }
    await db.budgets.put(budget)
    if (!get().profile?.demo) await queueOperation({ userId, entityId: budget.id, entity: 'budget', action: 'upsert', payload: budget })
    set((state) => ({ budgets: existing ? state.budgets.map((item) => item.id === budget.id ? budget : item) : [...state.budgets, budget] }))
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
