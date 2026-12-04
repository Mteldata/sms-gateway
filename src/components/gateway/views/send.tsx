'use client'

import { useMemo, useState } from 'react'
import { Loader2, MessageSquareText, Send as SendIcon } from 'lucide-react'
import { toast } from 'sonner'
import { analyzeMessage } from '@/lib/sms/segments'
import type { Pricing } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/components/gateway/fetcher'
import { money } from '@/components/gateway/shared'

interface SendResult {
  accepted: number
  failed: number
  charged: number
  rejected: { to: string; error: string }[]
}

export function SendView({
  senderId,
  pricing,
  onSent,
}: {
  senderId: string
  pricing: Pricing
  onSent: () => void
}) {
  const [to, setTo] = useState('')
  const [from, setFrom] = useState(senderId)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<SendResult | null>(null)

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
      toast.error('Add at least one recipient and a message body.')
      return
    }
    setBusy(true)
    setResult(null)
    try {
      const res = await api<SendResult>('/api/dashboard/send', {
        method: 'POST',
        body: JSON.stringify({ to, from, message, mode: 'single' }),
      })
      setResult(res)
      toast.success(`Sent to ${res.accepted} recipient${res.accepted === 1 ? '' : 's'} — charged ${money(res.charged, pricing.currency)}`)
      onSent()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Send failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle className="text-base">Compose message</CardTitle>
          <CardDescription>
            One number per line or comma-separated. Local format 080… is normalized to +234…
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="to">Recipients</Label>
            <Textarea
              id="to"
              rows={3}
              placeholder={'+2348012345678\n+2349087654321'}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">{recipients.length} recipient(s)</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="from">Sender ID</Label>
            <Input id="from" value={from} onChange={(e) => setFrom(e.target.value)} maxLength={11} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="body">Message</Label>
            <Textarea
              id="body"
              rows={5}
              placeholder="Your verification code is 4821. It expires in 10 minutes."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {analysis.chars} chars · {analysis.encoding} · {analysis.segments} segment
              {analysis.segments === 1 ? '' : 's'} · est. cost{' '}
              <span className="font-medium text-foreground">{money(estCost, pricing.currency)}</span>
            </p>
          </div>
          <Button
            onClick={send}
            disabled={busy || !recipients.length || !message.trim()}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <SendIcon className="mr-1 h-4 w-4" />}
            Send SMS
          </Button>

          {result && (
            <div className="rounded-lg border p-3 text-sm">
              <div className="font-medium">
                Accepted {result.accepted} · Failed {result.failed} · Charged {money(result.charged, pricing.currency)}
              </div>
              {result.rejected.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-red-600 dark:text-red-400">
                  {result.rejected.map((r) => (
                    <li key={r.to}>
                      {r.to || '(empty)'} — {r.error}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Live preview</CardTitle>
          <CardDescription>How the message appears on a phone</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border bg-muted/50 p-4">
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-600 px-4 py-2.5 text-sm text-white shadow">
              <div className="mb-0.5 text-[11px] font-semibold opacity-80">
                {from || senderId} · now
              </div>
              {message.trim() ? message : <span className="opacity-70">Your message preview…</span>}
            </div>
          </div>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-3.5 w-3.5" />
              GSM-7: 160 chars (153 when concatenated) · Unicode: 70 chars (67 concatenated)
            </div>
            <div>Failed messages are never charged. Credits update instantly in the top bar.</div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
