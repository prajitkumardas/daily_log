import { endOfMonth, isWithinInterval, parseISO, startOfMonth } from 'date-fns'
import type { Budget, Transaction } from '../../types/finance'

export const inMonth = (date: string, month: string) => {
  const parsed = parseISO(`${month}-01`)
  return isWithinInterval(parseISO(date), { start: startOfMonth(parsed), end: endOfMonth(parsed) })
}

export const monthlyTransactions = (transactions: Transaction[], month: string) =>
  transactions.filter((transaction) => inMonth(transaction.date, month))

export const summarize = (transactions: Transaction[], month: string) => {
  const filtered = monthlyTransactions(transactions, month)
  const income = filtered.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
  const expenses = filtered.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
  const investments = filtered.filter((item) => item.type === 'investment').reduce((sum, item) => sum + item.amount, 0)
  return { income, expenses, investments, outflow: expenses + investments, cashFlow: income - expenses - investments }
}

export const spendingByCategory = (transactions: Transaction[], month: string) => {
  const totals = new Map<string, { categoryId?: string; name: string; value: number }>()
  monthlyTransactions(transactions, month)
    .filter((item) => item.type === 'expense')
    .forEach((item) => {
      const key = item.categoryId ?? item.category
      const current = totals.get(key)
      totals.set(key, { categoryId: item.categoryId, name: item.category, value: (current?.value ?? 0) + item.amount })
    })
  return [...totals.entries()]
    .map(([, item]) => item)
    .sort((a, b) => b.value - a.value)
}

export const budgetProgress = (budgets: Budget[], transactions: Transaction[], month: string) => {
  const spending = new Map(spendingByCategory(transactions, month).map((item) => [item.categoryId ?? item.name, item.value]))
  return budgets
    .filter((budget) => budget.month === month)
    .map((budget) => { const spent = spending.get(budget.categoryId ?? budget.category) ?? 0; return { ...budget, spent, percentage: budget.amount ? (spent / budget.amount) * 100 : 0 } })
}

export const totalBudget = (budgets: Budget[], month: string) =>
  budgets.filter((budget) => budget.month === month).reduce((sum, budget) => sum + budget.amount, 0)

export const isDuplicate = (candidate: Pick<Transaction, 'id' | 'amount' | 'date' | 'type' | 'description'>, transactions: Transaction[]) =>
  transactions.some((transaction) => transaction.id === candidate.id || (
    transaction.amount === candidate.amount &&
    transaction.date === candidate.date &&
    transaction.type === candidate.type &&
    transaction.description.trim().toLowerCase() === candidate.description.trim().toLowerCase()
  ))
