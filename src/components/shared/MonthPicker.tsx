import { format, parseISO } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useFinanceStore } from '../../stores/finance-store'
import { IconButton } from '../ui'

export function MonthPicker({ compact = false }: { compact?: boolean }) {
  const month = useFinanceStore((state) => state.selectedMonth)
  const setMonth = useFinanceStore((state) => state.setSelectedMonth)
  const change = (offset: number) => {
    const date = parseISO(`${month}-01`)
    date.setMonth(date.getMonth() + offset)
    setMonth(format(date, 'yyyy-MM'))
  }
  return <div className="month-picker" aria-label="Selected financial month">
    {!compact && <IconButton aria-label="Previous month" onClick={() => change(-1)}><ChevronLeft size={18} /></IconButton>}
    <span><CalendarDays size={16} aria-hidden="true" />{format(parseISO(`${month}-01`), 'MMMM yyyy')}</span>
    {!compact && <IconButton aria-label="Next month" onClick={() => change(1)}><ChevronRight size={18} /></IconButton>}
  </div>
}
