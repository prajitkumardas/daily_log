import { useEffect, useState } from 'react'
import { Check, LoaderCircle, ShieldAlert } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { useFinanceStore } from '../stores/finance-store'
import type { Profile, SheetConnection } from '../types/finance'

interface SessionResponse { profile: Profile; connection: SheetConnection | null }

export function AuthCompletePage() {
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const [error, setError] = useState('')
  const setConnection = useFinanceStore((state) => state.setConnection)
  useEffect(() => {
    const complete = async () => {
      if (search.get('error')) throw new Error('Google authorization was cancelled or could not be completed.')
      const response = await fetch('/api/auth/session', { credentials: 'same-origin' })
      if (!response.ok) throw new Error('Your secure session could not be loaded. Please try connecting again.')
      const session = await response.json() as SessionResponse
      useFinanceStore.setState({ profile: session.profile, connection: session.connection, hydrated: false })
      setConnection(session.connection)
      navigate(session.connection ? '/app' : '/sheets', { replace: true })
    }
    void complete().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Connection failed.'))
  }, [navigate, search, setConnection])
  return <main className="connect-page"><Card className="auth-complete">{error ? <><ShieldAlert /><h1>Connection needs attention</h1><p>{error}</p><Button onClick={() => navigate('/connect')}>Try again</Button></> : <><LoaderCircle className="spin" /><h1>Securing your connection</h1><p>We’re validating your account and spreadsheet access.</p><span><Check /> Tokens remain server-side</span></>}</Card></main>
}
