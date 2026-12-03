// Provider adapters. TuraSMS ships with a simulation provider (demo mode,
// no real SMS is sent) and ready-to-use adapters for Termii, Africa's Talking
// and Twilio — activated via the SMS_PROVIDER env var + provider credentials.

export interface SendArgs {
  to: string
  from: string
  body: string
}

export interface ProviderSendResult {
  provider: string
  providerRef: string | null
  status: 'SENT' | 'FAILED'
  error?: string
}

export interface SmsProvider {
  name: string
  send(args: SendArgs): Promise<ProviderSendResult>
}

function ref(prefix: string): string {
  return `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`
}

/** Demo provider — simulates an accept + delivery lifecycle, costs nothing. */
const simulation: SmsProvider = {
  name: 'simulation',
  async send({ to }: SendArgs): Promise<ProviderSendResult> {
    // No real API call. The message is stored and lazily marked DELIVERED
    // a few seconds later by settleDeliveries() to imitate delivery reports.
    return { provider: 'simulation', providerRef: ref('SIM'), status: 'SENT' }
  },
}

/** Termii (Nigeria) — https://developers.termii.com */
const termii: SmsProvider = {
  name: 'termii',
  async send({ to, from, body }: SendArgs): Promise<ProviderSendResult> {
    const apiKey = process.env.TERMII_API_KEY
    if (!apiKey) {
      return { provider: 'termii', providerRef: null, status: 'FAILED', error: 'TERMII_API_KEY is not configured' }
    }
    try {
      const res = await fetch('https://api.ng.termii.com/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, from, sms: body, api_key: apiKey }),
      })
      const data = (await res.json()) as { message_id?: string; message?: string; error?: string }
      if (!res.ok || data.error) {
        return { provider: 'termii', providerRef: null, status: 'FAILED', error: data.error || `Termii HTTP ${res.status}` }
      }
      return { provider: 'termii', providerRef: data.message_id ?? ref('TMI'), status: 'SENT' }
    } catch (e) {
      return { provider: 'termii', providerRef: null, status: 'FAILED', error: e instanceof Error ? e.message : 'Termii request failed' }
    }
  },
}

/** Africa's Talking — https://developers.africastalking.com */
const africastalking: SmsProvider = {
  name: 'africastalking',
  async send({ to, from, body }: SendArgs): Promise<ProviderSendResult> {
    const apiKey = process.env.AT_API_KEY
    const username = process.env.AT_USERNAME
    if (!apiKey || !username) {
      return { provider: 'africastalking', providerRef: null, status: 'FAILED', error: 'AT_API_KEY / AT_USERNAME are not configured' }
    }
    try {
      const form = new URLSearchParams()
      form.set('username', username)
      form.set('to', to)
      form.set('message', body)
      if (from && from !== 'TuraSMS') form.set('from', from)
      const res = await fetch('https://api.africastalking.com/version1/messaging', {
        method: 'POST',
        headers: {
          apiKey,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: form.toString(),
      })
      const data = (await res.json()) as {
        SMSMessageData?: { Recipients?: { messageId?: string; status?: string }[] }
        message?: string
      }
      const recipient = data.SMSMessageData?.Recipients?.[0]
      if (!res.ok || !recipient) {
        return { provider: 'africastalking', providerRef: null, status: 'FAILED', error: data.message || `Africa's Talking HTTP ${res.status}` }
      }
      return { provider: 'africastalking', providerRef: recipient.messageId ?? ref('AT'), status: 'SENT' }
    } catch (e) {
      return { provider: 'africastalking', providerRef: null, status: 'FAILED', error: e instanceof Error ? e.message : "Africa's Talking request failed" }
    }
  },
}

/** Twilio — https://www.twilio.com/docs/sms */
const twilio: SmsProvider = {
  name: 'twilio',
  async send({ to, from, body }: SendArgs): Promise<ProviderSendResult> {
    const sid = process.env.TWILIO_ACCOUNT_SID
    const token = process.env.TWILIO_AUTH_TOKEN
    const fromNumber = process.env.TWILIO_FROM || from
    if (!sid || !token) {
      return { provider: 'twilio', providerRef: null, status: 'FAILED', error: 'TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN are not configured' }
    }
    try {
      const form = new URLSearchParams()
      form.set('To', to)
      form.set('From', fromNumber)
      form.set('Body', body)
      const auth = Buffer.from(`${sid}:${token}`).toString('base64')
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      })
      const data = (await res.json()) as { sid?: string; message?: string }
      if (!res.ok || !data.sid) {
        return { provider: 'twilio', providerRef: null, status: 'FAILED', error: data.message || `Twilio HTTP ${res.status}` }
      }
      return { provider: 'twilio', providerRef: data.sid, status: 'SENT' }
    } catch (e) {
      return { provider: 'twilio', providerRef: null, status: 'FAILED', error: e instanceof Error ? e.message : 'Twilio request failed' }
    }
  },
}

const PROVIDERS: Record<string, SmsProvider> = {
  simulation,
  termii,
  africastalking,
  twilio,
}

export function getProvider(name?: string): SmsProvider {
  const key = (name || process.env.SMS_PROVIDER || 'simulation').toLowerCase()
  return PROVIDERS[key] ?? simulation
}

export function activeProviderName(): string {
  return (process.env.SMS_PROVIDER || 'simulation').toLowerCase()
}
