'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react'
import type { PublicMessage } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api } from '@/components/gateway/fetcher'
import { StatusBadge, money, timeAgo } from '@/components/gateway/shared'

const PAGE_SIZE = 15

export function MessagesView() {
  const [data, setData] = useState<PublicMessage[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<string>('ALL')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
      if (status !== 'ALL') params.set('status', status)
      if (query.trim()) params.set('q', query.trim())
      const res = await api<{ data: PublicMessage[]; total: number }>(`/api/dashboard/messages?${params}`)
      setData(res.data)
      setTotal(res.total)
    } catch {
      // keep old data
    } finally {
      setLoading(false)
    }
  }, [page, status, query])

  useEffect(() => {
    void load()
  }, [load])

  // debounce search box -> query
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q)
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [q])

  const pages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total])

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Message log</CardTitle>
          <CardDescription>
            {total} message{total === 1 ? '' : 's'} — status auto-updates as the simulator settles deliveries
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="w-48 pl-8"
              placeholder="Search number or text…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="SENT">Sent</SelectItem>
              <SelectItem value="QUEUED">Queued</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => void load()} aria-label="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>To</TableHead>
              <TableHead className="hidden md:table-cell">Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden sm:table-cell">Seg</TableHead>
              <TableHead className="hidden sm:table-cell">Cost</TableHead>
              <TableHead className="hidden lg:table-cell">Source</TableHead>
              <TableHead className="hidden lg:table-cell">Provider</TableHead>
              <TableHead className="text-right">When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-mono text-xs">{m.to}</TableCell>
                <TableCell
                  className="hidden max-w-[260px] truncate md:table-cell"
                  title={m.error ? `${m.body} — ${m.error}` : m.body}
                >
                  {m.body}
                  {m.status === 'FAILED' && m.error && (
                    <span className="ml-1 text-xs text-red-600 dark:text-red-400">({m.error})</span>
                  )}
                </TableCell>
                <TableCell><StatusBadge status={m.status} /></TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Badge variant="outline">{m.segments}</Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{money(m.cost, m.currency)}</TableCell>
                <TableCell className="hidden text-xs lg:table-cell">{m.source}</TableCell>
                <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">{m.provider}</TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">{timeAgo(m.createdAt)}</TableCell>
              </TableRow>
            ))}
            {data.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                  No messages match the current filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {page} of {pages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
