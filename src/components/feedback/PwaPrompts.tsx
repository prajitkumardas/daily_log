import { useEffect, useState } from 'react'
import { Download, RefreshCw, WifiOff, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../ui'
import { useOnlineStatus } from '../../hooks/use-online-status'

interface InstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

export function PwaPrompts() {
  const online = useOnlineStatus()
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW()
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent) }
    window.addEventListener('beforeinstallprompt', capture)
    return () => window.removeEventListener('beforeinstallprompt', capture)
  }, [])
  return <>
    {!online && <div className="offline-toast"><WifiOff /> You’re offline. New entries will sync when you reconnect.</div>}
    {needRefresh && <div className="update-toast"><div><RefreshCw /><span><strong>A new version of SpendSync is available.</strong><small>Pending records remain safely stored.</small></span></div><div><Button onClick={() => void updateServiceWorker(true)}>Update now</Button><button onClick={() => setNeedRefresh(false)}>Later</button></div></div>}
    {installPrompt && <div className="install-toast"><Download /><div><strong>Install SpendSync</strong><small>Open faster and track expenses offline.</small></div><Button onClick={async () => { await installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null) }}>Install</Button><button aria-label="Dismiss install prompt" onClick={() => setInstallPrompt(null)}><X /></button></div>}
  </>
}
