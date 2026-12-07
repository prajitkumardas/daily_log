import { ArrowLeft, Calendar, Copy, CreditCard, Pencil, Tag, Trash2 } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'

export function TransactionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const transaction = useFinanceStore((state) => state.transactions.find((item) => item.id === id))
  const category = useFinanceStore((state) => state.categories.find((item) => item.id === transaction?.categoryId))
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction)
  if (!transaction) return <Navigate to="/transactions" replace />
  return <div className="form-page"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft /> Back to transactions</button><Card className="detail-card">
    <span className={`detail-type ${transaction.type}`}>{transaction.type}</span><h1>{transaction.description}</h1><strong className="detail-amount">{transaction.type === 'income' ? '+' : '−'}{formatCurrency(transaction.amount)}</strong>
    <div className="detail-grid"><div><Tag /><span><small>Category</small><strong>{category?.name ?? transaction.category}</strong></span></div><div><Calendar /><span><small>Date</small><strong>{transaction.date}</strong></span></div><div><CreditCard /><span><small>Payment method</small><strong>{transaction.paymentMethod}</strong></span></div></div>
    {transaction.notes && <p className="detail-notes">{transaction.notes}</p>}
    <div className="detail-actions"><Button variant="ghost" onClick={() => navigate(`/transactions/new?duplicate=${transaction.id}`)}><Copy /> Duplicate</Button><Button variant="secondary" onClick={() => navigate(`/transactions/${transaction.id}/edit`)}><Pencil /> Edit</Button><Button variant="danger" onClick={async () => { if (confirm('Delete this transaction?')) { await deleteTransaction(transaction.id); navigate('/transactions') } }}><Trash2 /> Delete</Button></div>
  </Card></div>
}
