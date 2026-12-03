'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { api } from '@/components/gateway/fetcher'
import { Dashboard } from '@/components/gateway/dashboard'
import { Landing } from '@/components/gateway/landing'
import { LoginView } from '@/components/gateway/login-view'

type Phase = 'loading' | 'landing' | 'login' | 'app'

export function GatewayApp() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [email, setEmail] = useState('')

  useEffect(() => {
    api<{ email: string }>('/api/auth/me')
      .then((res) => {
        setEmail(res.email)
        setPhase('app')
      })
      .catch(() => setPhase('landing'))
  }, [])

  const signOut = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore
    }
    setPhase('landing')
  }

  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  if (phase === 'app') {
    return <Dashboard email={email} onSignOut={signOut} />
  }

  if (phase === 'login') {
    return (
      <LoginView
        onSignedIn={async () => {
          try {
            const res = await api<{ email: string }>('/api/auth/me')
            setEmail(res.email)
          } catch {
            // ignore
          }
          setPhase('app')
        }}
        onBack={() => setPhase('landing')}
      />
    )
  }

  return (
    <Landing
      onSignIn={() => setPhase('login')}
      onDashboard={async () => {
        // If already signed in, go straight to the dashboard; otherwise show login.
        try {
          const res = await api<{ email: string }>('/api/auth/me')
          setEmail(res.email)
          setPhase('app')
        } catch {
          setPhase('login')
        }
      }}
    />
  )
}
