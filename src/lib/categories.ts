import type { Category, TransactionType } from '../types/finance'

type CategorySeed = Pick<Category, 'name' | 'type' | 'icon' | 'color'>

const expense: Array<Omit<CategorySeed, 'type'>> = [
  ['Food & Dining', 'Utensils', '#f97316'], ['Groceries', 'ShoppingBasket', '#16a34a'],
  ['Transportation', 'CarFront', '#2563eb'], ['Fuel', 'Fuel', '#f59e0b'], ['Bike Maintenance', 'Bike', '#64748b'],
  ['Shopping', 'ShoppingBag', '#ec4899'], ['Rent', 'House', '#4f46e5'], ['Bills & Utilities', 'ReceiptText', '#ca8a04'],
  ['Electricity', 'Zap', '#f59e0b'], ['Mobile & Internet', 'Wifi', '#0891b2'], ['Healthcare', 'HeartPulse', '#dc2626'],
  ['Medicines', 'Pill', '#e11d48'], ['Entertainment', 'Clapperboard', '#9333ea'], ['Subscriptions', 'Repeat', '#7c3aed'],
  ['Travel', 'Plane', '#0284c7'], ['Education', 'GraduationCap', '#4f46e5'], ['Personal Care', 'Scissors', '#db2777'],
  ['Fitness', 'Dumbbell', '#16a34a'], ['Insurance', 'ShieldCheck', '#0d9488'], ['EMI & Loans', 'Landmark', '#475569'],
  ['Gifts & Donations', 'Gift', '#ec4899'], ['Family', 'Users', '#9333ea'], ['Pets', 'PawPrint', '#d97706'],
  ['Taxes', 'FileText', '#475569'], ['Home Maintenance', 'Wrench', '#ea580c'], ['Miscellaneous', 'Ellipsis', '#64748b'],
].map(([name, icon, color]) => ({ name, icon, color }))

const income: Array<Omit<CategorySeed, 'type'>> = [
  ['Salary', 'BriefcaseBusiness', '#16a34a'], ['Freelance', 'Laptop', '#2563eb'], ['Business', 'Store', '#4f46e5'],
  ['Bonus', 'Award', '#d97706'], ['Rental Income', 'House', '#0d9488'], ['Interest', 'Percent', '#0891b2'],
  ['Dividends', 'ChartPie', '#9333ea'], ['Cashback', 'Wallet', '#16a34a'], ['Refund', 'Undo2', '#2563eb'],
  ['Gifts Received', 'Gift', '#ec4899'], ['Other Income', 'CirclePlus', '#64748b'],
].map(([name, icon, color]) => ({ name, icon, color }))

const investment: Array<Omit<CategorySeed, 'type'>> = [
  ['Mutual Funds', 'ChartPie', '#2563eb'], ['Stocks', 'TrendingUp', '#16a34a'], ['SIP', 'CalendarClock', '#4f46e5'],
  ['Fixed Deposit', 'Landmark', '#0d9488'], ['Recurring Deposit', 'Repeat', '#0891b2'], ['Gold', 'Coins', '#d97706'],
  ['PPF', 'ShieldCheck', '#16a34a'], ['NPS', 'Umbrella', '#9333ea'], ['ETFs', 'ChartNoAxesCombined', '#2563eb'],
  ['Cryptocurrency', 'Bitcoin', '#ea580c'], ['Real Estate', 'Building2', '#475569'], ['Other Investments', 'Layers', '#64748b'],
].map(([name, icon, color]) => ({ name, icon, color }))

const seeds: CategorySeed[] = [
  ...expense.map((item) => ({ ...item, type: 'expense' as const })),
  ...income.map((item) => ({ ...item, type: 'income' as const })),
  ...investment.map((item) => ({ ...item, type: 'investment' as const })),
]

const slug = (value: string) => value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const createDefaultCategories = (userId: string, synced: boolean): Category[] => {
  const now = new Date().toISOString()
  return seeds.map((seed, displayOrder) => ({
    ...seed, id: `default-${seed.type}-${slug(seed.name)}`, userId, description: '', isDefault: true,
    active: true, displayOrder, createdAt: now, updatedAt: now, syncStatus: synced ? 'synced' : 'pending',
  }))
}

const aliases: Record<string, string> = {
  food: 'Food & Dining', 'outside food': 'Food & Dining', bills: 'Bills & Utilities', health: 'Healthcare',
  other: 'Miscellaneous', 'mutual fund': 'Mutual Funds', pf: 'PPF', lic: 'Insurance', 'post office': 'Other Investments',
  gift: 'Gifts Received', investment: 'Other Investments',
}

export const findCategory = (categories: Category[], type: TransactionType, name: string) => {
  const normalized = name.trim().toLowerCase()
  const target = aliases[normalized]?.toLowerCase() ?? normalized
  return categories.find((category) => category.type === type && category.name.toLowerCase() === target)
}

export const categoryColors = ['#2563eb', '#4f46e5', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#d97706', '#16a34a', '#0d9488', '#0891b2', '#475569', '#64748b']

export const categoryIconNames = ['Utensils', 'ShoppingBasket', 'CarFront', 'Fuel', 'Bike', 'ShoppingBag', 'House', 'ReceiptText', 'Zap', 'Wifi', 'HeartPulse', 'Pill', 'Clapperboard', 'Repeat', 'Plane', 'GraduationCap', 'Scissors', 'Dumbbell', 'ShieldCheck', 'Landmark', 'Gift', 'Users', 'PawPrint', 'FileText', 'Wrench', 'Ellipsis', 'BriefcaseBusiness', 'Laptop', 'Store', 'Award', 'Percent', 'ChartPie', 'Wallet', 'Undo2', 'CirclePlus', 'TrendingUp', 'CalendarClock', 'Coins', 'Umbrella', 'ChartNoAxesCombined', 'Bitcoin', 'Building2', 'Layers']
