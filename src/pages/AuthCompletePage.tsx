import { useEffect, useState } from 'react'
import { Check, LoaderCircle, ShieldAlert } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { useFinanceStore } from '../stores/finance-store'
import type { Profile, SheetConnection } from '../types/finance'

interface SessionResponse { profile: Profile; connection: SheetConnection | null }

const callbackErrors: Record<string, string> = {
  state: 'Your secure sign-in session expired or its cookie was blocked. Return to the connection page and start again in the same browser.',
  token: 'Google could not complete sign-in. Verify the OAuth client and production callback URL, then try again.',
  profile: 'SpendSync could not load your Google account profile. Confirm that the profile permissions were approved.',
  spreadsheet: 'SpendSync could not access or update that spreadsheet. Confirm the selected Google account has Editor access, then try again.',
  session: 'SpendSync connected to Google but could not create the secure application session. Please try again.',
}

export function AuthCompletePage() {
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const [error, setError] = useState('')
  const setConnection = useFinanceStore((state) => state.setConnection)
  useEffect(() => {
    const complete = async () => {
      const callbackError = search.get('error')
      if (callbackError) throw new Error(callbackErrors[callbackError] ?? 'Google authorization was cancelled or could not be completed.')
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
