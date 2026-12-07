import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useFinanceStore } from '../../stores/finance-store'
import type { TransactionType } from '../../types/finance'
import { CategoryDialog } from './CategoryDialog'

export function CategoryPicker({ type, value, onChange, label = 'Category' }: { type: TransactionType; value: string; onChange: (id: string) => void; label?: string }) {
  const [creating, setCreating] = useState(false)
  const categories = useFinanceStore((state) => state.categories).filter((item) => item.type === type && (item.active || item.id === value)).sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
  return <div className="category-picker-field">
    <label><span>{label}</span><select value={value} required onChange={(event) => event.target.value === '__new__' ? setCreating(true) : onChange(event.target.value)}>
      <option value="" disabled>Choose a category</option>
      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
      <option value="__new__">＋ Add new category</option>
    </select></label>
    <button type="button" className="category-add-button" onClick={() => setCreating(true)}><Plus /> Add category</button>
    {creating && <CategoryDialog open type={type} onClose={() => setCreating(false)} onSaved={(category) => onChange(category.id)} />}
  </div>
}
