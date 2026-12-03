import { Check, ExternalLink, RefreshCw, Sheet, ShieldCheck, Unplug } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { usePendingCount } from '../hooks/use-pending-count'
import { synchronizePending } from '../services/sync-service'
import { useFinanceStore } from '../stores/finance-store'

export function SheetsPage() {
  const navigate = useNavigate()
  const connection = useFinanceStore((state) => state.connection)
  const demo = useFinanceStore((state) => state.profile?.demo)
  const pending = usePendingCount()
  const [syncing, setSyncing] = useState(false)
  if (!connection) return <div className="page-stack"><div className="page-header"><div><p className="eyebrow">Private storage</p><h1>Google Sheets</h1></div></div><Card className="sheets-empty"><span><Sheet /></span><h2>{demo ? 'Demo mode is local only' : 'Connect your Google Sheet'}</h2><p>{demo ? 'Demo records are stored only in this browser and never presented as live Google synchronization.' : 'Choose or create a private spreadsheet to synchronize transactions, budgets and summaries.'}</p><Button onClick={() => { window.location.href = '/connect' }}>{demo ? 'Connect a real account' : 'Connect Google Sheets'}</Button></Card></div>
  return <div className="page-stack"><div className="page-header"><div><p className="eyebrow">Private storage</p><h1>Google Sheets</h1></div></div><Card className="sheets-connected"><span className="sheet-logo"><Sheet /></span><i><Check /></i><h2>Connected to Google Sheets</h2><p>Your financial records synchronize with your selected private spreadsheet.</p><div className="connection-details"><div><Sheet /><span><small>Spreadsheet</small><strong>{connection.spreadsheetName}</strong></span><a href={connection.spreadsheetUrl} target="_blank" rel="noreferrer" aria-label="Open spreadsheet"><ExternalLink /></a></div><div><ShieldCheck /><span><small>Google account</small><strong>{connection.connectedEmail}</strong></span></div><div><RefreshCw /><span><small>Pending records</small><strong>{pending}</strong></span></div></div><Button loading={syncing} onClick={async () => { setSyncing(true); await synchronizePending(); setSyncing(false) }}><RefreshCw /> Sync now</Button><Button variant="secondary" onClick={() => navigate('/connect')}><Unplug /> Change spreadsheet</Button></Card></div>
}
