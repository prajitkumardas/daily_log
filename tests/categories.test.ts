import { describe, expect, it } from 'vitest'
import { createDefaultCategories, findCategory } from '../src/lib/categories'

describe('centralized category catalog', () => {
  const categories = createDefaultCategories('user-a', false)

  it('creates stable, unique category identities per transaction type', () => {
    expect(new Set(categories.map((category) => category.id)).size).toBe(categories.length)
    expect(categories.every((category) => category.userId === 'user-a' && category.icon && category.color && category.active)).toBe(true)
  })

  it('does not contain case-insensitive duplicate names within a type', () => {
    const keys = categories.map((category) => `${category.type}:${category.name.toLowerCase()}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('maps legacy names without changing the stable category identity', () => {
    expect(findCategory(categories, 'expense', 'Bills')?.name).toBe('Bills & Utilities')
    expect(findCategory(categories, 'investment', 'Mutual Fund')?.name).toBe('Mutual Funds')
  })
})
