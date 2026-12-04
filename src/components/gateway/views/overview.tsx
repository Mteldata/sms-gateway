'use client'

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckCircle2, Inbox, RefreshCw, Send, Wallet, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CodeBlock, StatusBadge, StatCard, money, timeAgo } from '@/components/gateway/shared'
import type { StatsResponse, ViewId } from '@/lib/types'

export function OverviewView({
  data,
  onNavigate,
  onRefresh,
}: {
  data: StatsResponse | null
  onNavigate: (v: ViewId) => void
  onRefresh: () => void
}) {
  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-72" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  const { stats, recent, pricing } = data
  const attempted = stats.totals.delivered + stats.totals.sent + stats.totals.failed
  const rate = attempted > 0 ? Math.round(((stats.totals.delivered + stats.totals.sent) / attempted) * 100) : 100
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-app.vercel.app'

  const curl = `curl -X POST ${origin}/api/v1/sms \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"to":"+2348012345678","from":"${stats.senderId}","message":"Hello from TuraSMS"}'`

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Credit balance"
          value={money(stats.credits, stats.currency)}
          sub={`₦${pricing.pricePerSegment.toFixed(2)} per segment`}
          icon={Wallet}
        />
        <StatCard
          title="Sent today"
          value={String(stats.today.count)}
          sub={`${stats.today.delivered} delivered · ${stats.today.failed} failed`}
          icon={Send}
        />
        <StatCard
          title="Delivered (all time)"
          value={String(stats.totals.delivered + stats.totals.sent)}
          sub={`${rate}% accept + delivery rate`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Failed (all time)"
          value={String(stats.totals.failed)}
          sub="Never charged"
          icon={XCircle}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Last 7 days</CardTitle>
            <CardDescription>Accepted vs failed messages per day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={stats.series} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="sentFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="failedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(d: string) =>
                    new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                  }
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  labelFormatter={(d) =>
                    new Date(String(d) + 'T00:00:00').toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  }
                />
                <Area
                  type="monotone"
                  dataKey="sent"
                  name="Accepted"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#sentFill)"
                />
                <Area
                  type="monotone"
                  dataKey="failed"
                  name="Failed"
                  stroke="#dc2626"
                  strokeWidth={2}
                  fill="url(#failedFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Integrate in 1 minute</CardTitle>
            <CardDescription>
              Active provider: <span className="font-medium text-foreground">{stats.provider}</span> · sender ID{' '}
              <span className="font-medium text-foreground">{stats.senderId}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <CodeBlock code={curl} lang="bash" />
            <Button variant="outline" size="sm" className="w-full" onClick={onRefresh}>
              <RefreshCw className="mr-1 h-4 w-4" /> Refresh stats
            </Button>
            <Button
              size="sm"
              className="w-full bg-emerald-600 hover:bg-emerald-700"
              onClick={() => onNavigate('keys')}
            >
              Get an API key
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base">Recent activity</CardTitle>
            <CardDescription>Latest messages across API, dashboard and bulk sends</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate('messages')}>
            <Inbox className="mr-1 h-4 w-4" /> View all
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>To</TableHead>
                <TableHead className="hidden md:table-cell">Message</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Cost</TableHead>
                <TableHead className="hidden sm:table-cell">Source</TableHead>
                <TableHead className="text-right">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-xs">{m.to}</TableCell>
                  <TableCell className="hidden max-w-[220px] truncate md:table-cell" title={m.body}>
                    {m.body}
                  </TableCell>
                  <TableCell><StatusBadge status={m.status} /></TableCell>
                  <TableCell className="hidden sm:table-cell">{money(m.cost, m.currency)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">{m.source}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{timeAgo(m.createdAt)}</TableCell>
                </TableRow>
              ))}
              {recent.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                    No messages yet — send one from the dashboard or API.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
