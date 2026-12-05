import { eachDayOfInterval, endOfMonth, format, getDay, parseISO, startOfMonth } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../components/ui'
import { MonthPicker } from '../components/shared/MonthPicker'
import { TransactionRow } from '../components/shared/TransactionRow'
import { useFinanceStore } from '../stores/finance-store'

export function CalendarPage() {
  const month = useFinanceStore((state) => state.selectedMonth)
  const transactions = useFinanceStore((state) => state.transactions)
  const first = startOfMonth(parseISO(`${month}-01`))
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) })
  const activeDates = new Set(transactions.filter((item) => item.date.startsWith(month)).map((item) => item.date))
  const [selectedDate, setSelectedDate] = useState(() => [...activeDates].sort().reverse()[0])
  const selected = transactions.filter((item) => item.date === selectedDate)
  return <div className="page-stack"><div className="page-header"><div><p className="eyebrow">Daily view</p><h1>Expense calendar</h1></div><MonthPicker /></div>
    <Card className="calendar-card"><div className="calendar-weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-grid">{Array.from({ length: getDay(first) }, (_, index) => <span key={`blank-${index}`} />)}{days.map((day) => { const key = format(day, 'yyyy-MM-dd'); return <button key={key} className={`${activeDates.has(key) ? 'has-transaction' : ''} ${selectedDate === key ? 'selected' : ''}`} aria-pressed={selectedDate === key} onClick={() => setSelectedDate(key)}><span>{format(day, 'd')}</span>{activeDates.has(key) && <i />}</button> })}</div></Card>
    <Card className="calendar-activity-card"><div className="section-heading"><div><p className="eyebrow">Latest logged day</p><h2>{selectedDate ? format(new Date(`${selectedDate}T00:00:00`), 'dd MMMM yyyy') : 'No activity'}</h2></div></div>{selected.length ? selected.map((item) => <TransactionRow key={item.id} transaction={item} />) : <div className="empty-inline"><CalendarDays /><p>No transactions logged this month.</p></div>}</Card>
  </div>
}
