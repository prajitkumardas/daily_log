import { Component, type ReactNode } from 'react'
import { RefreshCw, ShieldAlert } from 'lucide-react'
import { Button, Card } from '../ui'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  failed: boolean
}

async function refreshApplication() {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((registration) => registration.unregister()))
    }
    if ('caches' in window) {
      const keys = await window.caches.keys()
      await Promise.all(keys.map((key) => window.caches.delete(key)))
    }
  } finally {
    window.location.reload()
  }
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <main className="connect-page" role="alert">
      <Card className="auth-complete">
        <ShieldAlert />
        <h1>SpendSync needs a quick refresh</h1>
        <p>The saved app version could not load the latest page. Your local financial records are safe.</p>
        <Button onClick={() => void refreshApplication()}><RefreshCw /> Refresh app</Button>
      </Card>
    </main>
  }
}
