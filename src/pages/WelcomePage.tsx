import { ArrowRight, BarChart3, Check, CircleDollarSign, Cloud, LockKeyhole, Sheet, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Button } from '../components/ui'
import { useFinanceStore } from '../stores/finance-store'

export function WelcomePage() {
  const navigate = useNavigate()
  const enterDemo = useFinanceStore((state) => state.enterDemo)
  const openDemo = async () => { await enterDemo(); navigate('/app') }
  return <main className="welcome-page">
    <section className="welcome-copy">
      <div className="welcome-brand"><CircleDollarSign />SpendSync</div>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}>
        <p className="welcome-kicker"><Sparkles size={16} /> Your money. Your data. Your Google Sheet.</p>
        <h1>Take control of your everyday finances.</h1>
        <p className="welcome-lede">Track spending, manage budgets and understand your money while keeping your financial records in a spreadsheet you own.</p>
        <ul><li><Check />Private Google Sheet storage</li><li><Check />Works offline and syncs later</li><li><Check />Clear insights without financial clutter</li></ul>
        <div className="welcome-actions"><Button onClick={() => navigate('/login')}>Log in or sign up <ArrowRight size={18} /></Button><Button variant="secondary" onClick={openDemo}>Explore demo</Button></div>
        <small className="privacy-note"><LockKeyhole size={14} /> Your Google credentials are never stored in the browser.</small>
      </motion.div>
    </section>
    <section className="welcome-visual" aria-label="SpendSync preview">
      <div className="visual-glow" />
      <motion.div className="preview-card preview-main" initial={{ opacity: 0, y: 30, rotate: 1 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ delay: .15 }}>
        <span>Net cash flow</span><strong>₹64,900</strong><div className="preview-chart">{[35, 48, 52, 70, 64, 88].map((height) => <i key={height} style={{ height: `${height}%` }} />)}</div><div><small>Income <b>₹72,500</b></small><small>Outflow <b>₹7,600</b></small></div>
      </motion.div>
      <motion.div className="preview-card preview-sheet" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .3 }}><span className="sheet-icon"><Sheet /></span><div><strong>Google Sheets</strong><small>Connected securely</small></div><Check /></motion.div>
      <motion.div className="preview-card preview-stat" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .4 }}><BarChart3 /><div><strong>58.5%</strong><small>Monthly budget used</small></div></motion.div>
      <div className="trust-pills"><span><Cloud />Offline ready</span><span><LockKeyhole />Private by design</span></div>
    </section>
  </main>
}
