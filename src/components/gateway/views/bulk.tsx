'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Layers, Loader2, Send as SendIcon } from 'lucide-react'
import { toast } from 'sonner'
import { analyzeMessage } from '@/lib/sms/segments'
import type { CampaignRow, Pricing, TemplateRow } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api } from '@/components/gateway/fetcher'
import { Badge } from '@/components/ui/badge'
import { money, timeAgo } from '@/components/gateway/shared'

interface BulkResult {
  accepted: number
  failed: number
  charged: number
  campaignId: string | null
  rejected: { to: string; error: string }[]
}

export function BulkView({
  senderId,
  pricing,
  onSent,
}: {
  senderId: string
  pricing: Pricing
  onSent: () => void
}) {
  const [to, setTo] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [message, setMessage] = useState('')
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<BulkResult | null>(null)
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([])

  const loadCampaigns = useCallback(async () => {
    try {
      const res = await api<{ data: CampaignRow[] }>('/api/dashboard/campaigns')
      setCampaigns(res.data)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    api<{ data: TemplateRow[] }>('/api/dashboard/templates')
      .then((res) => setTemplates(res.data))
      .catch(() => {})
    void loadCampaigns()
  }, [loadCampaigns])

  const recipients = useMemo(
    () =>
      to
        .split(/[,\n;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    [to]
  )
  const analysis = useMemo(() => analyzeMessage(message || ''), [message])
  const estCost = analysis.segments * recipients.length * pricing.pricePerSegment

  const send = async () => {
    if (busy) return
    if (!recipients.length || !message.trim()) {
      toast.error('Add recipients and a message body.')
      return
    }
    setBusy(true)
    setResult(null)
    try {
      const res = await api<BulkResult>('/api/dashboard/send', {
        method: 'POST',
        body: JSON.stringify({ to, message, mode: 'bulk', campaignName: campaignName || undefined }),
      })
      setResult(res)
      toast.success(`Campaign sent — ${res.accepted} accepted, ${res.failed} failed`)
      onSent()
      void loadCampaigns()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk send failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">New campaign</CardTitle>
            <CardDescription>
              Paste up to 500 numbers (one per line or comma-separated). Each SMS is charged per segment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="campaign">Campaign name</Label>
                <Input
                  id="campaign"
                  placeholder="January promo"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Use a template</Label>
                <Select
                  onValueChange={(id) => {
                    const t = templates.find((x) => x.id === id)
                    if (t) setMessage(t.body)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose template…" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                    {templates.length === 0 && (
                      <SelectItem value="_none" disabled>
                        No templates yet
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-to">Recipients</Label>
              <Textarea
                id="bulk-to"
                rows={5}
                placeholder={'+2348012345678\n+2349012345678\n+2347012345678'}
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">{recipients.length} recipient(s) parsed</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-body">Message</Label>
              <Textarea
                id="bulk-body"
                rows={4}
                placeholder="FLASH SALE! Get 20% off everything today only."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {analysis.chars} chars · {analysis.segments} segment{analysis.segments === 1 ? '' : 's'} per
                recipient · est. total{' '}
                <span className="font-medium text-foreground">{money(estCost, pricing.currency)}</span>
              </p>
            </div>
            <Button
              onClick={send}
              disabled={busy || !recipients.length || !message.trim()}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <SendIcon className="mr-1 h-4 w-4" />}
              Launch campaign
            </Button>

            {result && (
              <div className="rounded-lg border p-3 text-sm">
                <div className="font-medium flex items-center gap-2">
                  <Layers className="h-4 w-4 text-emerald-600" />
                  {result.campaignId ? `Campaign ${result.campaignId.slice(0, 8)}… — ` : ''}
                  Accepted {result.accepted} · Failed {result.failed} · Charged{' '}
                  {money(result.charged, pricing.currency)}
                </div>
                {result.rejected.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-red-600 dark:text-red-400">
                    {result.rejected.slice(0, 10).map((r) => (
                      <li key={r.to}>
                        {r.to || '(empty)'} — {r.error}
                      </li>
                    ))}
                    {result.rejected.length > 10 && <li>…and {result.rejected.length - 10} more</li>}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">How bulk works</CardTitle>
            <CardDescription>Campaign mechanics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Every campaign creates a campaign record with sent / failed counters. Each recipient becomes an
              individual message you can track in the log.
            </p>
            <p>
              Numbers are normalized to E.164 (<span className="font-mono text-xs">0801… → +234801…</span>).
              Invalid numbers are listed as rejected and never charged.
            </p>
            <p>
              Same API from code: POST <span className="font-mono text-xs">/api/v1/sms</span> with an array of
              numbers in <span className="font-mono text-xs">to</span>.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent campaigns</CardTitle>
          <CardDescription>Last 10 bulk sends</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Accepted</TableHead>
                <TableHead>Failed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-medium">{c.name}</div>
                    <div className="max-w-[240px] truncate text-xs text-muted-foreground" title={c.body}>
                      {c.body}
                    </div>
                  </TableCell>
                  <TableCell>{c.total}</TableCell>
                  <TableCell className="text-emerald-600 dark:text-emerald-400">{c.sent}</TableCell>
                  <TableCell className="text-red-600 dark:text-red-400">{c.failed}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{c.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {timeAgo(c.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
              {campaigns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                    No campaigns yet — launch your first bulk send.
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
