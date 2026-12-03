'use client'

import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CodeBlock, Logo } from '@/components/gateway/shared'

const SEND_SAMPLE = `curl -X POST https://your-app.vercel.app/api/v1/sms \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+2348012345678",
    "from": "TuraSMS",
    "message": "Your verification code is 4821"
  }'`

const RESPONSE_SAMPLE = `{
  "ok": true,
  "accepted": 1,
  "failed": 0,
  "charged": 1.5,
  "data": [
    {
      "id": "msg_01JZ...",
      "to": "+2348012345678",
      "status": "SENT",
      "provider": "simulation",
      "segments": 1,
      "cost": 1.5
    }
  ]
}`

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'One REST API',
    text: 'Send single or bulk SMS with a single POST to /api/v1/sms. JSON in, delivery status out.',
  },
  {
    icon: KeyRound,
    title: 'API keys, test & live',
    text: 'Create and revoke sk_test / sk_live keys from the dashboard. Full token shown once, like Twilio.',
  },
  {
    icon: Layers,
    title: 'Bulk & campaigns',
    text: 'Send to up to 500 recipients per request with a campaign summary of sent vs failed.',
  },
  {
    icon: FileText,
    title: 'Templates',
    text: 'Store reusable message bodies (OTP, order updates, promos) and reuse them in one click.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & logs',
    text: 'Per-message delivery status, segment counting, credit accounting and 7-day charts.',
  },
  {
    icon: ShieldCheck,
    title: 'Pluggable providers',
    text: 'Ships with a simulator (demo mode). Adapters for Termii, Africa\'s Talking and Twilio included.',
  },
]

export function Landing({ onSignIn, onDashboard }: { onSignIn: () => void; onDashboard: () => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#api" className="hover:text-foreground">API</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onSignIn}>Sign in</Button>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={onDashboard}>
              Open dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <Badge variant="outline" className="mb-4 border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-300">
              <Zap className="mr-1 h-3 w-3" /> SMS infrastructure for developers
            </Badge>
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              Ship SMS in <span className="text-emerald-600 dark:text-emerald-400">one API call</span>.
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              TuraSMS is a Twilio-style SMS gateway: one REST API, API keys, delivery reports, bulk campaigns
              and templates — with pluggable providers (Termii, Africa&apos;s Talking, Twilio) and a built-in
              simulator for demo mode.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700" onClick={onDashboard}>
                Open the dashboard <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={onSignIn}>
                <BookOpen className="mr-1 h-4 w-4" /> Sign in & explore
              </Button>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 text-sm text-muted-foreground sm:grid-cols-4">
              <div><span className="block font-semibold text-foreground">4</span>provider adapters</div>
              <div><span className="block font-semibold text-foreground">500</span>recipients / request</div>
              <div><span className="block font-semibold text-foreground">160</span>chars per segment</div>
              <div><span className="block font-semibold text-foreground">CORS</span>ready for browsers</div>
            </div>
          </div>
          <div className="min-w-0 space-y-3">
            <CodeBlock code={SEND_SAMPLE} lang="bash — send" />
            <CodeBlock code={RESPONSE_SAMPLE} lang="json — response" />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Everything a messaging platform needs</h2>
            <p className="mt-2 text-muted-foreground">
              The core of Twilio & Termii — API, keys, campaigns, reporting — rebuilt as an open Next.js stack.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <Card key={f.title} className="border bg-card">
                  <CardContent className="p-6">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <f.icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="api" className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Send your first message in 3 steps</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { n: '1', t: 'Create an API key', d: 'Sign in, open API Keys, create a sk_live key. The token is shown once — store it safely.' },
              { n: '2', t: 'POST /api/v1/sms', d: 'Pass to, from and message. TuraSMS validates numbers, counts segments and charges credits.' },
              { n: '3', t: 'Track delivery', d: 'Poll GET /api/v1/sms/:id for QUEUED → SENT → DELIVERED status, or list everything with filters.' },
            ].map((s) => (
              <Card key={s.n}>
                <CardContent className="p-6">
                  <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 font-semibold text-white">
                    {s.n}
                  </div>
                  <h3 className="font-semibold">{s.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t bg-muted/40">
          <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-16 md:grid-cols-3">
            <div className="md:col-span-2">
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Simple pay-as-you-go pricing</h2>
              <p className="mt-2 text-muted-foreground">
                Every SMS is charged per segment: GSM-7 messages fit 160 characters per segment, unicode 70.
                Credits are deducted automatically — failed sends are never charged.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {['No monthly fee, no setup cost', 'Test keys are free — same API surface', 'Balance endpoint: GET /api/v1/balance'].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CreditCard className="h-4 w-4" /> Simulated pricing
                </div>
                <div className="mt-2 text-3xl font-bold">₦1.50</div>
                <p className="text-sm text-muted-foreground">per SMS segment (demo credits)</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      {/* Footer — sticks to bottom (min-h-screen flex + mt-auto) */}
      <footer className="mt-auto border-t py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2"><Logo compact /> TuraSMS — open SMS gateway demo</div>
          <div>Simulation mode: no real SMS is sent · Built with Next.js</div>
        </div>
      </footer>
    </div>
  )
}
