import type { Budget, Profile, Transaction } from '../types/finance'

export const demoProfile: Profile = {
  id: 'demo-user',
  name: 'Rahul Verma',
  email: 'demo@spendsync.app',
  demo: true,
}

const now = new Date()
const currentMonth = now.toISOString().slice(0, 7)
const day = (value: number) => `${currentMonth}-${String(value).padStart(2, '0')}`

export const demoTransactions: Transaction[] = [
  ['MF', 3100, 'Investment', 6, 'investment'],
  ['LIC', 2000, 'Investment', 4, 'investment'],
  ['PO', 1000, 'Investment', 3, 'investment'],
  ['PF', 1500, 'Investment', 2, 'investment'],
  ['Salary', 72500, 'Salary', 1, 'income'],
  ['Fresh basket', 1260, 'Food', 5, 'expense'],
  ['Coffee with team', 480, 'Outside Food', 4, 'expense'],
  ['Electricity bill', 1480, 'Bills', 3, 'expense'],
  ['Metro card', 780, 'Travel', 2, 'expense'],
] .map(([description, amount, category, date, type], index) => ({
  id: `demo-${index + 1}`,
  userId: 'demo-user',
  description: String(description),
  amount: Number(amount),
  category: String(category),
  date: day(Number(date)),
  type: type as Transaction['type'],
  paymentMethod: index < 5 ? 'Bank Transfer' : 'UPI',
  createdAt: `${day(Number(date))}T09:30:00.000Z`,
  updatedAt: `${day(Number(date))}T09:30:00.000Z`,
  version: 1,
  syncStatus: 'synced',
}))

export const demoBudgets: Budget[] = [
  ['Investment', 4000],
  ['Food', 3000],
  ['Outside Food', 2000],
  ['Bills', 2500],
  ['Travel', 1500],
] .map(([category, amount], index) => ({
  id: `budget-${index + 1}`,
  userId: 'demo-user',
  month: currentMonth,
  category: String(category),
  amount: Number(amount),
  updatedAt: now.toISOString(),
  syncStatus: 'synced',
}))
