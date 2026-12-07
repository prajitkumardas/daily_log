import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { PageLoading } from './components/feedback/PageLoading'
import { PwaPrompts } from './components/feedback/PwaPrompts'
import { useSync } from './hooks/use-sync'
import { useFinanceStore } from './stores/finance-store'
import { useAuthStore } from './stores/auth-store'
import { loadAccount } from './services/account-service'
import { AuthCompletePage } from './pages/AuthCompletePage'

const WelcomePage = lazy(() => import('./pages/WelcomePage').then((module) => ({ default: module.WelcomePage })))
const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })))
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
const CategoriesPage = lazy(() => import('./pages/CategoriesPage').then((module) => ({ default: module.CategoriesPage })))
function LoadingPage() { return <PageLoading fullPage label="Loading your secure workspace" /> }

function SessionManager() {
  const initialize = useAuthStore((state) => state.initialize)
  const authStatus = useAuthStore((state) => state.status)
  const setAccountStatus = useAuthStore((state) => state.setAccountStatus)
  const userId = useAuthStore((state) => state.session?.user.id)
  const demo = useFinanceStore((state) => state.profile?.demo)
  const setAccount = useFinanceStore((state) => state.setAccount)
  const resetAccount = useFinanceStore((state) => state.resetAccount)
  useEffect(() => { void initialize() }, [initialize])
  useEffect(() => {
    if (authStatus !== 'ready') return
    if (!userId) {
      if (!demo) resetAccount()
      setAccountStatus('ready')
      return
    }
    let cancelled = false
    setAccountStatus('loading')
    void loadAccount()
      .then(({ profile, connection }) => {
        if (cancelled) return
        setAccount(profile, connection)
        setAccountStatus('ready')
      })
      .catch((error: unknown) => {
        if (!cancelled) setAccountStatus('error', error instanceof Error ? error.message : 'Could not load your account.')
      })
    return () => { cancelled = true }
  }, [userId, authStatus, demo, resetAccount, setAccount, setAccountStatus])
  return null
}

function RequireAccount() {
  const session = useAuthStore((state) => state.session)
  const authStatus = useAuthStore((state) => state.status)
  const accountStatus = useAuthStore((state) => state.accountStatus)
  const error = useAuthStore((state) => state.error)
  const location = useLocation()
  if (authStatus === 'idle' || authStatus === 'loading' || accountStatus === 'idle' || accountStatus === 'loading') return <LoadingPage />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (authStatus === 'error' || accountStatus === 'error') return <div className="loading-page"><h1>Account unavailable</h1><p>{error}</p></div>
  return <Outlet />
}

function Protected() {
  const session = useAuthStore((state) => state.session)
  const authStatus = useAuthStore((state) => state.status)
  const accountStatus = useAuthStore((state) => state.accountStatus)
  const profile = useFinanceStore((state) => state.profile)
  const connection = useFinanceStore((state) => state.connection)
  const hydrate = useFinanceStore((state) => state.hydrateUserData)
  const hydrated = useFinanceStore((state) => state.hydrated)
  const location = useLocation()
  useEffect(() => { void hydrate() }, [hydrate, profile?.id])
  useSync()
  if (!profile?.demo && (authStatus === 'idle' || authStatus === 'loading' || accountStatus === 'idle' || accountStatus === 'loading')) return <LoadingPage />
  if (!profile?.demo && !session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!profile.demo && !connection) return <Navigate to="/connect" replace />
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
  return <><SessionManager /><ThemeManager /><PwaPrompts /><Suspense fallback={<LoadingPage />}><Routes>
    <Route path="/" element={<WelcomePage />} />
    <Route path="/login" element={<AuthPage />} />
    <Route element={<RequireAccount />}>
      <Route path="/connect" element={<ConnectPage />} />
      <Route path="/auth/complete" element={<AuthCompletePage />} />
    </Route>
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
      <Route path="/settings/categories" element={<CategoriesPage />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense></>
}
