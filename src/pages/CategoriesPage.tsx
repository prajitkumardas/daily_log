import { Archive, ArchiveRestore, ChevronDown, ChevronUp, Pencil, Plus, Search, Tags } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, Card } from '../components/ui'
import { CategoryDialog } from '../components/categories/CategoryDialog'
import { CategoryIcon } from '../components/categories/CategoryIcon'
import { useFinanceStore } from '../stores/finance-store'
import type { Category, TransactionType } from '../types/finance'

type Filter = 'all' | TransactionType

export function CategoriesPage() {
  const categories = useFinanceStore((state) => state.categories)
  const setCategoryActive = useFinanceStore((state) => state.setCategoryActive)
  const moveCategory = useFinanceStore((state) => state.moveCategory)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [showArchived, setShowArchived] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Category>()
  const visible = useMemo(() => categories.filter((item) => (filter === 'all' || item.type === filter) && (showArchived || item.active) && `${item.name} ${item.description ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => Number(b.active) - Number(a.active) || a.type.localeCompare(b.type) || a.displayOrder - b.displayOrder), [categories, filter, query, showArchived])
  return <div className="page-stack">
    <div className="page-header"><div><p className="eyebrow">One source of truth</p><h1>Manage categories</h1></div><Button onClick={() => setCreating(true)}><Plus /> Add category</Button></div>
    <Card className="category-manager">
      <div className="category-toolbar"><label className="search-field"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search categories" aria-label="Search categories" /></label><label className="archive-toggle"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label></div>
      <div className="filter-tabs" role="tablist">{(['all', 'expense', 'income', 'investment'] as Filter[]).map((item) => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All' : `${item[0].toUpperCase()}${item.slice(1)}`}</button>)}</div>
      <div className="category-list">{visible.map((category) => <article key={category.id} className={!category.active ? 'archived' : ''}><CategoryIcon icon={category.icon} color={category.color} /><div><strong>{category.name}</strong><small>{category.type} · {category.isDefault ? 'Default' : 'Custom'}{!category.active ? ' · Archived' : ''}</small></div><span className="category-reorder"><button onClick={() => void moveCategory(category.id, -1)} aria-label={`Move ${category.name} up`}><ChevronUp /></button><button onClick={() => void moveCategory(category.id, 1)} aria-label={`Move ${category.name} down`}><ChevronDown /></button></span><button className="icon-button" onClick={() => setEditing(category)} aria-label={`Edit ${category.name}`}><Pencil /></button><button className="icon-button" onClick={() => void setCategoryActive(category.id, !category.active)} aria-label={`${category.active ? 'Archive' : 'Restore'} ${category.name}`}>{category.active ? <Archive /> : <ArchiveRestore />}</button></article>)}</div>
      {!visible.length && <div className="empty-state"><Tags /><h3>No matching categories</h3><p>Change the filters or create a custom category.</p></div>}
    </Card>
    {creating && <CategoryDialog open type={filter === 'all' ? 'expense' : filter} onClose={() => setCreating(false)} />}
    {editing && <CategoryDialog open type={editing.type} category={editing} onClose={() => setEditing(undefined)} />}
  </div>
}
