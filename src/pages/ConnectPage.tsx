import { ArrowLeft, ExternalLink, LockKeyhole, Sheet, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field } from '../components/ui'
import { useFinanceStore } from '../stores/finance-store'

export function ConnectPage() {
  const navigate = useNavigate()
  const enterDemo = useFinanceStore((state) => state.enterDemo)
  const [spreadsheetId, setSpreadsheetId] = useState('')
  const [configuration, setConfiguration] = useState<'checking' | 'ready' | 'missing' | 'unavailable'>('checking')
  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/config', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('API_UNAVAILABLE')
        const result = await response.json() as { googleOAuthConfigured?: boolean }
        setConfiguration(result.googleOAuthConfigured ? 'ready' : 'missing')
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setConfiguration('unavailable')
      })
    return () => controller.abort()
  }, [])
  const validSpreadsheetId = /^[a-zA-Z0-9-_]{20,}$/.test(spreadsheetId.trim())
  const oauthConfigured = configuration === 'ready'
  return <main className="connect-page"><div className="connect-wrap">
    <button className="back-button" onClick={() => navigate('/')}><ArrowLeft /> Back</button>
    <div className="connect-heading"><span className="connect-icon"><Sheet /></span><p className="eyebrow">Secure setup</p><h1>Connect your Google Sheet</h1><p>SpendSync writes only to the spreadsheet you choose. Your sheet remains private in your Google Drive.</p></div>
    <Card className="connect-card"><h2>Choose how to begin</h2><div className="connect-options">
      <button disabled={!oauthConfigured} onClick={() => { window.location.href = '/api/auth/google?intent=create' }}><span><Sheet /></span><div><strong>Create a new finance sheet</strong><small>We’ll set up formatted tabs for transactions, budgets and summaries.</small></div><ExternalLink /></button>
      <div className="option-divider"><span>or connect an existing sheet</span></div>
      <Field label="Google Spreadsheet ID" error={spreadsheetId && !validSpreadsheetId ? 'Enter a valid Google Spreadsheet ID.' : undefined} hint="Found between /d/ and /edit in the Google Sheets URL"><input value={spreadsheetId} onChange={(event) => setSpreadsheetId(event.target.value)} placeholder="1AbC...xyz" aria-invalid={Boolean(spreadsheetId && !validSpreadsheetId)} /></Field>
      <Button loading={configuration === 'checking'} disabled={!oauthConfigured || !validSpreadsheetId} onClick={() => { window.location.href = `/api/auth/google?intent=connect&spreadsheetId=${encodeURIComponent(spreadsheetId.trim())}` }}>Connect spreadsheet</Button>
    </div>{configuration !== 'ready' && <div className="config-notice"><ShieldCheck /><div><strong>{configuration === 'checking' ? 'Checking secure connection…' : configuration === 'missing' ? 'Google OAuth credentials are not configured' : 'Secure API is not running'}</strong><p>{configuration === 'missing' ? 'Add the server environment variables from .env.example, then restart the application.' : configuration === 'unavailable' ? 'For local Google Sheets access, run the app through `npx vercel dev` instead of the Vite-only development server.' : 'Verifying the server environment without exposing credentials.'}</p></div></div>}</Card>
    <Button variant="secondary" className="demo-button" onClick={async () => { await enterDemo(); navigate('/app') }}>Continue with clearly labeled demo data</Button>
    <p className="oauth-safety"><LockKeyhole />Secure OAuth · Minimum required permissions · Disconnect anytime</p>
  </div></main>
}
