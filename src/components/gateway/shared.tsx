'use client'

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Check, Copy, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<string, string> = {
  DELIVERED:
    'bg-emerald-100 text-emerald-700 border-transparent dark:bg-emerald-950/70 dark:text-emerald-300',
  SENT: 'bg-amber-100 text-amber-700 border-transparent dark:bg-amber-950/70 dark:text-amber-300',
  FAILED: 'bg-red-100 text-red-700 border-transparent dark:bg-red-950/70 dark:text-red-300',
  QUEUED: 'bg-zinc-100 text-zinc-600 border-transparent dark:bg-zinc-800 dark:text-zinc-300',
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge className={cn('border', STATUS_STYLES[status] ?? STATUS_STYLES.QUEUED)}>{status}</Badge>
}

export function StatCard({
  title,
  value,
  sub,
  icon: Icon,
}: {
  title: string
  value: string
  sub?: string
  icon: LucideIcon
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  )
}

export function money(amount: number, currencyCode = 'NGN'): string {
  if (currencyCode === 'NGN') {
    return `₦${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  return `${currencyCode} ${amount.toFixed(2)}`
}

export function timeAgo(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

export function CodeBlock({
  code,
  lang = 'bash',
  className,
}: {
  code: string
  lang?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable — ignore
    }
  }
  return (
    <div className={cn('overflow-hidden rounded-lg border bg-zinc-950 text-zinc-100', className)}>
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">{lang}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 gap-1 px-2 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          onClick={copy}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 9h8M8 13h5" />
        </svg>
      </div>
      {!compact && <span className="text-lg font-semibold tracking-tight">TuraSMS</span>}
    </div>
  )
}
