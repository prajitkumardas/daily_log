import Dexie, { type EntityTable } from 'dexie'
import type { Budget, SyncOperation, Transaction } from '../types/finance'

class SpendSyncDatabase extends Dexie {
  transactions!: EntityTable<Transaction, 'id'>
  budgets!: EntityTable<Budget, 'id'>
  syncQueue!: EntityTable<SyncOperation, 'id'>

  constructor() {
    super('spendsync')
    this.version(1).stores({
      transactions: 'id, userId, date, type, syncStatus, [userId+date]',
      budgets: 'id, userId, month, category, syncStatus, [userId+month]',
      syncQueue: 'id, userId, entityId, createdAt, [userId+createdAt], &idempotencyKey',
    })
  }
}

export const db = new SpendSyncDatabase()

export const clearUserData = async (userId: string) => {
  await db.transaction('rw', db.transactions, db.budgets, db.syncQueue, async () => {
    await db.transactions.where('userId').equals(userId).delete()
    await db.budgets.where('userId').equals(userId).delete()
    await db.syncQueue.where('userId').equals(userId).delete()
  })
}
