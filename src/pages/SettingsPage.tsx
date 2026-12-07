import { Bell, ChevronRight, CircleHelp, Download, Eye, LogOut, Monitor, Moon, Palette, ReceiptIndianRupee, ShieldCheck, Sheet, Sun, Tags, Trash2, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui'
import { clearUserData } from '../lib/database'
import { useAuthStore } from '../stores/auth-store'
import { useFinanceStore } from '../stores/finance-store'

const Row = ({ icon: Icon, title, detail, action }: { icon: typeof UserRound; title: string; detail: string; action?: () => void }) => {
  const content = <><span><Icon /></span><div><strong>{title}</strong><small>{detail}</small></div>{action && <ChevronRight />}</>
  return action ? <button className="settings-row" onClick={action}>{content}</button> : <div className="settings-row settings-info">{content}</div>
}

export function SettingsPage() {
  const navigate = useNavigate()
  const profile = useFinanceStore((state) => state.profile)
  const connection = useFinanceStore((state) => state.connection)
  const preferences = useFinanceStore((state) => state.preferences)
  const setAppearance = useFinanceStore((state) => state.setAppearance)
  const toggleHide = useFinanceStore((state) => state.toggleHideAmounts)
  const resetAccount = useFinanceStore((state) => state.resetAccount)
  const signOut = useAuthStore((state) => state.signOut)
  const logout = async () => { if (!profile) return; if (confirm('Sign out and clear private offline data from this device?')) { await clearUserData(profile.id); if (!profile.demo) await signOut(); resetAccount(); navigate('/') } }
  return <div className="page-stack"><div className="page-header"><div><p className="eyebrow">Your preferences</p><h1>Settings</h1></div></div>
    <Card className="settings-group"><div className="profile-row"><span className="avatar large">{profile?.name.charAt(0)}</span><div><strong>{profile?.name}</strong><small>{profile?.email}</small></div></div></Card>
    <div className="settings-grid"><Card className="settings-group"><h2>Financial preferences</h2><Row icon={ReceiptIndianRupee} title="Currency and locale" detail={`${preferences.currency}, ${preferences.locale}, ${preferences.timeZone}`} /><Row icon={Tags} title="Manage categories" detail="Expense, income and investment categories" action={() => navigate('/settings/categories')} /><Row icon={Eye} title="Hide financial amounts" detail={preferences.hideAmounts ? 'Amounts are hidden' : 'Amounts are visible'} action={toggleHide} /></Card>
    <Card className="settings-group"><h2>Appearance</h2><div className="theme-picker">{([{ value: 'light', icon: Sun }, { value: 'dark', icon: Moon }, { value: 'system', icon: Monitor }] as const).map(({ value, icon: Icon }) => <button key={value} className={preferences.appearance === value ? 'active' : ''} onClick={() => setAppearance(value)}><Icon />{value}</button>)}</div><Row icon={Palette} title="Interface theme" detail={`${preferences.appearance.charAt(0).toUpperCase()}${preferences.appearance.slice(1)} mode`} /></Card>
    <Card className="settings-group"><h2>Connections</h2><Row icon={Sheet} title="Google Sheets" detail={profile?.demo ? 'Not connected in demo mode' : connection ? `Sheet ID: ${connection.spreadsheetId}` : 'Setup required'} action={() => navigate(profile?.demo ? '/login' : '/connect')} /><Row icon={Bell} title="Notifications" detail="Budget alerts and sync issues" /></Card>
    <Card className="settings-group"><h2>Privacy and support</h2><Row icon={ShieldCheck} title="Data & privacy" detail="Export, offline data and permissions" /><Row icon={Download} title="Install application" detail="Add SpendSync to your device" /><Row icon={CircleHelp} title="Help & support" detail="Setup guide and troubleshooting" /></Card></div>
    <button className="signout-button" onClick={logout}><LogOut /> Sign out and clear local data</button><p className="delete-note"><Trash2 /> Signing out never deletes your Google spreadsheet.</p>
  </div>
}
