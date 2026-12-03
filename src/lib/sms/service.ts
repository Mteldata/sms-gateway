import { db } from '@/lib/db'
import { getProvider } from './providers'
import { analyzeMessage, currency, messageCost, pricePerSegment } from './segments'

export type Source = 'API' | 'DASHBOARD' | 'BULK'

export interface NormalizedRecipient {
  to: string
  error?: string
}

/** Clean + validate a recipient number, normalize to E.164-ish (+XXXXXXXX). */
export function normalizeNumber(raw: string): NormalizedRecipient {
  const cleaned = raw.replace(/[\s()\-.]/g, '')
  if (!cleaned) return { to: '', error: 'empty number' }
  let candidate = cleaned
  // Nigerian local format 0XXXXXXXXXX -> +234XXXXXXXXXX
  if (/^0\d{10}$/.test(candidate)) candidate = `+234${candidate.slice(1)}`
  else if (/^\d{8,15}$/.test(candidate)) candidate = `+${candidate}`
  if (!/^\+[1-9]\d{7,14}$/.test(candidate)) {
    return { to: cleaned, error: `invalid number format: ${raw}` }
  }
  return { to: candidate }
}

export interface SendBatchInput {
  to: string[]
  from?: string
  body: string
  source: Source
  apiKeyId?: string
  campaignName?: string
}

export interface SendBatchRejection {
  to: string
  error: string
}

export interface SendBatchResult {
  campaignId: string | null
  acceptedCount: number
  failedCount: number
  charged: number
  rejected: SendBatchRejection[]
  messageIds: string[]
}

/** Resolve the sender ID: explicit override -> account default -> env default. */
export async function resolveSenderId(explicit?: string): Promise<string> {
  if (explicit && explicit.trim()) return explicit.trim().slice(0, 11)
  const account = await db.account.findFirst()
  return account?.senderId || process.env.DEFAULT_SENDER_ID || 'TuraSMS'
}

export class SendError extends Error {
  status: number
  code?: string
  constructor(message: string, status = 400, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

/**
 * Send one message to many recipients. Creates a Campaign for BULK source,
 * charges credits for accepted messages, calls the active provider per message.
 */
export async function sendBatch(input: SendBatchInput): Promise<SendBatchResult> {
  const body = input.body
  if (!body || !body.trim()) throw new SendError('Message body is required.', 400, 'EMPTY_BODY')
  if (body.length > 1000) throw new SendError('Message body is limited to 1000 characters.', 400, 'BODY_TOO_LONG')
  if (!input.to?.length) throw new SendError('At least one recipient is required.', 400, 'NO_RECIPIENTS')
  if (input.to.length > 500) throw new SendError('Maximum 500 recipients per request.', 400, 'TOO_MANY_RECIPIENTS')

  const normalized = input.to.map(normalizeNumber)
  const rejected: SendBatchRejection[] = []
  const valid = normalized.filter((r) => {
    if (r.error) {
      rejected.push({ to: r.to, error: r.error })
      return false
    }
    return true
  })
  if (valid.length === 0) throw new SendError('No valid recipient numbers were provided.', 400, 'NO_VALID_RECIPIENTS')

  const senderId = await resolveSenderId(input.from)
  const info = analyzeMessage(body)
  const perMessageCost = messageCost(info.segments)
  const totalCost = Math.round(perMessageCost * valid.length * 100) / 100

  const account = await db.account.findFirst()
  if (!account) throw new SendError('Account is not initialized. Run the seed script.', 500, 'NO_ACCOUNT')
  if (account.credits < totalCost) {
    throw new SendError(
      `Insufficient credits: need ${totalCost} ${account.currency}, balance is ${account.credits.toFixed(2)}.`,
      402,
      'INSUFFICIENT_CREDITS'
    )
  }

  const isBulk = input.source === 'BULK'
  const campaign =
    isBulk || (input.campaignName && valid.length > 1)
      ? await db.campaign.create({
          data: {
            name: input.campaignName?.trim() || `Bulk ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
            body,
            senderId,
            total: valid.length,
          },
        })
      : null

  const provider = getProvider()
  const messageIds: string[] = []
  let sent = 0
  let failed = 0
  let charged = 0

  for (const recipient of valid) {
    const message = await db.message.create({
      data: {
        to: recipient.to,
        from: senderId,
        body,
        status: 'QUEUED',
        provider: provider.name,
        segments: info.segments,
        encoding: info.encoding,
        cost: perMessageCost,
        source: input.source,
        apiKeyId: input.apiKeyId ?? null,
        campaignId: campaign?.id ?? null,
      },
    })

    const result = await provider.send({ to: recipient.to, from: senderId, body })

    if (result.status === 'SENT') {
      await db.message.update({
        where: { id: message.id },
        data: { status: 'SENT', providerRef: result.providerRef, updatedAt: new Date() },
      })
      sent += 1
      charged += perMessageCost
    } else {
      await db.message.update({
        where: { id: message.id },
        data: { status: 'FAILED', error: result.error ?? 'Provider error', cost: 0, updatedAt: new Date() },
      })
      failed += 1
    }
    messageIds.push(message.id)
  }

  if (campaign) {
    await db.campaign.update({
      where: { id: campaign.id },
      data: { sent, failed, status: 'COMPLETED' },
    })
  }

  charged = Math.round(charged * 100) / 100
  if (charged > 0) {
    await db.account.update({
      where: { id: account.id },
      data: { credits: { decrement: charged } },
    })
  }

  return {
    campaignId: campaign?.id ?? null,
    acceptedCount: sent,
    failedCount: failed,
    charged,
    rejected,
    messageIds,
  }
}

/**
 * Demo-mode delivery simulation: messages handled by the simulation provider
 * flip from SENT to DELIVERED ~5 seconds after they were accepted.
 * Called by status/list/stats endpoints, mirroring lazy delivery reports.
 */
export async function settleDeliveries(): Promise<void> {
  const cutoff = new Date(Date.now() - 5000)
  await db.message.updateMany({
    where: { provider: 'simulation', status: 'SENT', createdAt: { lt: cutoff } },
    data: { status: 'DELIVERED', deliveredAt: new Date() },
  })
}

export function publicMessage(m: {
  id: string
  to: string
  from: string
  body: string
  status: string
  provider: string
  providerRef: string | null
  error: string | null
  segments: number
  encoding: string
  cost: number
  source: string
  createdAt: Date
  deliveredAt: Date | null
}) {
  return {
    id: m.id,
    to: m.to,
    from: m.from,
    body: m.body,
    status: m.status,
    provider: m.provider,
    providerRef: m.providerRef,
    error: m.error,
    segments: m.segments,
    encoding: m.encoding,
    cost: m.cost,
    currency: currency(),
    source: m.source,
    createdAt: m.createdAt.toISOString(),
    deliveredAt: m.deliveredAt?.toISOString() ?? null,
  }
}

export function pricingSnapshot() {
  return { pricePerSegment: pricePerSegment(), currency: currency() }
}
