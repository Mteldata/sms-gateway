'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CodeBlock } from '@/components/gateway/shared'

export function DocsView({ senderId }: { senderId: string }) {
  // DocsView only mounts on the client (post-login), so window is always available here.
  const [origin] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://your-app.vercel.app'
  )

  const curlSend = `curl -X POST ${origin}/api/v1/sms \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": ["+2348012345678", "+2349012345678"],
    "from": "${senderId}",
    "message": "Your verification code is 4821"
  }'`

  const curlStatus = `curl ${origin}/api/v1/sms/<message_id> \\
  -H "Authorization: Bearer sk_live_your_key"`

  const curlBalance = `curl ${origin}/api/v1/balance \\
  -H "Authorization: Bearer sk_live_your_key"`

  const nodeSend = `const res = await fetch("${origin}/api/v1/sms", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_live_your_key",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    to: "+2348012345678",
    from: "${senderId}",
    message: "Hello from my app!",
  }),
});
const data = await res.json();
console.log(data.data[0].status); // SENT -> DELIVERED`

  const pythonSend = `import requests

res = requests.post(
    "${origin}/api/v1/sms",
    headers={"Authorization": "Bearer sk_live_your_key"},
    json={
        "to": "+2348012345678",
        "from": "${senderId}",
        "message": "Hello from my app!",
    },
)
print(res.json()["data"][0]["status"])  # SENT -> DELIVERED`

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Getting started</CardTitle>
          <CardDescription>
            Base URL: <span className="font-mono">{origin}</span> — all requests and responses are JSON.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border p-3 text-sm">
            <div className="font-semibold">Authentication</div>
            <p className="mt-1 text-muted-foreground">
              Every <span className="font-mono">/api/v1/*</span> call needs an API key from the API Keys page.
              Send it as a header — both styles work:
            </p>
            <pre className="mt-2 overflow-x-auto rounded bg-muted p-2 font-mono text-xs">
{`Authorization: Bearer sk_live_...
x-api-key: sk_live_...`}
            </pre>
          </div>
          <Tabs defaultValue="curl">
            <TabsList>
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="node">Node.js</TabsTrigger>
              <TabsTrigger value="python">Python</TabsTrigger>
            </TabsList>
            <TabsContent value="curl" className="space-y-3">
              <CodeBlock code={curlSend} lang="send an SMS" />
              <CodeBlock code={curlStatus} lang="check delivery status" />
              <CodeBlock code={curlBalance} lang="check credit balance" />
            </TabsContent>
            <TabsContent value="node">
              <CodeBlock code={nodeSend} lang="javascript" />
            </TabsContent>
            <TabsContent value="python">
              <CodeBlock code={pythonSend} lang="python" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Endpoints</CardTitle>
          <CardDescription>All endpoints accept and return JSON</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Method</TableHead>
                <TableHead>Path</TableHead>
                <TableHead className="hidden sm:table-cell">Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                ['POST', '/api/v1/sms', 'Send one or many SMS (array in "to" = bulk)'],
                ['GET', '/api/v1/sms', 'List messages (?page=&limit=&status=)'],
                ['GET', '/api/v1/sms/:id', 'Delivery status of a single message'],
                ['GET', '/api/v1/balance', 'Remaining credits + pricing'],
                ['GET', '/api/v1/templates', 'List reusable templates'],
                ['GET', '/api/health', 'Service health + active provider'],
              ].map(([method, path, desc]) => (
                <TableRow key={path + method}>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">{method}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{path}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{desc}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Message status lifecycle</CardTitle>
            <CardDescription>Same states as the big gateways</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[
              ['QUEUED', 'Accepted into TuraSMS, provider call pending'],
              ['SENT', 'Accepted by the provider — start billing here'],
              ['DELIVERED', 'Handset confirmed receipt (simulated in demo mode)'],
              ['FAILED', 'Provider rejected or invalid number — never charged'],
            ].map(([s, d]) => (
              <div key={s} className="flex gap-3">
                <code className="w-24 shrink-0 font-mono text-xs font-semibold">{s}</code>
                <span className="text-muted-foreground">{d}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Error codes</CardTitle>
            <CardDescription>Non-2xx responses look like {'{ ok: false, error, code }'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>HTTP</TableHead>
                  <TableHead>code</TableHead>
                  <TableHead className="hidden sm:table-cell">Meaning</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  ['400', 'MISSING_TO / MISSING_MESSAGE / NO_VALID_RECIPIENTS'],
                  ['401', 'UNAUTHENTICATED / KEY_REVOKED'],
                  ['402', 'INSUFFICIENT_CREDITS'],
                  ['404', 'NOT_FOUND'],
                  ['429*', 'TOO_MANY_RECIPIENTS (500 cap)'],
                ].map(([http, code]) => (
                  <TableRow key={code}>
                    <TableCell className="font-mono text-xs">{http}</TableCell>
                    <TableCell className="font-mono text-xs" colSpan={2}>
                      {code}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Switching to a real provider</CardTitle>
          <CardDescription>
            Demo mode uses the built-in simulator. Set env vars to go live — the API never changes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SMS_PROVIDER=</TableHead>
                <TableHead>Required env vars</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                ['simulation (default)', '— none —'],
                ['termii', 'TERMII_API_KEY'],
                ['africastalking', 'AT_USERNAME, AT_API_KEY'],
                ['twilio', 'TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM'],
              ].map(([p, env]) => (
                <TableRow key={p}>
                  <TableCell className="font-mono text-xs">{p}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{env}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
