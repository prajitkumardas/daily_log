import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Check, IndianRupee } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Button, Card, Field, SelectShell } from '../components/ui'
import { CategoryPicker } from '../components/categories/CategoryPicker'
import { transactionSchema, type TransactionFormValues, type TransactionInput } from '../lib/validation/transaction'
import { useFinanceStore } from '../stores/finance-store'
import type { TransactionType } from '../types/finance'

export function TransactionFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [search] = useSearchParams()
  const existing = useFinanceStore((state) => id ? state.transactions.find((item) => item.id === id) : undefined)
  const duplicate = useFinanceStore((state) => !id && search.get('duplicate') ? state.transactions.find((item) => item.id === search.get('duplicate')) : undefined)
  const source = existing ?? duplicate
  const initialType = (source?.type ?? (['expense', 'income', 'investment'].includes(search.get('type') ?? '') ? search.get('type') : 'expense')) as TransactionType
  const addTransaction = useFinanceStore((state) => state.addTransaction)
  const updateTransaction = useFinanceStore((state) => state.updateTransaction)
  const categories = useFinanceStore((state) => state.categories)
  const initialCategory = categories.find((item) => item.id === source?.categoryId) ?? categories.find((item) => item.type === initialType && item.active)
  const [saved, setSaved] = useState(false)
  const { register, handleSubmit, setValue, setError, control, formState: { errors, isSubmitting } } = useForm<TransactionFormValues, unknown, TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: source ? { type: source.type, amount: source.amount, date: duplicate ? new Date().toISOString().slice(0, 10) : source.date, category: source.category, categoryId: initialCategory?.id ?? '', description: source.description, paymentMethod: source.paymentMethod, notes: source.notes ?? '' } : { type: initialType, amount: 1500, date: new Date().toISOString().slice(0, 10), category: initialCategory?.name ?? '', categoryId: initialCategory?.id ?? '', description: '', paymentMethod: 'UPI', notes: '' },
  })
  const type = useWatch({ control, name: 'type' })
  const categoryId = useWatch({ control, name: 'categoryId' })
  const onCategory = (nextId: string) => { const category = categories.find((item) => item.id === nextId); setValue('categoryId', nextId, { shouldValidate: true }); setValue('category', category?.name ?? '') }
  const onType = (nextType: TransactionType) => { const category = categories.find((item) => item.type === nextType && item.active); setValue('type', nextType); onCategory(category?.id ?? '') }
  const submit = async (input: TransactionInput) => {
    try {
      if (id && existing) await updateTransaction(id, input)
      else await addTransaction(input, { allowDuplicate: Boolean(duplicate) })
      setSaved(true)
      setTimeout(() => navigate(id ? `/transactions/${id}` : '/transactions'), 650)
    } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'Could not save this transaction.' })
    }
  }
  if (id && !existing) return <Navigate to="/transactions" replace />
  return <motion.div className="form-page" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
    <div className="page-header form-header"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={20} /> Back</button><div><p className="eyebrow">{id ? 'Update activity' : duplicate ? 'Review copied activity' : 'Record activity'}</p><h1>{id ? 'Edit transaction' : duplicate ? 'Duplicate transaction' : 'Add transaction'}</h1></div></div>
    <Card className="transaction-form-card"><form onSubmit={handleSubmit(submit)} noValidate>
      <div className="segmented-control" role="tablist" aria-label="Transaction type">{(['expense', 'income', 'investment'] as TransactionType[]).map((item) => <button type="button" key={item} className={type === item ? 'active' : ''} onClick={() => onType(item)} role="tab" aria-selected={type === item}>{item.charAt(0).toUpperCase() + item.slice(1)}</button>)}</div>
      <Field label="Amount" error={errors.amount?.message}><div className="amount-field"><IndianRupee /><input type="number" inputMode="decimal" step="0.01" autoFocus {...register('amount')} aria-invalid={!!errors.amount} /></div></Field>
      <div className="quick-amounts">{[500, 1000, 1500, 2000].map((amount) => <button type="button" key={amount} onClick={() => setValue('amount', amount)}>₹{amount.toLocaleString('en-IN')}</button>)}</div>
      <div className="form-grid">
        <Field label="Date" error={errors.date?.message}><input type="date" {...register('date')} /></Field>
        <div><CategoryPicker type={type} value={categoryId} onChange={onCategory} /><input type="hidden" {...register('category')} /><input type="hidden" {...register('categoryId')} />{(errors.categoryId?.message || errors.category?.message) && <span className="field-error" role="alert">{errors.categoryId?.message ?? errors.category?.message}</span>}</div>
        <Field label="Description" error={errors.description?.message}><input placeholder="What was this for?" {...register('description')} /></Field>
        <Field label="Payment method" error={errors.paymentMethod?.message}><SelectShell><select {...register('paymentMethod')}><option>UPI</option><option>Cash</option><option>Credit Card</option><option>Debit Card</option><option>Bank Transfer</option><option>Other</option></select></SelectShell></Field>
      </div>
      <Field label="Notes (optional)" error={errors.notes?.message}><textarea rows={3} placeholder="Add context or a reminder" {...register('notes')} /></Field>
      {errors.root?.message && <p className="form-error" role="alert">{errors.root.message}</p>}
      <Button type="submit" className="form-submit" loading={isSubmitting}>{id ? 'Save changes' : 'Save transaction'}</Button>
    </form></Card>
    <AnimatePresence>{saved && <motion.div className="success-toast" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Check /> Transaction {id ? 'updated' : 'saved'} securely</motion.div>}</AnimatePresence>
  </motion.div>
}
