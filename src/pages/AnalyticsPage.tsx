import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Bar, BarChart } from 'recharts'
import { Card } from '../components/ui'
import { MonthPicker } from '../components/shared/MonthPicker'
import { spendingByCategory, summarize } from '../lib/finance/calculations'
import { formatCurrency } from '../lib/format'
import { useFinanceStore } from '../stores/finance-store'

const colors = ['#7c3aed', '#2563eb', '#f59e0b', '#14b8a6', '#ef4444', '#64748b']

export function AnalyticsPage() {
  const transactions = useFinanceStore((state) => state.transactions)
  const month = useFinanceStore((state) => state.selectedMonth)
  const categoryDefinitions = useFinanceStore((state) => state.categories)
  const categories = spendingByCategory(transactions, month).map((item) => ({ ...item, name: categoryDefinitions.find((category) => category.id === item.categoryId)?.name ?? item.name }))
  const summary = summarize(transactions, month)
  const flowData = [{ name: 'Income', value: summary.income, fill: '#16a34a' }, { name: 'Expenses', value: summary.expenses, fill: '#dc2626' }, { name: 'Investments', value: summary.investments, fill: '#7c3aed' }]
  return <div className="page-stack"><div className="page-header"><div><p className="eyebrow">Financial reports</p><h1>Analytics</h1></div><MonthPicker /></div>
    <div className="analytics-grid"><Card className="chart-card"><div className="section-heading"><div><p className="eyebrow">Allocation</p><h2>Outflow by category</h2></div></div><div className="large-chart"><ResponsiveContainer><PieChart><Pie data={categories} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="82%">{categories.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => formatCurrency(Number(value))} /></PieChart></ResponsiveContainer></div><div className="legend analytics-legend">{categories.map((item, index) => <div key={item.name}><i style={{ background: colors[index % colors.length] }} /><span>{item.name}</span><strong>{formatCurrency(item.value)}</strong></div>)}</div></Card>
      <Card className="chart-card"><div className="section-heading"><div><p className="eyebrow">Monthly movement</p><h2>Income vs outflow</h2></div></div><div className="large-chart"><ResponsiveContainer><BarChart data={flowData} margin={{ top: 10, right: 10, left: 5, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value / 1000}k`} /><Tooltip formatter={(value) => formatCurrency(Number(value))} /><Bar dataKey="value" radius={[8, 8, 0, 0]}>{flowData.map((item) => <Cell key={item.name} fill={item.fill} />)}</Bar></BarChart></ResponsiveContainer></div></Card></div>
  </div>
}
