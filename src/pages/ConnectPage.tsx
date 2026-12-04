import { ArrowLeft, ExternalLink, LockKeyhole, Sheet, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field } from '../components/ui'
import { beginGoogleAuthorization } from '../services/account-service'
import { useAuthStore } from '../stores/auth-store'
import { useFinanceStore } from '../stores/finance-store'

export function ConnectPage() {
  const navigate = useNavigate()
  const connection = useFinanceStore((state) => state.connection)
  const resetAccount = useFinanceStore((state) => state.resetAccount)
  const signOut = useAuthStore((state) => state.signOut)
  const [spreadsheetId, setSpreadsheetId] = useState('')
  const [configuration, setConfiguration] = useState<'checking' | 'ready' | 'missing' | 'unavailable'>('checking')
  const [submitting, setSubmitting] = useState<'create' | 'connect' | null>(null)
  const [submitError, setSubmitError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/config', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('API_UNAVAILABLE')
        const result = await response.json() as { accountAuthConfigured?: boolean; googleOAuthConfigured?: boolean }
        setConfiguration(result.accountAuthConfigured && result.googleOAuthConfigured ? 'ready' : 'missing')
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setConfiguration('unavailable')
      })
    return () => controller.abort()
  }, [])
  const validSpreadsheetId = /^[a-zA-Z0-9-_]{20,}$/.test(spreadsheetId.trim())
  const oauthConfigured = configuration === 'ready'
  const authorize = async (intent: 'create' | 'connect') => {
    setSubmitting(intent)
    setSubmitError('')
    try {
      const url = await beginGoogleAuthorization(intent, intent === 'connect' ? spreadsheetId.trim() : undefined)
      window.location.assign(url)
    } catch (error: unknown) {
      setSubmitError(error instanceof Error ? error.message : 'Could not start Google authorization.')
      setSubmitting(null)
    }
  }
  const leaveSetup = async () => {
    if (connection) {
      navigate('/settings')
      return
    }
    await signOut()
    resetAccount()
    navigate('/login', { replace: true })
  }
  return <main className="connect-page"><div className="connect-wrap">
    <button className="back-button" onClick={() => void leaveSetup()}><ArrowLeft /> {connection ? 'Back to settings' : 'Sign out'}</button>
    <div className="connect-heading"><span className="connect-icon"><Sheet /></span><p className="eyebrow">{connection ? 'Update connection' : 'One-time setup'}</p><h1>{connection ? 'Change your Google Sheet' : 'Connect your Google Sheet'}</h1><p>This connection is securely saved to your account and automatically restored when you sign in on another device.</p></div>
    <Card className="connect-card"><h2>Choose how to begin</h2><div className="connect-options">
      <button disabled={!oauthConfigured || submitting !== null} onClick={() => void authorize('create')}><span><Sheet /></span><div><strong>{submitting === 'create' ? 'Connecting to Google…' : 'Create a new finance sheet'}</strong><small>We’ll set up formatted tabs for transactions, budgets and summaries.</small></div><ExternalLink /></button>
      <div className="option-divider"><span>or connect an existing sheet</span></div>
      <Field label="Google Spreadsheet ID" error={spreadsheetId && !validSpreadsheetId ? 'Enter a valid Google Spreadsheet ID.' : undefined} hint="Found between /d/ and /edit in the Google Sheets URL"><input value={spreadsheetId} onChange={(event) => setSpreadsheetId(event.target.value)} placeholder="1AbC...xyz" aria-invalid={Boolean(spreadsheetId && !validSpreadsheetId)} /></Field>
      <Button loading={submitting === 'connect' || configuration === 'checking'} disabled={!oauthConfigured || !validSpreadsheetId || submitting !== null} onClick={() => void authorize('connect')}>Connect spreadsheet</Button>
      {submitError && <p className="field-error" role="alert">{submitError}</p>}
    </div>{configuration !== 'ready' && <div className="config-notice"><ShieldCheck /><div><strong>{configuration === 'checking' ? 'Checking secure connection…' : configuration === 'missing' ? 'Account or Google credentials are not configured' : 'Secure API is not running'}</strong><p>{configuration === 'missing' ? 'Add the Supabase and Google server variables from .env.example, then restart the application.' : configuration === 'unavailable' ? 'For local account and Google Sheets access, run the app through `npm run dev:vercel`.' : 'Verifying the server environment without exposing credentials.'}</p></div></div>}</Card>
    <p className="oauth-safety"><LockKeyhole />Secure OAuth · Minimum required permissions · Disconnect anytime</p>
  </div></main>
}
