import { Search, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, Field, SelectShell } from '../ui'
import { categoryColors, categoryIconNames } from '../../lib/categories'
import { useFinanceStore } from '../../stores/finance-store'
import type { Category, TransactionType } from '../../types/finance'
import { CategoryIcon } from './CategoryIcon'

interface CategoryDialogProps {
  open: boolean
  type: TransactionType
  category?: Category
  onClose: () => void
  onSaved?: (category: Category) => void
}

export function CategoryDialog({ open, type, category, onClose, onSaved }: CategoryDialogProps) {
  const titleId = useId()
  const addCategory = useFinanceStore((state) => state.addCategory)
  const updateCategory = useFinanceStore((state) => state.updateCategory)
  const [name, setName] = useState(category?.name ?? '')
  const [selectedType, setSelectedType] = useState<TransactionType>(category?.type ?? type)
  const [icon, setIcon] = useState(category?.icon ?? 'CirclePlus')
  const [color, setColor] = useState(category?.color ?? categoryColors[0])
  const [description, setDescription] = useState(category?.description ?? '')
  const [iconQuery, setIconQuery] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [onClose, open])

  if (!open) return null
  const visibleIcons = categoryIconNames.filter((item) => item.toLowerCase().includes(iconQuery.toLowerCase()))
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setError('')
    setSaving(true)
    try {
      const saved = category
        ? await updateCategory(category.id, { name, icon, color, description })
        : await addCategory({ name, type: selectedType, icon, color, description })
      onSaved?.(saved)
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save the category.')
    } finally { setSaving(false) }
  }
  return createPortal(<div className="dialog-layer" role="presentation">
    <button className="dialog-backdrop" aria-label="Close category form" onClick={onClose} />
    <section className="category-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header><div><p className="eyebrow">Shared category</p><h2 id={titleId}>{category ? 'Edit category' : 'Add category'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X /></button></header>
      <form onSubmit={submit}>
        <Field label="Category name"><input autoFocus required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter category name" /></Field>
        <Field label="Transaction type"><SelectShell><select value={selectedType} disabled={Boolean(category)} onChange={(event) => setSelectedType(event.target.value as TransactionType)}><option value="expense">Expense</option><option value="income">Income</option><option value="investment">Investment</option></select></SelectShell></Field>
        <fieldset className="icon-picker"><legend>Select icon</legend><label className="icon-search"><Search /><input value={iconQuery} onChange={(event) => setIconQuery(event.target.value)} placeholder="Search icons" aria-label="Search icons" /></label><div>{visibleIcons.map((item) => <button type="button" key={item} className={icon === item ? 'active' : ''} onClick={() => setIcon(item)} aria-label={item} aria-pressed={icon === item}><CategoryIcon icon={item} color={color} /></button>)}</div></fieldset>
        <fieldset className="color-picker"><legend>Select color</legend><div>{categoryColors.map((item) => <button type="button" key={item} className={color === item ? 'active' : ''} style={{ backgroundColor: item }} onClick={() => setColor(item)} aria-label={`Use color ${item}`} aria-pressed={color === item} />)}</div></fieldset>
        <Field label="Description (optional)"><textarea rows={2} maxLength={240} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add context for this category" /></Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{category ? 'Save changes' : 'Create category'}</Button></footer>
      </form>
    </section>
  </div>, document.body)
}
