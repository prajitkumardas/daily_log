import { zodResolver } from '@hookform/resolvers/zod'
import { CircleDollarSign, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { Button, Card, Field } from '../components/ui'
import { useAuthStore } from '../stores/auth-store'
import { useFinanceStore } from '../stores/finance-store'

const authSchema = z.object({
  name: z.string(),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
})

type AuthValues = z.infer<typeof authSchema>

export function AuthPage() {
  const [search] = useSearchParams()
  const [mode, setMode] = useState<'login' | 'signup'>(() => search.get('mode') === 'signup' ? 'signup' : 'login')
  const [message, setMessage] = useState('')
  const session = useAuthStore((state) => state.session)
  const accountStatus = useAuthStore((state) => state.accountStatus)
  const authError = useAuthStore((state) => state.error)
  const signIn = useAuthStore((state) => state.signIn)
  const signUp = useAuthStore((state) => state.signUp)
  const connection = useFinanceStore((state) => state.connection)
  const location = useLocation()
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  if (session && accountStatus === 'ready') {
    const requested = (location.state as { from?: string } | null)?.from
    return <Navigate to={connection ? requested || '/app' : '/connect'} replace />
  }

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode)
    setMessage('')
    reset()
  }

  const submit = async (values: AuthValues) => {
    setMessage('')
    try {
      if (mode === 'signup') {
        if (!values.name.trim()) {
          setMessage('Enter your name to create an account.')
          return
        }
        const result = await signUp(values.name, values.email, values.password)
        if (result.confirmationRequired) setMessage('Check your email to confirm your account, then return here to sign in.')
        return
      }
      await signIn(values.email, values.password)
    } catch {
      // The auth store exposes a safe, user-facing error.
    }
  }

  return <main className="auth-page">
    <section className="auth-intro">
      <a className="welcome-brand" href="/"><CircleDollarSign />SpendSync</a>
      <div><p className="welcome-kicker"><LockKeyhole size={16} /> Private account access</p><h1>Your finances, available on every device.</h1><p>Sign in once to restore your Google Sheet connection and securely synchronize your personal finance workspace.</p></div>
    </section>
    <Card className="auth-card">
      <div className="auth-tabs" role="tablist" aria-label="Account access">
        <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Log in</button>
        <button role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Create account</button>
      </div>
      <div className="auth-card-heading"><h2>{mode === 'login' ? 'Welcome back' : 'Create your SpendSync account'}</h2><p>{mode === 'login' ? 'Use the same credentials on any device.' : 'Your password is securely managed by Supabase Auth.'}</p></div>
      <form onSubmit={handleSubmit(submit)} className="auth-form">
        {mode === 'signup' && <Field label="Full name"><span className="auth-input"><UserRound /><input autoComplete="name" {...register('name')} /></span></Field>}
        <Field label="Email address" error={errors.email?.message}><span className="auth-input"><Mail /><input type="email" autoComplete="email" inputMode="email" {...register('email')} /></span></Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters"><span className="auth-input"><LockKeyhole /><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...register('password')} /></span></Field>
        {(message || authError) && <p className={message.startsWith('Check') ? 'auth-message success' : 'auth-message'} role="status">{message || authError}</p>}
        <Button type="submit" loading={isSubmitting}>{mode === 'login' ? 'Log in' : 'Create account'}</Button>
      </form>
      <p className="auth-security"><LockKeyhole /> Passwords are never stored by SpendSync.</p>
    </Card>
  </main>
}
