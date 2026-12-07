import { describe, expect, it } from 'vitest'
import { budgetProgress, inMonth, isDuplicate, spendingByCategory, summarize, totalBudget } from '../src/lib/finance/calculations'
import { formatCurrency } from '../src/lib/format'
import type { Budget, Transaction } from '../src/types/finance'

const transaction = (overrides: Partial<Transaction>): Transaction => ({
  id: crypto.randomUUID(), userId: 'u1', type: 'expense', amount: 100, date: '2026-06-10', category: 'Food', description: 'Lunch', paymentMethod: 'UPI', createdAt: '2026-06-10T10:00:00Z', updatedAt: '2026-06-10T10:00:00Z', version: 1, syncStatus: 'synced', ...overrides,
})
const budget = (overrides: Partial<Budget>): Budget => ({ id: crypto.randomUUID(), userId: 'u1', month: '2026-06', category: 'Food', amount: 500, updatedAt: '2026-06-01T00:00:00Z', syncStatus: 'synced', ...overrides })

describe('financial calculations', () => {
  const transactions = [
    transaction({ type: 'income', amount: 5000, category: 'Salary', description: 'Salary' }),
    transaction({ amount: 900 }),
    transaction({ type: 'investment', amount: 1000, category: 'PF', description: 'PF' }),
    transaction({ amount: 999, date: '2026-05-31' }),
  ]
  it('calculates monthly income, expenses, investments and cash flow', () => {
    expect(summarize(transactions, '2026-06')).toEqual({ income: 5000, expenses: 900, investments: 1000, outflow: 1900, cashFlow: 3100 })
  })
  it('filters exact financial month boundaries', () => {
    expect(inMonth('2026-06-01', '2026-06')).toBe(true)
    expect(inMonth('2026-06-30', '2026-06')).toBe(true)
    expect(inMonth('2026-07-01', '2026-06')).toBe(false)
  })
  it('groups expense spending by category without treating investments as spending', () => expect(spendingByCategory(transactions, '2026-06')).toEqual([{ categoryId: undefined, name: 'Food', value: 900 }]))
  it('calculates category and total budgets', () => {
    const budgets = [budget({}), budget({ id: 'b2', category: 'PF', amount: 1500 })]
    expect(totalBudget(budgets, '2026-06')).toBe(2000)
    expect(budgetProgress(budgets, transactions, '2026-06').map(({ category, spent, percentage }) => ({ category, spent, percentage }))).toEqual([{ category: 'Food', spent: 900, percentage: 180 }, { category: 'PF', spent: 0, percentage: 0 }])
  })
  it('prevents same-id and matching duplicate submissions', () => {
    expect(isDuplicate(transactions[1], transactions)).toBe(true)
    expect(isDuplicate({ ...transactions[1], id: 'new-id', description: ' lunch ' }, transactions)).toBe(true)
  })
  it('formats INR safely for display', () => expect(formatCurrency(64900)).toMatch(/₹\s?64,900/))
})
