'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  BookOpen,
  FileText,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Send as SendIcon,
  Sun,
  Wallet,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { api } from '@/components/gateway/fetcher'
import { Logo, money } from '@/components/gateway/shared'
import { OverviewView } from '@/components/gateway/views/overview'
import { SendView } from '@/components/gateway/views/send'
import { BulkView } from '@/components/gateway/views/bulk'
import { TemplatesView } from '@/components/gateway/views/templates'
import { MessagesView } from '@/components/gateway/views/messages'
import { KeysView } from '@/components/gateway/views/keys'
import { DocsView } from '@/components/gateway/views/docs'
import type { StatsResponse, ViewId } from '@/lib/types'

const NAV: { id: ViewId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'send', label: 'Send SMS', icon: SendIcon },
  { id: 'bulk', label: 'Bulk & Campaigns', icon: Layers },
  { id: 'templates', label: 'Templates', icon: FileText },
  { id: 'messages', label: 'Messages', icon: Inbox },
  { id: 'keys', label: 'API Keys', icon: KeyRound },
  { id: 'docs', label: 'API Docs', icon: BookOpen },
]

const TITLES: Record<ViewId, string> = {
  overview: 'Overview',
  send: 'Send SMS',
  bulk: 'Bulk & Campaigns',
  templates: 'Templates',
  messages: 'Message Log',
  keys: 'API Keys',
  docs: 'API Documentation',
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <Sun className="h-4 w-4 dark:hidden" />
      <Moon className="hidden h-4 w-4 dark:block" />
    </Button>
  )
}

export function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [view, setView] = useState<ViewId>('overview')
  const [data, setData] = useState<StatsResponse | null>(null)
  const [mobileNav, setMobileNav] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await api<StatsResponse>('/api/dashboard/stats')
      setData(res)
    } catch {
      // session expired — caller handles next API failure
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const stats = data?.stats
  const pricing = data?.pricing ?? { pricePerSegment: 1.5, currency: 'NGN' }

  const nav = (mobile = false) => (
    <nav className={mobile ? 'space-y-1' : 'flex-1 space-y-1'}>
      {NAV.map((item) => (
        <button
          key={item.id}
          onClick={() => {
            setView(item.id)
            setMobileNav(false)
          }}
          className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            view === item.id
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </button>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-screen bg-muted/30 text-foreground">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-background p-4 md:flex">
        <div className="mb-6 px-1"><Logo /></div>
        {nav()}
        <div className="mt-auto space-y-2 border-t pt-3">
          <div className="px-3 text-xs text-muted-foreground">Signed in as<br /><span className="font-medium text-foreground">{email}</span></div>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={onSignOut}>
            <LogOut className="mr-1 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile nav */}
            <Sheet open={mobileNav} onOpenChange={setMobileNav}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-4">
                <SheetHeader>
                  <SheetTitle><Logo /></SheetTitle>
                </SheetHeader>
                <div className="mt-2">{nav(true)}</div>
                <Button variant="ghost" size="sm" className="mt-4 w-full justify-start" onClick={onSignOut}>
                  <LogOut className="mr-1 h-4 w-4" /> Sign out
                </Button>
              </SheetContent>
            </Sheet>
            <h1 className="truncate text-lg font-semibold">{TITLES[view]}</h1>
          </div>
          <div className="flex items-center gap-2">
            {stats && (
              <>
                <Badge variant="outline" className="hidden border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-300 sm:inline-flex">
                  provider: {stats.provider}
                </Badge>
                <Badge variant="outline" className="gap-1 border-amber-200 text-amber-700 dark:border-amber-900 dark:text-amber-300">
                  <Wallet className="h-3 w-3" /> {money(stats.credits, stats.currency)}
                </Badge>
              </>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">
          {view === 'overview' && (
            <OverviewView data={data} onNavigate={setView} onRefresh={refresh} />
          )}
          {view === 'send' && (
            <SendView
              senderId={stats?.senderId ?? 'TuraSMS'}
              pricing={pricing}
              onSent={refresh}
            />
          )}
          {view === 'bulk' && (
            <BulkView senderId={stats?.senderId ?? 'TuraSMS'} pricing={pricing} onSent={refresh} />
          )}
          {view === 'templates' && <TemplatesView />}
          {view === 'messages' && <MessagesView />}
          {view === 'keys' && <KeysView />}
          {view === 'docs' && <DocsView senderId={stats?.senderId ?? 'TuraSMS'} />}
        </main>
      </div>
    </div>
  )
}
