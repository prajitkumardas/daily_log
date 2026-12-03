import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/database'
import { useFinanceStore } from '../stores/finance-store'

export const usePendingCount = () => {
  const userId = useFinanceStore((state) => state.profile?.id)
  return useLiveQuery(() => userId ? db.syncQueue.where('userId').equals(userId).count() : 0, [userId], 0) ?? 0
}
