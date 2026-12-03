import { AlertTriangle, CheckCircle2, Pencil, Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { budgetProgress, totalBudget } from '../lib/finance/calculations'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'
import { Button, Card } from '../components/ui'
import { MonthPicker } from '../components/shared/MonthPicker'

export function BudgetsPage() {
  const month = useFinanceStore((state) => state.selectedMonth)
  const budgets = useFinanceStore((state) => state.budgets)
  const transactions = useFinanceStore((state) => state.transactions)
  const upsertBudget = useFinanceStore((state) => state.upsertBudget)
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const progress = budgetProgress(budgets, transactions, month)
  const total = totalBudget(budgets, month)
  const spent = progress.reduce((sum, item) => sum + item.spent, 0)
  return <div className="page-stack">
    <div className="page-header"><div><p className="eyebrow">Plan with confidence</p><h1>Monthly budget</h1></div><MonthPicker /></div>
    <Card className="budget-hero"><div className="budget-target-icon"><Target /></div><div><span>Total budget</span><strong>{formatCurrency(total)}</strong></div><div><span>Remaining</span><strong>{formatCurrency(Math.max(0, total - spent))}</strong></div><div className="budget-progress-wide"><span>Spent: {formatCurrency(spent)}</span><b>{total ? Math.round(spent / total * 100) : 0}%</b><div className="progress-track"><i style={{ width: `${Math.min(100, total ? spent / total * 100 : 0)}%` }} /></div></div></Card>
    <div className="section-heading"><div><p className="eyebrow">Category limits</p><h2>Your budgets</h2></div><Button variant="secondary" onClick={() => setAdding((value) => !value)}><Plus size={17} /> Add budget</Button></div>
    {adding && <Card className="budget-create-card"><form className="budget-create-form" onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const category = String(data.get('category') ?? '').trim()
      const amount = Number(data.get('amount'))
      if (!category || !Number.isFinite(amount) || amount <= 0) return
      await upsertBudget(category, amount)
      setAdding(false)
    }}><label><span>Category</span><input name="category" required maxLength={80} placeholder="e.g. Healthcare" /></label><label><span>Monthly limit</span><input name="amount" type="number" required min="1" step="1" placeholder="₹ 2,000" /></label><Button type="submit">Save budget</Button></form></Card>}
    <section className="budget-list">{progress.map((budget) => <Card key={budget.id} className="budget-item">
      <span className={`budget-category-icon ${budget.percentage > 100 ? 'danger' : ''}`}>{budget.percentage > 100 ? <AlertTriangle /> : <CheckCircle2 />}</span>
      <div className="budget-item-main"><div><strong>{budget.category}</strong><span>{formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}</span></div><div className="progress-track"><span className={budget.percentage > 100 ? 'over' : ''} style={{ width: `${Math.min(100, budget.percentage)}%` }} /></div><small>{Math.round(budget.percentage)}% used{budget.percentage > 100 ? ` · Over by ${formatCurrency(budget.spent - budget.amount)}` : ''}</small></div>
      {editing === budget.id ? <form className="inline-budget-form" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); void upsertBudget(budget.category, Number(data.get('amount'))); setEditing(null) }}><input name="amount" type="number" min="1" defaultValue={budget.amount} aria-label={`${budget.category} budget amount`} /><Button type="submit">Save</Button></form> : <button className="icon-button" aria-label={`Edit ${budget.category} budget`} onClick={() => setEditing(budget.id)}><Pencil size={17} /></button>}
    </Card>)}</section>
  </div>
}
