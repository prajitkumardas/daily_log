import {
  ArrowRight, BarChart3, CalendarDays, ChartNoAxesCombined, ChartPie, Check, ChevronDown, CircleDollarSign,
  Clapperboard, Cloud, Fuel, Grid2X2, Layers3, Menu, ReceiptText, Sheet, ShoppingBag, Smartphone,
  Sparkles, TrendingUp, UserRoundPlus, Utensils, Wallet, WalletCards, WifiOff, X,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth-store'
import { useFinanceStore } from '../../stores/finance-store'
import './marketing.css'

const navItems = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'FAQs', href: '#faqs' },
]

const benefits: Array<{ icon: LucideIcon; title: string; copy: string }> = [
  { icon: ChartPie, title: 'Know where your money goes', copy: 'Understand everyday spending through organized expense records.' },
  { icon: Wallet, title: 'Stay within your budget', copy: 'Set category limits and monitor progress throughout the month.' },
  { icon: TrendingUp, title: 'Build better spending habits', copy: 'Spot patterns and make more informed financial decisions.' },
  { icon: Layers3, title: 'Keep everything organized', copy: 'Manage transactions, budgets and categories in one place.' },
]

const faqItems = [
  { question: 'What is SpendSync?', answer: 'SpendSync is a personal expense and budget management platform that helps you organize daily spending, investments and income while understanding your financial habits.' },
  { question: 'Can I create my own expense categories?', answer: 'Yes. You can create custom expense, income and investment categories, choose an icon and color, reorder them, and archive categories while preserving historical records.' },
  { question: 'Can I set monthly budgets?', answer: 'Yes. Create category-based monthly budgets, monitor utilization and remaining limits, and update or delete a budget without affecting its transactions.' },
  { question: 'Can I use SpendSync on my phone?', answer: 'Yes. SpendSync is responsive across phones, tablets and desktops, and the supported PWA can be added to your device home screen.' },
  { question: 'Can I connect my expenses to Google Sheets?', answer: 'Yes. After signing in, connect or create a Google spreadsheet. SpendSync queues offline changes on your device and synchronizes transactions, budgets and categories when a connection is available.' },
  { question: 'How do I get started?', answer: 'Select Sign Up, create your account, connect a Google Sheet and start recording your financial activity.' },
]

function useMarketingMetadata() {
  useEffect(() => {
    const previousTitle = document.title
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previousDescription = description?.content
    document.title = 'SpendSync — Personal Expense Tracker & Budget Manager'
    if (description) description.content = 'Track daily expenses, manage your budgets, and understand your spending habits with SpendSync. A simple personal finance management platform.'

    const additions: HTMLElement[] = []
    const addMeta = (attribute: 'name' | 'property', key: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute(attribute, key)
        document.head.appendChild(element)
        additions.push(element)
      }
      element.content = content
    }
    addMeta('property', 'og:title', 'SpendSync — Personal Expense Tracker & Budget Manager')
    addMeta('property', 'og:description', 'Track daily expenses, manage budgets, and understand your spending habits with SpendSync.')
    addMeta('property', 'og:type', 'website')
    addMeta('property', 'og:url', window.location.origin)
    addMeta('name', 'twitter:card', 'summary')
    addMeta('name', 'robots', 'index, follow')

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
      additions.push(canonical)
    }
    canonical.href = `${window.location.origin}/`

    return () => {
      document.title = previousTitle
      if (description && previousDescription !== undefined) description.content = previousDescription
      additions.forEach((element) => element.remove())
    }
  }, [])
}

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .4 }}>{children}</motion.div>
}

function Brand() {
  return <a className="marketing-brand" href="#home" aria-label="SpendSync home"><span><CircleDollarSign /></span><strong>SpendSync</strong></a>
}

function MarketingHeader({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])
  return <header className="marketing-header"><div className="marketing-container marketing-nav-wrap">
    <Brand />
    <nav className="marketing-desktop-nav" aria-label="Marketing navigation">{navItems.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}</nav>
    <div className="marketing-account-actions">{authenticated ? <Link className="button button-primary" to="/app">Go to Dashboard <ArrowRight /></Link> : <><Link className="marketing-login" to="/login">Log In</Link><Link className="button button-primary" to="/login?mode=signup">Sign Up</Link></>}</div>
    <button className="marketing-menu-button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? <X /> : <Menu />}</button>
  </div><AnimatePresence>{open && <motion.nav className="marketing-mobile-nav" aria-label="Mobile marketing navigation" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{navItems.map((item) => <a key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>)}<div>{authenticated ? <Link className="button button-primary" to="/app" onClick={() => setOpen(false)}>Go to Dashboard</Link> : <><Link className="button button-secondary" to="/login" onClick={() => setOpen(false)}>Log In</Link><Link className="button button-primary" to="/login?mode=signup" onClick={() => setOpen(false)}>Sign Up</Link></>}</div></motion.nav>}</AnimatePresence></header>
}

function MiniDonut() {
  return <div className="marketing-donut" aria-label="Sample spending breakdown: food 42 percent, travel 27 percent, bills 19 percent and other 12 percent"><span><strong>₹18.4k</strong><small>Expenses</small></span></div>
}

function HeroPreview() {
  return <div className="hero-preview" aria-label="Sample SpendSync dashboard preview">
    <div className="preview-sample-label">Sample data</div>
    <div className="hero-preview-head"><span className="marketing-app-brand"><CircleDollarSign /> SpendSync</span><span>December 2026</span></div>
    <div className="hero-preview-summary"><div><small>Total expenses</small><strong>₹18,450</strong><span>Across 24 transactions</span></div><div><small>Monthly budget</small><strong>₹35,000</strong><span>₹16,550 remaining</span></div></div>
    <div className="hero-preview-grid"><div className="hero-breakdown"><div><strong>Spending breakdown</strong><small>This month</small></div><div className="hero-breakdown-body"><MiniDonut /><ul><li><i />Food & Dining <b>₹7,750</b></li><li><i />Travel <b>₹4,980</b></li><li><i />Bills <b>₹3,520</b></li></ul></div></div><div className="hero-transactions"><strong>Recent transactions</strong>{[['Coffee House', 'Food & Dining', '₹480'], ['Metro Card', 'Travel', '₹780'], ['Electricity', 'Bills', '₹1,480']].map(([title, category, amount], index) => <div key={title}><span className={`sample-transaction-icon sample-icon-${index}`}><ReceiptText /></span><span><b>{title}</b><small>{category}</small></span><strong>{amount}</strong></div>)}</div></div>
    <motion.div className="hero-float-card hero-float-budget" animate={{ y: [0, -7, 0] }} transition={{ duration: 4, repeat: Infinity }}><Wallet /><span><small>Budget used</small><strong>52.7%</strong></span></motion.div>
    <motion.div className="hero-float-card hero-float-sync" animate={{ y: [0, 6, 0] }} transition={{ duration: 4.5, repeat: Infinity }}><Sheet /><span><small>Google Sheets</small><strong>Synced</strong></span></motion.div>
  </div>
}

function HeroSection({ authenticated, openDemo }: { authenticated: boolean; openDemo: () => Promise<void> }) {
  return <section id="home" className="marketing-hero"><div className="marketing-hero-glow" aria-hidden="true" /><div className="marketing-hero-grid-pattern" aria-hidden="true" /><div className="marketing-container marketing-hero-grid"><Reveal className="marketing-hero-copy"><p className="marketing-label"><Sparkles /> Your personal finance companion</p><h1>Take control of your money. <span>One expense at a time.</span></h1><p className="marketing-hero-lede">Track your daily expenses, manage your budgets, and understand where your money goes — all from one simple, powerful platform.</p><div className="marketing-hero-actions"><Link className="button button-primary" to={authenticated ? '/app' : '/login?mode=signup'}>{authenticated ? 'Go to Dashboard' : 'Get Started'} <ArrowRight /></Link><a className="button button-secondary" href="#features">Explore Features</a></div><ul className="marketing-reassurance" aria-label="SpendSync benefits"><li><Check /> Simple expense tracking</li><li><Check /> Personalised budgets</li><li><Check /> Google Sheets integration</li></ul>{!authenticated && <button className="marketing-demo-link" onClick={() => void openDemo()}>Explore demo <ArrowRight /></button>}</Reveal><motion.div className="marketing-hero-visual" initial={{ opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .55, delay: .1 }}><HeroPreview /></motion.div></div></section>
}

function SectionHeading({ eyebrow, title, copy }: { eyebrow?: string; title: string; copy: string }) {
  return <div className="marketing-section-heading">{eyebrow && <p>{eyebrow}</p>}<h2>{title}</h2><span>{copy}</span></div>
}

function BenefitsSection() {
  return <section className="marketing-section marketing-benefits"><div className="marketing-container"><Reveal><SectionHeading title="Less financial stress. More financial clarity." copy="Understand your spending habits, stay within your budget and build better financial routines." /></Reveal><div className="benefit-grid">{benefits.map(({ icon: Icon, title, copy }, index) => <Reveal key={title} className="benefit-item"><span><Icon /></span><div><b>{String(index + 1).padStart(2, '0')}</b><h3>{title}</h3><p>{copy}</p></div></Reveal>)}</div></div></section>
}

function AddExpenseVisual() {
  return <div className="feature-form-preview"><div><small>Amount</small><strong>₹1,250</strong></div><span><b><Utensils /> Food & Dining</b><b><CalendarDays /> 08 Dec 2026</b></span><p>Team lunch</p></div>
}

function BudgetBars() {
  return <div className="feature-budget-bars">{[['Food', '₹3,200 of ₹5,000', 64], ['Travel', '₹1,500 of ₹3,000', 50], ['Shopping', '₹2,800 of ₹4,000', 70]].map(([name, amount, width]) => <div key={String(name)}><span><b>{name}</b><small>{amount}</small></span><i><em style={{ width: `${width}%` }} /></i></div>)}</div>
}

function FeaturesSection() {
  return <section id="features" className="marketing-section marketing-features"><div className="marketing-container"><Reveal><SectionHeading eyebrow="Powerful features" title="Everything you need to manage your money." copy="Powerful expense management features designed to make personal finance feel simple." /></Reveal><div className="feature-bento">
    <Reveal className="feature-card feature-card-wide"><div className="feature-card-copy"><span><ReceiptText /></span><small>Feature 01</small><h3>Daily expense tracking</h3><p>Log everyday expenses in seconds and keep a clear record of where your money goes.</p></div><AddExpenseVisual /></Reveal>
    <Reveal className="feature-card feature-card-tall"><div className="feature-card-copy"><span><Wallet /></span><small>Feature 02</small><h3>Smart budget management</h3><p>Create category budgets and always know how much you have left.</p></div><BudgetBars /></Reveal>
    <Reveal className="feature-card"><div className="feature-card-copy"><span><Grid2X2 /></span><small>Feature 03</small><h3>Custom categories</h3><p>Organize expenses with categories that match your lifestyle.</p></div><div className="category-cloud">{[[Utensils, 'Food'], [Fuel, 'Fuel'], [ShoppingBag, 'Shopping'], [Clapperboard, 'Fun']].map(([Icon, label]) => { const CategoryIcon = Icon as LucideIcon; return <span key={String(label)}><CategoryIcon />{label as string}</span> })}</div></Reveal>
    <Reveal className="feature-card"><div className="feature-card-copy"><span><ChartNoAxesCombined /></span><small>Feature 04</small><h3>Spending insights</h3><p>Understand patterns through clear, meaningful visualizations.</p></div><div className="mini-trend" aria-label="Sample six month expense trend">{[38, 58, 44, 72, 63, 86].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div></Reveal>
    <Reveal className="feature-card"><div className="feature-card-copy"><span><Sheet /></span><small>Feature 05</small><h3>Google Sheets integration</h3><p>Keep transactions, budgets and categories synchronized with your connected spreadsheet.</p></div><div className="sheet-preview"><span>ID</span><span>Date</span><span>Category</span><span>Amount</span><b>#1024</b><b>08 Dec</b><b>Food</b><b>₹1,250</b><b>#1023</b><b>07 Dec</b><b>Travel</b><b>₹780</b></div></Reveal>
    <Reveal className="feature-card"><div className="feature-card-copy"><span><Smartphone /></span><small>Feature 06</small><h3>Access across devices</h3><p>Use SpendSync on your phone, tablet or desktop, and install the supported PWA.</p></div><div className="device-preview"><Smartphone /><span><Cloud /> Offline ready</span><span><WifiOff /> Sync later</span></div></Reveal>
  </div></div></section>
}

function HowItWorksSection() {
  const steps = [
    { icon: UserRoundPlus, title: 'Create your account', copy: 'Sign up and open your personal expense management workspace.' },
    { icon: WalletCards, title: 'Set budgets and log expenses', copy: 'Create category budgets and record everyday financial activity.' },
    { icon: ChartNoAxesCombined, title: 'Understand your spending', copy: 'Review expenses and budgets to make more informed decisions.' },
  ]
  return <section id="how-it-works" className="marketing-section marketing-how"><div className="marketing-container"><Reveal><SectionHeading eyebrow="How it works" title="Better money management starts in three simple steps." copy="Start with the essentials and build a clearer picture of your money over time." /></Reveal><div className="steps-grid">{steps.map(({ icon: Icon, title, copy }, index) => <Reveal className="step-card" key={title}><span className="step-number">0{index + 1}</span><span className="step-icon"><Icon /></span><h3>{title}</h3><p>{copy}</p></Reveal>)}</div><Reveal className="steps-cta"><Link className="button button-primary" to="/login?mode=signup">Start Tracking Your Expenses <ArrowRight /></Link></Reveal></div></section>
}

function ShowcasePreview() {
  return <div className="showcase-window"><div className="showcase-sidebar"><span><CircleDollarSign /></span>{[0,1,2,3,4].map((item) => <i key={item} />)}</div><div className="showcase-main"><div className="showcase-top"><span><small>Good morning</small><strong>Your finances</strong></span><b>December 2026</b></div><div className="showcase-summary"><div><small>Income</small><strong>₹72,500</strong></div><div><small>Expenses</small><strong>₹18,450</strong></div><div><small>Investments</small><strong>₹7,600</strong></div></div><div className="showcase-panels"><div><span><strong>Monthly activity</strong><small>Sample overview</small></span><div className="showcase-bars">{[35,58,45,72,62,88,76,94].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div></div><div><span><strong>Spending</strong><small>By category</small></span><MiniDonut /></div></div><div className="showcase-recent"><strong>Recent transactions</strong>{[['Groceries', 'Food & Dining', '₹1,260'], ['Metro Card', 'Travel', '₹780']].map((item) => <p key={item[0]}><i /><span><b>{item[0]}</b><small>{item[1]}</small></span><strong>{item[2]}</strong></p>)}</div></div><div className="showcase-phone"><span><CircleDollarSign /></span><small>Available balance</small><strong>₹46,450</strong><div><i /><i /><i /></div><b>Budget on track</b></div><span className="preview-sample-label">Sample data</span></div>
}

function ProductShowcase() {
  return <section className="marketing-section marketing-showcase"><div className="marketing-container"><Reveal><SectionHeading eyebrow="Your money, simplified" title="Your finances. One clear view." copy="See your expenses, budgets and spending patterns in one organised dashboard." /></Reveal><Reveal><ShowcasePreview /></Reveal></div></section>
}

function BudgetHighlightSection() {
  const budgets = [
    { icon: Utensils, name: 'Food & Dining', amount: '₹3,200 / ₹5,000', width: 64 },
    { icon: Fuel, name: 'Transportation', amount: '₹1,500 / ₹3,000', width: 50 },
    { icon: ShoppingBag, name: 'Shopping', amount: '₹2,800 / ₹4,000', width: 70 },
    { icon: Clapperboard, name: 'Entertainment', amount: '₹800 / ₹2,000', width: 40 },
  ]
  return <section className="marketing-section marketing-budget"><div className="marketing-container budget-highlight-grid"><Reveal className="budget-highlight-copy"><p className="marketing-label"><Wallet /> Plan before you spend</p><h2>Make every rupee count.</h2><p>Plan your spending before it happens. Create category-based budgets, monitor expenses, and stay aware of your remaining balance.</p><ul>{['Set personalized category budgets', 'Monitor budget utilization', 'Understand remaining spending limits', 'Organize expenses into relevant categories'].map((item) => <li key={item}><Check />{item}</li>)}</ul></Reveal><Reveal className="budget-highlight-card"><div className="preview-sample-label">Sample data</div><div className="budget-highlight-head"><span><small>Monthly plan</small><strong>Category budgets</strong></span><b>₹14,000 total</b></div>{budgets.map(({ icon: Icon, name, amount, width }) => <div className="budget-preview-row" key={name}><span><i><Icon /></i><b>{name}</b><small>{amount}</small></span><div><em style={{ width: `${width}%` }} /></div><small>{100 - width}% remaining</small></div>)}</Reveal></div></section>
}

function FAQSection() {
  const [open, setOpen] = useState(0)
  return <section id="faqs" className="marketing-section marketing-faq"><div className="marketing-container faq-grid"><Reveal><SectionHeading eyebrow="Help center" title="Frequently asked questions" copy="Everything you need to know before getting started with SpendSync." /></Reveal><div className="faq-list">{faqItems.map((item, index) => { const expanded = open === index; const panelId = `faq-panel-${index}`; return <article key={item.question}><h3><button aria-expanded={expanded} aria-controls={panelId} onClick={() => setOpen(expanded ? -1 : index)}><span>{item.question}</span><ChevronDown /></button></h3><AnimatePresence initial={false}>{expanded && <motion.div id={panelId} className="faq-answer" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .22 }}><p>{item.answer}</p></motion.div>}</AnimatePresence></article> })}</div></div></section>
}

function FinalCTA({ authenticated }: { authenticated: boolean }) {
  return <section className="marketing-final-cta"><div className="marketing-container"><Reveal><span className="cta-decoration"><BarChart3 /></span><h2>Your journey to better money management starts here.</h2><p>Take the first step toward understanding your spending, managing your budgets, and building better financial habits.</p><div><Link className="button marketing-cta-primary" to={authenticated ? '/app' : '/login?mode=signup'}>{authenticated ? 'Go to Dashboard' : 'Get Started with SpendSync'} <ArrowRight /></Link>{!authenticated && <Link className="marketing-cta-login" to="/login">Already have an account? Log In</Link>}</div></Reveal></div></section>
}

function MarketingFooter() {
  return <footer className="marketing-footer"><div className="marketing-container"><div className="footer-main"><div><Brand /><p>Your personal finance companion for smarter spending and better budgeting.</p></div><div><strong>Product</strong>{navItems.map((item) => <a href={item.href} key={item.href}>{item.label}</a>)}</div><div><strong>Account</strong><Link to="/login">Log In</Link><Link to="/login?mode=signup">Sign Up</Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} SpendSync. All rights reserved.</span><span>Personal finance, kept simple.</span></div></div></footer>
}

export function MarketingLandingPage() {
  useMarketingMetadata()
  const navigate = useNavigate()
  const session = useAuthStore((state) => state.session)
  const enterDemo = useFinanceStore((state) => state.enterDemo)
  const openDemo = async () => { await enterDemo(); navigate('/app') }
  return <div className="marketing-page"><MarketingHeader authenticated={Boolean(session)} /><main><HeroSection authenticated={Boolean(session)} openDemo={openDemo} /><BenefitsSection /><FeaturesSection /><HowItWorksSection /><ProductShowcase /><BudgetHighlightSection /><FAQSection /><FinalCTA authenticated={Boolean(session)} /></main><MarketingFooter /></div>
}
