export type TransactionType = 'expense' | 'income' | 'investment'
export type SyncStatus = 'synced' | 'pending' | 'syncing' | 'failed' | 'conflict'
export type PaymentMethod = 'UPI' | 'Cash' | 'Credit Card' | 'Debit Card' | 'Bank Transfer' | 'Other'

export interface Transaction {
  id: string
  userId: string
  type: TransactionType
  amount: number
  date: string
  category: string
  description: string
  paymentMethod: PaymentMethod
  notes?: string
  createdAt: string
  updatedAt: string
  version: number
  syncStatus: SyncStatus
}

export interface Budget {
  id: string
  userId: string
  month: string
  category: string
  amount: number
  updatedAt: string
  syncStatus: SyncStatus
}

export interface SyncOperation {
  id: string
  userId: string
  entityId: string
  entity: 'transaction' | 'budget'
  action: 'upsert' | 'delete'
  payload?: Transaction | Budget
  createdAt: string
  attempts: number
  idempotencyKey: string
  lastError?: string
}

export interface UserPreferences {
  currency: 'INR' | 'USD' | 'EUR' | 'GBP'
  locale: string
  timeZone: string
  monthStartDay: number
  defaultPaymentMethod: PaymentMethod
  appearance: 'light' | 'dark' | 'system'
  hideAmounts: boolean
}

export interface Profile {
  id: string
  name: string
  email: string
  picture?: string
  demo: boolean
}

export interface SheetConnection {
  spreadsheetId: string
  spreadsheetName: string
  spreadsheetUrl: string
  connectedEmail: string
  lastSyncedAt?: string
}
