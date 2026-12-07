import { Plus, Search, WalletCards } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { motion } from 'motion/react'
import { MonthPicker } from '../components/shared/MonthPicker'
import { TransactionRow } from '../components/shared/TransactionRow'
import { Button, Card } from '../components/ui'
import { monthlyTransactions, summarize } from '../lib/finance/calculations'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'
import type { TransactionType } from '../types/finance'
import type { Transaction } from '../types/finance'

type FilterType = 'all' | TransactionType

export function TransactionsPage() {
  const navigate = useNavigate()
  const transactions = useFinanceStore((state) => state.transactions)
  const month = useFinanceStore((state) => state.selectedMonth)
  const categories = useFinanceStore((state) => state.categories)
  const [filter, setFilter] = useState<FilterType>('all')
  const [query, setQuery] = useState('')
  const summary = summarize(transactions, month)
  const filtered = useMemo(() => monthlyTransactions(transactions, month).filter((item) => {
    const categoryName = categories.find((category) => category.id === item.categoryId)?.name ?? item.category
    return (filter === 'all' || item.type === filter) && `${item.description} ${categoryName} ${item.paymentMethod}`.toLowerCase().includes(query.toLowerCase())
  }).sort((a, b) => b.date.localeCompare(a.date)), [categories, filter, month, query, transactions])
  const grouped = filtered.reduce<Record<string, Transaction[]>>((groups, item) => {
    groups[item.date] ??= []
    groups[item.date].push(item)
    return groups
  }, {})
  return <motion.div className="page-stack" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-header"><div><p className="eyebrow">Money activity</p><h1>Transactions</h1></div><div className="header-actions"><MonthPicker /><Button onClick={() => navigate('/transactions/new')}><Plus size={18} /> Add transaction</Button></div></div>
    <section className="summary-cards">
      <Card><span className="summary-label income">Income</span><strong>{formatCurrency(summary.income)}</strong><small>This month</small></Card>
      <Card><span className="summary-label expense">Expenses</span><strong>{formatCurrency(summary.expenses)}</strong><small>This month</small></Card>
      <Card><span className="summary-label investment">Investments</span><strong>{formatCurrency(summary.investments)}</strong><small>This month</small></Card>
    </section>
    <Card className="transaction-browser">
      <div className="toolbar"><label className="search-field"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" aria-label="Search transactions" /></label></div>
      <div className="filter-tabs" role="tablist">{(['all', 'expense', 'income', 'investment'] as FilterType[]).map((type) => <button key={type} className={filter === type ? 'active' : ''} onClick={() => setFilter(type)} role="tab" aria-selected={filter === type}>{type === 'all' ? `All (${monthlyTransactions(transactions, month).length})` : `${type.charAt(0).toUpperCase()}${type.slice(1)}`}</button>)}</div>
      {Object.entries(grouped).map(([date, items]) => <section className="transaction-group" key={date}><h2>{format(new Date(`${date}T00:00:00`), 'dd MMM yyyy')}</h2>{items.map((item) => <TransactionRow key={item.id} transaction={item} />)}</section>)}
      {!filtered.length && <div className="empty-state"><WalletCards /><h3>No matching transactions</h3><p>Try another filter or add a new entry for this month.</p><Button onClick={() => navigate('/transactions/new')}><Plus size={18} /> Add transaction</Button></div>}
    </Card>
  </motion.div>
}
