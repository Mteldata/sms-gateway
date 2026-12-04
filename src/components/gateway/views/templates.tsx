'use client'

import { useCallback, useEffect, useState } from 'react'
import { FileText, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { analyzeMessage } from '@/lib/sms/segments'
import type { TemplateRow } from '@/lib/types'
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
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/components/gateway/fetcher'
import { timeAgo } from '@/components/gateway/shared'

export function TemplatesView() {
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TemplateRow | null>(null)
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<TemplateRow | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await api<{ data: TemplateRow[] }>('/api/dashboard/templates')
      setTemplates(res.data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load templates')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openNew = () => {
    setEditing(null)
    setName('')
    setBody('')
    setDialogOpen(true)
  }

  const openEdit = (t: TemplateRow) => {
    setEditing(t)
    setName(t.name)
    setBody(t.body)
    setDialogOpen(true)
  }

  const save = async () => {
    if (saving) return
    if (!name.trim() || !body.trim()) {
      toast.error('Name and body are required.')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await api(`/api/dashboard/templates/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name, body }),
        })
        toast.success('Template updated')
      } else {
        await api('/api/dashboard/templates', { method: 'POST', body: JSON.stringify({ name, body }) })
        toast.success('Template created')
      }
      setDialogOpen(false)
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleting) return
    try {
      await api(`/api/dashboard/templates/${deleting.id}`, { method: 'DELETE' })
      toast.success('Template deleted')
      setDeleting(null)
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const analysis = analyzeMessage(body || '')

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Reusable message bodies for single sends and campaigns. Placeholders like{' '}
          <span className="font-mono">{'{{name}}'}</span> are left for your app to substitute.
        </p>
        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={openNew}>
          <Plus className="mr-1 h-4 w-4" /> New template
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="h-32 animate-pulse bg-muted/50" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <Card key={t.id}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="truncate">{t.name}</span>
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                </CardTitle>
                <CardDescription>{timeAgo(t.updatedAt)}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-3 min-h-[3rem] text-sm text-muted-foreground">{t.body}</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(t)}>
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="text-red-600 dark:text-red-400" onClick={() => setDeleting(t)}>
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {templates.length === 0 && (
            <Card className="sm:col-span-2 lg:col-span-3">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No templates yet — create your first one (OTP, order update, promo…).
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit template' : 'New template'}</DialogTitle>
            <DialogDescription>Used by the dashboard and available over the API.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-name">Name</Label>
              <Input
                id="tpl-name"
                placeholder="OTP verification"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-body">Body</Label>
              <Textarea
                id="tpl-body"
                rows={4}
                placeholder="Your {{app}} code is {{code}}. Expires in 10 minutes."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {analysis.chars} chars · {analysis.segments} segment{analysis.segments === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={save} disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Create template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.name}&rdquo; will be removed permanently. Existing sent messages are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={remove}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
