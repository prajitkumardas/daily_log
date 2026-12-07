import { ArrowDownLeft, ArrowUpRight, ChartNoAxesColumnIncreasing, Eye, EyeOff, Lightbulb, Plus, Target, TrendingDown, TrendingUp, WalletCards } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { budgetProgress, spendingByCategory, summarize, totalBudget } from '../lib/finance/calculations'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'
import { Card, IconButton } from '../components/ui'
import { MonthPicker } from '../components/shared/MonthPicker'
import { SyncBadge } from '../components/shared/SyncBadge'
import { TransactionRow } from '../components/shared/TransactionRow'

const chartColors = ['#7c3aed', '#2563eb', '#f59e0b', '#14b8a6', '#ef4444']

export function DashboardPage() {
  const navigate = useNavigate()
  const profile = useFinanceStore((state) => state.profile)
  const transactions = useFinanceStore((state) => state.transactions)
  const budgets = useFinanceStore((state) => state.budgets)
  const categories = useFinanceStore((state) => state.categories)
  const month = useFinanceStore((state) => state.selectedMonth)
  const hidden = useFinanceStore((state) => state.preferences.hideAmounts)
  const toggleHidden = useFinanceStore((state) => state.toggleHideAmounts)
  const summary = summarize(transactions, month)
  const breakdown = spendingByCategory(transactions, month).map((item) => ({ ...item, name: categories.find((category) => category.id === item.categoryId)?.name ?? item.name }))
  const progress = budgetProgress(budgets, transactions, month)
  const budget = totalBudget(budgets, month)
  const spent = progress.reduce((sum, item) => sum + item.spent, 0)
  const visibleAmount = (amount: number) => hidden ? '••••••' : formatCurrency(amount)
  return <motion.div className="page-stack" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-header dashboard-header">
      <div><p className="eyebrow">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}</p><h1>{profile?.name.split(' ')[0] ?? 'there'} <span aria-hidden="true">👋</span></h1></div>
      <div className="header-actions"><SyncBadge /><MonthPicker /></div>
    </div>
    <Card className="cash-flow-card">
      <div className="cash-flow-top"><span>Net cash flow</span><IconButton aria-label={hidden ? 'Show financial amounts' : 'Hide financial amounts'} onClick={toggleHidden}>{hidden ? <EyeOff size={18} /> : <Eye size={18} />}</IconButton></div>
      <strong className="hero-amount">{visibleAmount(summary.cashFlow)}</strong>
      <div className="cash-flow-grid">
        <div><span><TrendingUp size={16} /> Income</span><strong>{visibleAmount(summary.income)}</strong></div>
        <div><span><TrendingDown size={16} /> Outflow</span><strong>{visibleAmount(summary.outflow)}</strong></div>
        <div className="mini-bars" aria-hidden="true">{[32, 48, 40, 62, 78, 92].map((height) => <i key={height} style={{ height: `${height}%` }} />)}</div>
      </div>
    </Card>
    <section className="quick-actions" aria-label="Quick actions">
      <button onClick={() => navigate('/transactions/new?type=expense')}><span className="quick-icon expense"><ArrowUpRight /></span><strong>Expense</strong><small>Log spending</small></button>
      <button onClick={() => navigate('/transactions/new?type=income')}><span className="quick-icon income"><ArrowDownLeft /></span><strong>Income</strong><small>Add earnings</small></button>
      <button onClick={() => navigate('/transactions/new?type=investment')}><span className="quick-icon investment"><ChartNoAxesColumnIncreasing /></span><strong>Invest</strong><small>Track growth</small></button>
      <button onClick={() => navigate('/budgets')}><span className="quick-icon budget"><Target /></span><strong>Budget</strong><small>Plan limits</small></button>
    </section>
    <div className="dashboard-grid">
      <Card className="budget-overview">
        <div className="section-heading"><div><p className="eyebrow">Monthly plan</p><h2>Budget overview</h2></div><Link to="/budgets">Manage</Link></div>
        <div className="budget-numbers"><strong>{visibleAmount(spent)}</strong><span>of {visibleAmount(budget)}</span><b>{budget ? Math.round(spent / budget * 100) : 0}%</b></div>
        <div className="progress-track"><span style={{ width: `${Math.min(100, budget ? spent / budget * 100 : 0)}%` }} /></div>
        <p>{visibleAmount(Math.max(0, budget - spent))} remaining this month</p>
      </Card>
      <Card className="breakdown-card">
        <div className="section-heading"><div><p className="eyebrow">Where it went</p><h2>Spending breakdown</h2></div><Link to="/analytics">Details</Link></div>
        {breakdown.length ? <div className="breakdown-content">
          <div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={breakdown} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2}>{breakdown.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip formatter={(value) => formatCurrency(Number(value))} /></PieChart></ResponsiveContainer><span><b>{hidden ? '••••' : formatCurrency(summary.outflow)}</b><small>Total</small></span></div>
          <div className="legend">{breakdown.slice(0, 4).map((item, index) => <div key={item.name}><i style={{ background: chartColors[index] }} /><span>{item.name}</span><strong>{hidden ? '••••' : formatCurrency(item.value)}</strong></div>)}</div>
        </div> : <div className="empty-inline"><WalletCards /><p>No spending for this month yet.</p></div>}
      </Card>
      <Card className="recent-card">
        <div className="section-heading"><div><p className="eyebrow">Latest activity</p><h2>Recent transactions</h2></div><Link to="/transactions">View all</Link></div>
        <div className="transaction-list">{transactions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}</div>
        {!transactions.length && <div className="empty-state"><WalletCards /><h3>No transactions yet</h3><p>Add your first entry to start seeing your monthly picture.</p><button className="button button-primary" onClick={() => navigate('/transactions/new')}><Plus size={18} /> Add transaction</button></div>}
      </Card>
      <Card className="insight-card"><span className="insight-icon"><Lightbulb /></span><div><p className="eyebrow">Smart insight</p><h2>{summary.income ? `${Math.round(summary.outflow / summary.income * 100)}% of income allocated` : 'Add income to unlock insights'}</h2><p>{summary.income ? `You have ${visibleAmount(Math.max(0, summary.cashFlow))} left after expenses and investments.` : 'Your insights are calculated privately from your saved records.'}</p></div></Card>
    </div>
  </motion.div>
}
