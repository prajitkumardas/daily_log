import { ChartNoAxesColumnIncreasing, Target } from 'lucide-react'
import { Card } from '../components/ui'
import { MonthPicker } from '../components/shared/MonthPicker'
import { monthlyTransactions } from '../lib/finance/calculations'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'

export function InvestmentsPage() {
  const month = useFinanceStore((state) => state.selectedMonth)
  const transactions = useFinanceStore((state) => state.transactions)
  const investments = monthlyTransactions(transactions, month).filter((item) => item.type === 'investment')
  const total = investments.reduce((sum, item) => sum + item.amount, 0)
  const target = 10000
  return <div className="page-stack"><div className="page-header"><div><p className="eyebrow">Grow deliberately</p><h1>Investments</h1></div><MonthPicker /></div>
    <Card className="investment-hero"><span><ChartNoAxesColumnIncreasing /></span><div><small>Total invested</small><strong>{formatCurrency(total)}</strong></div><div><small>Monthly target</small><strong>{formatCurrency(target)}</strong></div><div className="progress-track"><i style={{ width: `${Math.min(100, total / target * 100)}%` }} /></div><b>{Math.round(total / target * 100)}% of target</b></Card>
    <Card className="investment-breakdown-card"><div className="section-heading"><div><p className="eyebrow">Portfolio contributions</p><h2>Investment breakdown</h2></div></div><div className="investment-list">{investments.map((item) => <div key={item.id}><span><ChartNoAxesColumnIncreasing /></span><strong>{item.description}</strong><b>{formatCurrency(item.amount)}</b><small>{total ? Math.round(item.amount / total * 100) : 0}%</small></div>)}</div>{!investments.length && <div className="empty-inline"><Target /><p>No investments recorded for this month.</p></div>}</Card>
  </div>
}
