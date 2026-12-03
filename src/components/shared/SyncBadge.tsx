import { Check, CloudOff, RefreshCw } from 'lucide-react'
import { useOnlineStatus } from '../../hooks/use-online-status'
import { usePendingCount } from '../../hooks/use-pending-count'

export function SyncBadge() {
  const online = useOnlineStatus()
  const pending = usePendingCount()
  const state = !online ? { label: 'Offline', icon: CloudOff, className: 'offline' } : pending ? { label: `${pending} pending`, icon: RefreshCw, className: 'pending' } : { label: 'Synced', icon: Check, className: 'synced' }
  const Icon = state.icon
  return <span className={`sync-badge ${state.className}`} title={state.label}><Icon size={14} aria-hidden="true" /><span>{state.label}</span></span>
}
