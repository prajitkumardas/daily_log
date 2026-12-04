import { useEffect, useState } from 'react'
import { Check, LoaderCircle, ShieldAlert } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { loadAccount } from '../services/account-service'
import { useFinanceStore } from '../stores/finance-store'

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
  const setAccount = useFinanceStore((state) => state.setAccount)
  useEffect(() => {
    const complete = async () => {
      const callbackError = search.get('error')
      if (callbackError) throw new Error(callbackErrors[callbackError] ?? 'Google authorization was cancelled or could not be completed.')
      const account = await loadAccount()
      setAccount(account.profile, account.connection)
      navigate(account.connection ? '/app' : '/connect', { replace: true })
    }
    void complete().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Connection failed.'))
  }, [navigate, search, setAccount])
  return <main className="connect-page"><Card className="auth-complete">{error ? <><ShieldAlert /><h1>Connection needs attention</h1><p>{error}</p><Button onClick={() => navigate('/connect')}>Try again</Button></> : <><LoaderCircle className="spin" /><h1>Securing your connection</h1><p>We’re validating your account and spreadsheet access.</p><span><Check /> Tokens remain server-side</span></>}</Card></main>
}
