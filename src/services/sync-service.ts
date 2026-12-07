import { db } from '../lib/database'
import { useFinanceStore } from '../stores/finance-store'
import type { SyncOperation } from '../types/finance'
import { z } from 'zod'
import { authenticatedFetch } from './account-service'

const remoteTransactionSchema = z.object({
  id: z.string(), date: z.string(), type: z.enum(['expense', 'income', 'investment']), amount: z.number().positive(),
  category: z.string(), description: z.string(), paymentMethod: z.enum(['UPI', 'Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Other']),
  notes: z.string().optional(), createdAt: z.string(), updatedAt: z.string(), version: z.number(), syncStatus: z.literal('synced'),
})
const remoteBudgetSchema = z.object({ id: z.string(), month: z.string(), category: z.string(), amount: z.number().nonnegative(), updatedAt: z.string(), syncStatus: z.literal('synced') })
const remoteCategorySchema = z.object({
  id: z.string(), name: z.string(), type: z.enum(['expense', 'income', 'investment']), icon: z.string(), color: z.string(),
  description: z.string().optional(), isDefault: z.boolean(), active: z.boolean(), displayOrder: z.number(), createdAt: z.string(), updatedAt: z.string(), syncStatus: z.literal('synced'),
})

const retryable = (status: number) => status === 408 || status === 429 || status >= 500

export async function synchronizePending() {
  const state = useFinanceStore.getState()
  if (!state.profile || state.profile.demo || !state.connection || !navigator.onLine) return { synced: 0, failed: 0 }
  const queue = await db.syncQueue.where('userId').equals(state.profile.id).sortBy('createdAt')
  if (!queue.length) {
    await refreshRemote()
    await useFinanceStore.getState().hydrateUserData()
    return { synced: 0, failed: 0 }
  }
  let synced = 0
  let failed = 0
  const groups = queue.reduce<SyncOperation[][]>((result, operation, index) => {
    if (index % 50 === 0) result.push([])
    result.at(-1)?.push(operation)
    return result
  }, [])
  for (const operations of groups) {
    try {
      const response = await authenticatedFetch('/api/sheets/sync', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spreadsheetId: state.connection.spreadsheetId, operations }),
      })
      if (!response.ok) {
        if (response.status === 401) throw new Error('AUTHORIZATION_REQUIRED')
        if (response.status === 409) {
          const result = await response.json().catch(() => null) as { code?: string } | null
          if (result?.code === 'CONNECTION_INVALID' || result?.code === 'CONNECTION_REQUIRED') useFinanceStore.getState().setConnection(null)
          throw new Error('CONNECTION_REQUIRED')
        }
        if (retryable(response.status)) throw new Error('TEMPORARY_SYNC_FAILURE')
        throw new Error('SYNC_REJECTED')
      }
      const result = await response.json() as { acceptedIds: string[] }
      await db.transaction('rw', db.syncQueue, db.transactions, db.budgets, db.categories, async () => {
        await db.syncQueue.bulkDelete(result.acceptedIds)
        for (const operation of operations.filter((item) => result.acceptedIds.includes(item.id))) {
          if (operation.action === 'upsert') {
            if (operation.entity === 'transaction') await db.transactions.update(operation.entityId, { syncStatus: 'synced' })
            else if (operation.entity === 'budget') await db.budgets.update(operation.entityId, { syncStatus: 'synced' })
            else await db.categories.update(operation.entityId, { syncStatus: 'synced' })
          }
        }
      })
      synced += result.acceptedIds.length
    } catch (error) {
      failed += operations.length
      await Promise.all(operations.map((operation) => db.syncQueue.update(operation.id, { attempts: operation.attempts + 1, lastError: error instanceof Error ? error.message : 'SYNC_FAILED' })))
      break
    }
  }
  if (!failed) await refreshRemote()
  await state.hydrateUserData()
  return { synced, failed }
}

export async function refreshRemote() {
  const state = useFinanceStore.getState()
  if (!state.profile || state.profile.demo || !state.connection || !navigator.onLine) return
  const userId = state.profile.id
  const response = await authenticatedFetch('/api/sheets/refresh')
  if (!response.ok) {
    if (response.status === 409) {
      const error = await response.json().catch(() => null) as { code?: string } | null
      if (error?.code === 'CONNECTION_INVALID' || error?.code === 'CONNECTION_REQUIRED') useFinanceStore.getState().setConnection(null)
    }
    return
  }
  const raw = await response.json() as unknown
  const result = z.object({ transactions: z.array(remoteTransactionSchema.extend({ categoryId: z.string().optional() })), budgets: z.array(remoteBudgetSchema.extend({ categoryId: z.string().optional() })), categories: z.array(remoteCategorySchema).default([]) }).parse(raw)
  await db.transaction('rw', db.transactions, db.budgets, db.categories, async () => {
    for (const remote of result.transactions) {
      const id = String(remote.id)
      const local = await db.transactions.get(id)
      if (local?.syncStatus === 'pending') {
        if (local.updatedAt !== remote.updatedAt) await db.transactions.update(id, { syncStatus: 'conflict' })
        continue
      }
      await db.transactions.put({ ...remote, userId })
    }
    for (const remote of result.budgets) {
      const id = String(remote.id)
      const local = await db.budgets.get(id)
      if (local?.syncStatus === 'pending') {
        if (local.updatedAt !== remote.updatedAt) await db.budgets.update(id, { syncStatus: 'conflict' })
        continue
      }
      await db.budgets.put({ ...remote, userId })
    }
    for (const remote of result.categories) {
      const local = await db.categories.get(remote.id)
      if (local?.syncStatus === 'pending') {
        if (local.updatedAt !== remote.updatedAt) await db.categories.update(remote.id, { syncStatus: 'conflict' })
        continue
      }
      await db.categories.put({ ...remote, userId })
    }
  })
}
