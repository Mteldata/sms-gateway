// Shared client-facing types for the TuraSMS dashboard.

export interface PublicMessage {
  id: string
  to: string
  from: string
  body: string
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED'
  provider: string
  providerRef: string | null
  error: string | null
  segments: number
  encoding: string
  cost: number
  currency: string
  source: string
  createdAt: string
  deliveredAt: string | null
}

export interface DaySeriesPoint {
  day: string
  sent: number
  failed: number
}

export interface GatewayStats {
  credits: number
  currency: string
  senderId: string
  provider: string
  totals: {
    all: number
    queued: number
    sent: number
    delivered: number
    failed: number
  }
  today: { count: number; delivered: number; failed: number }
  series: DaySeriesPoint[]
  counts: { keys: number; activeKeys: number; templates: number; campaigns: number }
}

export interface Pricing {
  pricePerSegment: number
  currency: string
}

export interface StatsResponse {
  stats: GatewayStats
  recent: PublicMessage[]
  pricing: Pricing
}

export interface TemplateRow {
  id: string
  name: string
  body: string
  createdAt: string
  updatedAt: string
}

export interface KeyRow {
  id: string
  name: string
  prefix: string
  mode: string
  revoked: boolean
  lastUsedAt: string | null
  createdAt: string
  token?: string
}

export interface CampaignRow {
  id: string
  name: string
  body: string
  senderId: string
  total: number
  sent: number
  failed: number
  status: string
  createdAt: string
}

export type ViewId = 'overview' | 'send' | 'bulk' | 'templates' | 'messages' | 'keys' | 'docs'
