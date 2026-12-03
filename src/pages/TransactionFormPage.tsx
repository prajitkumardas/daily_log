import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Check, IndianRupee } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Button, Card, Field, SelectShell } from '../components/ui'
import { transactionSchema, type TransactionFormValues, type TransactionInput } from '../lib/validation/transaction'
import { useFinanceStore } from '../stores/finance-store'
import type { TransactionType } from '../types/finance'

const categories: Record<TransactionType, string[]> = {
  expense: ['Food', 'Outside Food', 'Bills', 'Travel', 'Shopping', 'Health', 'Education', 'Entertainment', 'Other'],
  income: ['Salary', 'Freelance', 'Business', 'Interest', 'Gift', 'Other'],
  investment: ['Mutual Fund', 'Stocks', 'Fixed Deposit', 'PF', 'LIC', 'Post Office', 'Gold', 'Other'],
}

export function TransactionFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [search] = useSearchParams()
  const existing = useFinanceStore((state) => id ? state.transactions.find((item) => item.id === id) : undefined)
  const initialType = (existing?.type ?? (['expense', 'income', 'investment'].includes(search.get('type') ?? '') ? search.get('type') : 'expense')) as TransactionType
  const addTransaction = useFinanceStore((state) => state.addTransaction)
  const updateTransaction = useFinanceStore((state) => state.updateTransaction)
  const [saved, setSaved] = useState(false)
  const { register, handleSubmit, setValue, control, formState: { errors, isSubmitting } } = useForm<TransactionFormValues, unknown, TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: existing ? { type: existing.type, amount: existing.amount, date: existing.date, category: existing.category, description: existing.description, paymentMethod: existing.paymentMethod, notes: existing.notes ?? '' } : { type: initialType, amount: 1500, date: new Date().toISOString().slice(0, 10), category: categories[initialType][0], description: '', paymentMethod: 'UPI', notes: '' },
  })
  const type = useWatch({ control, name: 'type' })
  const onType = (nextType: TransactionType) => { setValue('type', nextType); setValue('category', categories[nextType][0]) }
  const submit = async (input: TransactionInput) => {
    if (id && existing) await updateTransaction(id, input)
    else await addTransaction(input)
    setSaved(true)
    setTimeout(() => navigate(id ? `/transactions/${id}` : '/transactions'), 650)
  }
  if (id && !existing) return <Navigate to="/transactions" replace />
  return <motion.div className="form-page" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
    <div className="page-header form-header"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={20} /> Back</button><div><p className="eyebrow">{id ? 'Update activity' : 'Record activity'}</p><h1>{id ? 'Edit transaction' : 'Add transaction'}</h1></div></div>
    <Card className="transaction-form-card"><form onSubmit={handleSubmit(submit)} noValidate>
      <div className="segmented-control" role="tablist" aria-label="Transaction type">{(['expense', 'income', 'investment'] as TransactionType[]).map((item) => <button type="button" key={item} className={type === item ? 'active' : ''} onClick={() => onType(item)} role="tab" aria-selected={type === item}>{item.charAt(0).toUpperCase() + item.slice(1)}</button>)}</div>
      <Field label="Amount" error={errors.amount?.message}><div className="amount-field"><IndianRupee /><input type="number" inputMode="decimal" step="0.01" autoFocus {...register('amount')} aria-invalid={!!errors.amount} /></div></Field>
      <div className="quick-amounts">{[500, 1000, 1500, 2000].map((amount) => <button type="button" key={amount} onClick={() => setValue('amount', amount)}>₹{amount.toLocaleString('en-IN')}</button>)}</div>
      <div className="form-grid">
        <Field label="Date" error={errors.date?.message}><input type="date" {...register('date')} /></Field>
        <Field label="Category" error={errors.category?.message}><SelectShell><select {...register('category')}>{categories[type].map((category) => <option key={category}>{category}</option>)}</select></SelectShell></Field>
        <Field label="Description" error={errors.description?.message}><input placeholder="What was this for?" {...register('description')} /></Field>
        <Field label="Payment method" error={errors.paymentMethod?.message}><SelectShell><select {...register('paymentMethod')}><option>UPI</option><option>Cash</option><option>Credit Card</option><option>Debit Card</option><option>Bank Transfer</option><option>Other</option></select></SelectShell></Field>
      </div>
      <Field label="Notes (optional)" error={errors.notes?.message}><textarea rows={3} placeholder="Add context or a reminder" {...register('notes')} /></Field>
      <Button type="submit" className="form-submit" loading={isSubmitting}>{id ? 'Save changes' : 'Save transaction'}</Button>
    </form></Card>
    <AnimatePresence>{saved && <motion.div className="success-toast" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Check /> Transaction {id ? 'updated' : 'saved'} securely</motion.div>}</AnimatePresence>
  </motion.div>
}
