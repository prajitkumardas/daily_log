import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { PwaPrompts } from './components/feedback/PwaPrompts'
import { Skeleton } from './components/ui'
import { useSync } from './hooks/use-sync'
import { useFinanceStore } from './stores/finance-store'

const WelcomePage = lazy(() => import('./pages/WelcomePage').then((module) => ({ default: module.WelcomePage })))
const ConnectPage = lazy(() => import('./pages/ConnectPage').then((module) => ({ default: module.ConnectPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const TransactionsPage = lazy(() => import('./pages/TransactionsPage').then((module) => ({ default: module.TransactionsPage })))
const TransactionFormPage = lazy(() => import('./pages/TransactionFormPage').then((module) => ({ default: module.TransactionFormPage })))
const TransactionDetailPage = lazy(() => import('./pages/TransactionDetailPage').then((module) => ({ default: module.TransactionDetailPage })))
const BudgetsPage = lazy(() => import('./pages/BudgetsPage').then((module) => ({ default: module.BudgetsPage })))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))
const CalendarPage = lazy(() => import('./pages/CalendarPage').then((module) => ({ default: module.CalendarPage })))
const InvestmentsPage = lazy(() => import('./pages/InvestmentsPage').then((module) => ({ default: module.InvestmentsPage })))
const SheetsPage = lazy(() => import('./pages/SheetsPage').then((module) => ({ default: module.SheetsPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const AuthCompletePage = lazy(() => import('./pages/AuthCompletePage').then((module) => ({ default: module.AuthCompletePage })))

function LoadingPage() { return <div className="loading-page"><Skeleton className="loading-title" /><Skeleton className="loading-card" /><Skeleton className="loading-card short" /></div> }

function Protected() {
  const profile = useFinanceStore((state) => state.profile)
  const hydrate = useFinanceStore((state) => state.hydrateUserData)
  const hydrated = useFinanceStore((state) => state.hydrated)
  const location = useLocation()
  useEffect(() => { void hydrate() }, [hydrate, profile?.id])
  useSync()
  if (!profile) return <Navigate to="/" replace state={{ from: location.pathname }} />
  if (!hydrated) return <LoadingPage />
  return <Outlet />
}

function ThemeManager() {
  const appearance = useFinanceStore((state) => state.preferences.appearance)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', appearance === 'dark' || (appearance === 'system' && media.matches))
    apply(); media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [appearance])
  return null
}

export default function App() {
  return <><ThemeManager /><PwaPrompts /><Suspense fallback={<LoadingPage />}><Routes>
    <Route path="/" element={<WelcomePage />} />
    <Route path="/connect" element={<ConnectPage />} />
    <Route path="/auth/complete" element={<AuthCompletePage />} />
    <Route element={<Protected />}><Route element={<AppShell />}>
      <Route path="/app" element={<DashboardPage />} />
      <Route path="/transactions" element={<TransactionsPage />} />
      <Route path="/transactions/new" element={<TransactionFormPage />} />
      <Route path="/transactions/:id/edit" element={<TransactionFormPage />} />
      <Route path="/transactions/:id" element={<TransactionDetailPage />} />
      <Route path="/budgets" element={<BudgetsPage />} />
      <Route path="/analytics" element={<AnalyticsPage />} />
      <Route path="/calendar" element={<CalendarPage />} />
      <Route path="/investments" element={<InvestmentsPage />} />
      <Route path="/sheets" element={<SheetsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense></>
}
