import { useEffect } from 'react'
import { Download, RefreshCw, WifiOff, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../ui'
import { useOnlineStatus } from '../../hooks/use-online-status'
import { type InstallPromptEvent, usePwaStore } from '../../stores/pwa-store'

export function PwaPrompts() {
  const online = useOnlineStatus()
  const installPrompt = usePwaStore((state) => state.installPrompt)
  const setInstallPrompt = usePwaStore((state) => state.setInstallPrompt)
  const markInstalled = usePwaStore((state) => state.markInstalled)
  const requestInstall = usePwaStore((state) => state.requestInstall)
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW()
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent) }
    const installed = () => markInstalled()
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', installed)
    return () => { window.removeEventListener('beforeinstallprompt', capture); window.removeEventListener('appinstalled', installed) }
  }, [markInstalled, setInstallPrompt])
  return <>
    {!online && <div className="offline-toast"><WifiOff /> You’re offline. New entries will sync when you reconnect.</div>}
    {needRefresh && <div className="update-toast"><div><RefreshCw /><span><strong>A new version of SpendSync is available.</strong><small>Pending records remain safely stored.</small></span></div><div><Button onClick={() => void updateServiceWorker(true)}>Update now</Button><button onClick={() => setNeedRefresh(false)}>Later</button></div></div>}
    {installPrompt && <div className="install-toast"><Download /><div><strong>Install SpendSync</strong><small>Open faster and track expenses offline.</small></div><Button onClick={() => void requestInstall()}>Install</Button><button aria-label="Dismiss install prompt" onClick={() => setInstallPrompt(null)}><X /></button></div>}
  </>
}
