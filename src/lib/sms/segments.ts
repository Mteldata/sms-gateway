// SMS segment counting + pricing.
//
// GSM-7 encoding: 160 chars per single SMS, 153 per segment when concatenated.
// UCS-2 (unicode/emoji): 70 chars per single SMS, 67 per segment when concatenated.

const GSM7_CHARS = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà^{}\\[~]|€"
)

export function isGsm7(text: string): boolean {
  for (const ch of text) {
    if (!GSM7_CHARS.has(ch)) return false
  }
  return true
}

export interface SegmentInfo {
  chars: number
  encoding: 'GSM-7' | 'UCS-2'
  segments: number
}

export function analyzeMessage(body: string): SegmentInfo {
  const chars = [...body].length
  const gsm = isGsm7(body)
  let segments: number
  if (gsm) {
    segments = chars <= 160 ? 1 : Math.ceil(chars / 153)
  } else {
    segments = chars <= 70 ? 1 : Math.ceil(chars / 67)
  }
  return { chars, encoding: gsm ? 'GSM-7' : 'UCS-2', segments: Math.max(segments, 1) }
}

export function pricePerSegment(): number {
  const v = parseFloat(process.env.PRICE_PER_SEGMENT || '1.5')
  return Number.isFinite(v) && v > 0 ? v : 1.5
}

export function messageCost(segments: number): number {
  return Math.round(segments * pricePerSegment() * 100) / 100
}

export function currency(): string {
  return 'NGN'
}
