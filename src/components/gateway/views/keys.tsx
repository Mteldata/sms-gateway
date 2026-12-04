'use client'

import { useCallback, useEffect, useState } from 'react'
import { KeyRound, Loader2, Plus, ShieldOff } from 'lucide-react'
import { toast } from 'sonner'
import type { KeyRow } from '@/lib/types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { CodeBlock, timeAgo } from '@/components/gateway/shared'

export function KeysView() {
  const [keys, setKeys] = useState<KeyRow[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState('Production key')
  const [mode, setMode] = useState<'TEST' | 'LIVE'>('LIVE')
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<KeyRow | null>(null)
  const [revoking, setRevoking] = useState<KeyRow | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await api<{ data: KeyRow[] }>('/api/dashboard/keys')
      setKeys(res.data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load keys')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const create = async () => {
    if (creating) return
    setCreating(true)
    try {
      const res = await api<{ data: KeyRow }>('/api/dashboard/keys', {
        method: 'POST',
        body: JSON.stringify({ name, mode }),
      })
      setCreated(res.data)
      setDialogOpen(false)
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create key')
    } finally {
      setCreating(false)
    }
  }

  const revoke = async () => {
    if (!revoking) return
    try {
      await api(`/api/dashboard/keys/${revoking.id}`, { method: 'DELETE' })
      toast.success(`Key "${revoking.name}" revoked`)
      setRevoking(null)
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Revoke failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Keys authenticate calls to <span className="font-mono">/api/v1/*</span>. Pass as{' '}
          <span className="font-mono">Authorization: Bearer &lt;key&gt;</span> or{' '}
          <span className="font-mono">x-api-key</span>. The full token is shown only once at creation.
        </p>
        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialogOpen(true)}>
          <Plus className="mr-1 h-4 w-4" /> New API key
        </Button>
      </div>

      {created && (
        <Card className="border-emerald-300 dark:border-emerald-800">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-emerald-600" /> Copy your key now
            </CardTitle>
            <CardDescription>
              &ldquo;{created.name}&rdquo; ({created.mode}) — this is the only time the full token is shown.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CodeBlock code={created.token ?? ''} lang="api key" />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Last used</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium">{k.name}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {k.prefix}
                    <span className="text-muted-foreground">…</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={k.mode === 'LIVE' ? 'default' : 'outline'} className={k.mode === 'LIVE' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}>
                      {k.mode}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {k.revoked ? (
                      <Badge className="border-transparent bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300">
                        Revoked
                      </Badge>
                    ) : (
                      <Badge className="border-transparent bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                        Active
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {k.lastUsedAt ? timeAgo(k.lastUsedAt) : 'Never'}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {timeAgo(k.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={k.revoked}
                      className="text-red-600 dark:text-red-400"
                      onClick={() => setRevoking(k)}
                    >
                      <ShieldOff className="mr-1 h-3.5 w-3.5" /> Revoke
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {keys.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                    No API keys yet — create one to start sending.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>
              TEST and LIVE keys hit the same API — the label just helps you organize environments.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="key-name">Name</Label>
              <Input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Production key"
                maxLength={60}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mode</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as 'TEST' | 'LIVE')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LIVE">LIVE (sk_live_…)</SelectItem>
                  <SelectItem value="TEST">TEST (sk_test_…)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={create} disabled={creating || !name.trim()}>
              {creating && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} Create key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!revoking} onOpenChange={(o) => !o && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{revoking?.name}&rdquo; will stop working immediately. Any app still using it will receive 401
              responses.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={revoke}>
              Revoke key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
