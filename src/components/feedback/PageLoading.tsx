import { CircleDollarSign, LoaderCircle } from 'lucide-react'
import { clsx } from 'clsx'

interface PageLoadingProps {
  fullPage?: boolean
  label?: string
}

export function PageLoading({ fullPage = false, label = 'Loading SpendSync' }: PageLoadingProps) {
  return <div className={clsx('page-loading', fullPage && 'full-page')} role="status" aria-live="polite">
    <div className="page-loading-mark" aria-hidden="true"><CircleDollarSign /></div>
    <div className="page-loading-copy">
      <strong>{label}</strong>
      <span>Your account and local records are being prepared.</span>
    </div>
    <LoaderCircle className="spin" aria-hidden="true" />
  </div>
}
