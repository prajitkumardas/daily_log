import { AlertTriangle, CheckCircle2, Pencil, Plus, Target, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { budgetProgress, totalBudget } from '../lib/finance/calculations'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'
import { Button, Card } from '../components/ui'
import { MonthPicker } from '../components/shared/MonthPicker'
import { CategoryPicker } from '../components/categories/CategoryPicker'
import { CategoryIcon } from '../components/categories/CategoryIcon'

const statusFor = (percentage: number) => percentage > 100 ? 'Over budget' : percentage === 100 ? 'Limit reached' : percentage >= 90 ? 'Near limit' : percentage >= 75 ? 'Approaching limit' : 'On track'

export function BudgetsPage() {
  const month = useFinanceStore((state) => state.selectedMonth)
  const budgets = useFinanceStore((state) => state.budgets)
  const transactions = useFinanceStore((state) => state.transactions)
  const categories = useFinanceStore((state) => state.categories)
  const upsertBudget = useFinanceStore((state) => state.upsertBudget)
  const deleteBudget = useFinanceStore((state) => state.deleteBudget)
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')
  const closeForm = () => { setAdding(false); setCategoryId(''); setFormError('') }
  const progress = budgetProgress(budgets, transactions, month)
  const total = totalBudget(budgets, month)
  const spent = progress.reduce((sum, item) => sum + item.spent, 0)
  return <div className="page-stack">
    <div className="page-header"><div><p className="eyebrow">Plan with confidence</p><h1>Monthly budget</h1></div><MonthPicker /></div>
    <Card className="budget-hero"><div className="budget-target-icon"><Target /></div><div><span>Total budget</span><strong>{formatCurrency(total)}</strong></div><div><span>Remaining</span><strong>{formatCurrency(total - spent)}</strong></div><div className="budget-progress-wide"><span>Budgeted spending: {formatCurrency(spent)}</span><b>{total ? Math.round(spent / total * 100) : 0}%</b><div className="progress-track"><i style={{ width: `${Math.min(100, total ? spent / total * 100 : 0)}%` }} /></div></div></Card>
    <div className="section-heading"><div><p className="eyebrow">Category limits</p><h2>Your budgets</h2></div><Button variant="secondary" onClick={() => { if (adding) closeForm(); else setAdding(true) }}>{adding ? <X size={17} /> : <Plus size={17} />}{adding ? 'Close form' : 'Add budget'}</Button></div>
    {adding && <Card className="budget-create-card"><div className="budget-form-heading"><div><h3>Add monthly budget</h3><p>Choose an expense category and set its spending limit for this month.</p></div></div><form className="budget-create-form" onSubmit={async (event) => {
      const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null
      if (submitter?.dataset.budgetSubmit !== 'true') return
      event.preventDefault()
      const amount = Number(new FormData(event.currentTarget).get('amount'))
      if (!categoryId) { setFormError('Choose an expense category.'); return }
      if (!Number.isFinite(amount) || amount <= 0) { setFormError('Enter a monthly limit greater than zero.'); return }
      try { await upsertBudget(categoryId, amount); closeForm() }
      catch (error) { setFormError(error instanceof Error ? error.message : 'Could not save this budget.') }
    }}><CategoryPicker type="expense" value={categoryId} onChange={(id) => { setCategoryId(id); setFormError('') }} /><label><span>Monthly limit</span><input name="amount" type="number" required min="0.01" step="0.01" placeholder="₹ 2,000" /></label><div className="budget-form-actions"><Button type="button" variant="secondary" onClick={closeForm}>Cancel</Button><Button type="submit" data-budget-submit="true">Save budget</Button></div>{formError && <p className="form-error" role="alert">{formError}</p>}</form></Card>}
    <section className="budget-list">{progress.map((budget) => {
      const category = categories.find((item) => item.id === budget.categoryId) ?? categories.find((item) => item.type === 'expense' && item.name === budget.category)
      const remaining = budget.amount - budget.spent
      return <Card key={budget.id} className="budget-item">
        {category ? <CategoryIcon icon={category.icon} color={category.color} /> : <span className={`budget-category-icon ${budget.percentage > 100 ? 'danger' : ''}`}>{budget.percentage > 100 ? <AlertTriangle /> : <CheckCircle2 />}</span>}
        <div className="budget-item-main"><div><strong>{category?.name ?? budget.category}</strong><span>{formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}</span></div><div className="progress-track"><span className={budget.percentage > 100 ? 'over' : ''} style={{ width: `${Math.min(100, budget.percentage)}%` }} /></div><small>{statusFor(budget.percentage)} · {remaining >= 0 ? `${formatCurrency(remaining)} remaining` : `${formatCurrency(Math.abs(remaining))} over`}</small></div>
        {editing === budget.id ? <form className="inline-budget-form" onSubmit={async (event) => { event.preventDefault(); const amount = Number(new FormData(event.currentTarget).get('amount')); if (!category?.id || amount <= 0) return; try { await upsertBudget(category.id, amount); setEditing(null); setActionError('') } catch (error) { setActionError(error instanceof Error ? error.message : 'Could not update this budget.') } }}><input name="amount" type="number" min="0.01" step="0.01" defaultValue={budget.amount} aria-label={`${category?.name ?? budget.category} budget amount`} /><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save</Button></form> : <div className="budget-item-actions"><button className="icon-button" aria-label={`Edit ${category?.name ?? budget.category} budget`} onClick={() => setEditing(budget.id)}><Pencil size={17} /></button><button className="icon-button budget-delete-button" aria-label={`Delete ${category?.name ?? budget.category} budget`} onClick={() => { if (confirm(`Delete the ${category?.name ?? budget.category} budget for this month? This will not delete any transactions.`)) void deleteBudget(budget.id).then(() => setActionError('')).catch((error: unknown) => setActionError(error instanceof Error ? error.message : 'Could not delete this budget.')) }}><Trash2 size={17} /></button></div>}
      </Card>
    })}</section>
    {actionError && <p className="form-error budget-action-error" role="alert">{actionError}</p>}
  </div>
}
