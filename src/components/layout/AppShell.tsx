import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BarChart3, CalendarDays, CircleDollarSign, Download, Home, Plus, ReceiptText, Settings, Target, TrendingUp, WalletCards, X } from 'lucide-react'
import { Suspense, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useFinanceStore } from '../../stores/finance-store'
import { usePwaStore } from '../../stores/pwa-store'
import { IconButton } from '../ui'
import { PageLoading } from '../feedback/PageLoading'
import { SyncBadge } from '../shared/SyncBadge'

const navItems = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/budgets', label: 'Budgets', icon: Target },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/investments', label: 'Investments', icon: TrendingUp },
  { to: '/sheets', label: 'Google Sheets', icon: WalletCards },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const NavItems = ({ close }: { close?: () => void }) => <nav className="app-nav" aria-label="Primary navigation">
  {navItems.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={close} className={({ isActive }) => isActive ? 'active' : ''}><Icon size={20} aria-hidden="true" /><span>{label}</span></NavLink>)}
</nav>

export function AppShell() {
  const [mobileMenu, setMobileMenu] = useState(false)
  const [installHelp, setInstallHelp] = useState(false)
  const navigate = useNavigate()
  const profile = useFinanceStore((state) => state.profile)
  const installPrompt = usePwaStore((state) => state.installPrompt)
  const installed = usePwaStore((state) => state.installed)
  const requestInstall = usePwaStore((state) => state.requestInstall)
  const profileInitial = profile?.name.trim().charAt(0).toUpperCase() || 'S'
  const profileAvatar = profile?.picture
    ? <img src={profile.picture} alt="" referrerPolicy="no-referrer" />
    : profileInitial
  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/app" className="brand"><span className="brand-mark"><CircleDollarSign /></span><span>SpendSync</span></NavLink>
      <NavItems />
      <div className="sidebar-user"><span className="avatar">{profile?.name.charAt(0) ?? 'S'}</span><span><strong>{profile?.name}</strong><small>{profile?.demo ? 'Demo workspace' : profile?.email}</small></span></div>
    </aside>
    <div className="app-main">
      <header className="mobile-header">
        <button className="mobile-profile-button" aria-label="Open profile and settings" onClick={() => setMobileMenu(true)}><span className="avatar">{profileAvatar}</span></button>
        <NavLink to="/app" className="brand"><CircleDollarSign /><span>SpendSync</span></NavLink>
        <SyncBadge />
      </header>
      {profile?.demo && <div className="demo-banner"><strong>Demo mode</strong><span>Changes stay on this device and are not synced to Google Sheets.</span><NavLink to="/connect">Connect account</NavLink></div>}
      <main className="page-content"><Suspense fallback={<PageLoading label="Opening this page" />}><Outlet /></Suspense></main>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navItems.slice(0, 2).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end}><Icon size={21} /><span>{label}</span></NavLink>)}
        <span className="bottom-nav-spacer" aria-hidden="true" />
        {navItems.slice(2, 4).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end}><Icon size={21} /><span>{label}</span></NavLink>)}
        <button className="floating-add" aria-label="Add transaction" onClick={() => navigate('/transactions/new')}><Plus /></button>
      </nav>
    </div>
    <AnimatePresence>{mobileMenu && <motion.div className="mobile-drawer-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />
      <motion.aside className="mobile-drawer" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: .2 }}>
        <div className="drawer-head"><div className="drawer-profile"><span className="avatar">{profileAvatar}</span><span><strong>{profile?.name ?? 'SpendSync'}</strong><small>Profile and settings</small></span></div><IconButton aria-label="Close navigation" onClick={() => setMobileMenu(false)}><X /></IconButton></div>
        <NavItems close={() => setMobileMenu(false)} />
        <div className="drawer-install">
          <button disabled={installed} onClick={async () => {
            const result = await requestInstall()
            if (result === 'manual') setInstallHelp(true)
            if (result === 'accepted') setMobileMenu(false)
          }}><Download /><span><strong>{installed ? 'SpendSync installed' : 'Install SpendSync'}</strong><small>{installPrompt ? 'Add the app to your home screen' : 'Add from your browser menu'}</small></span></button>
          {installHelp && !installed && <p role="status">Open your browser menu and choose <strong>Add to Home screen</strong>.</p>}
        </div>
      </motion.aside>
    </motion.div>}</AnimatePresence>
  </div>
}
