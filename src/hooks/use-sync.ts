import { useEffect } from 'react'
import { synchronizePending } from '../services/sync-service'
import { useFinanceStore } from '../stores/finance-store'

export function useSync() {
  const profileId = useFinanceStore((state) => state.profile?.id)
  const connectionId = useFinanceStore((state) => state.connection?.spreadsheetId)
  useEffect(() => {
    if (!profileId || !connectionId) return
    const sync = () => { void synchronizePending() }
    const onVisibility = () => { if (document.visibilityState === 'visible') sync() }
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', onVisibility)
    const interval = window.setInterval(sync, 5 * 60 * 1000)
    sync()
    return () => { window.removeEventListener('online', sync); document.removeEventListener('visibilitychange', onVisibility); window.clearInterval(interval) }
  }, [connectionId, profileId])
}
