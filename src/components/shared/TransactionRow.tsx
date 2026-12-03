import { ArrowDownLeft, ArrowUpRight, ChartNoAxesColumnIncreasing, ChevronRight, CloudOff } from 'lucide-react'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../../lib/format'
import { useFinanceStore } from '../../stores/finance-store'
import type { Transaction } from '../../types/finance'

const icons = { income: ArrowDownLeft, expense: ArrowUpRight, investment: ChartNoAxesColumnIncreasing }

export function TransactionRow({ transaction }: { transaction: Transaction }) {
  const Icon = icons[transaction.type]
  const hidden = useFinanceStore((state) => state.preferences.hideAmounts)
  return <Link className="transaction-row" to={`/transactions/${transaction.id}`}>
    <span className={`transaction-icon ${transaction.type}`}><Icon size={19} aria-hidden="true" /></span>
    <span className="transaction-info"><strong>{transaction.description}</strong><small>{transaction.category} · {format(new Date(`${transaction.date}T00:00:00`), 'dd MMM yyyy')}</small></span>
    <span className={`transaction-amount ${transaction.type}`}><strong>{hidden ? '••••' : `${transaction.type === 'income' ? '+' : '−'}${formatCurrency(transaction.amount)}`}</strong>{transaction.syncStatus === 'pending' && <small><CloudOff size={12} /> Pending</small>}</span>
    <ChevronRight size={17} className="chevron" aria-hidden="true" />
  </Link>
}
