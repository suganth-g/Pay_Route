/**
 * Demonstration-only client-side webhook signature utility.
 * Never use frontend-only secret handling or verification in production.
 */

export function generateDemoSigningSecret(): {
  fullDemoSecret: string
  masked: string
} {
  const chars = '0123456789abcdef'
  let suffix = ''
  for (let i = 0; i < 20; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]
  }
  return {
    fullDemoSecret: `whsec_demo_${suffix}`,
    masked: `whsec_demo_••••••••${suffix.slice(-4)}`,
  }
}

/**
 * Deterministic fallback hash if Web Crypto subtle is unavailable (e.g., non-HTTPS context).
 */
function fallbackHashHex(input: string): string {
  let h1 = 0xdeadbeef ^ input.length
  let h2 = 0x41c6ce57 ^ input.length
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  const part1 = ((h1 >>> 0).toString(16)).padStart(8, '0')
  const part2 = ((h2 >>> 0).toString(16)).padStart(8, '0')
  return `${part1}${part2}${part1}${part2}`
}

export async function signPayloadDemo(
  payload: string,
  timestampSec: number,
  secret: string
): Promise<string> {
  const message = `${timestampSec}.${payload}`
  try {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
      const enc = new TextEncoder()
      const key = await globalThis.crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      )
      const sigBuffer = await globalThis.crypto.subtle.sign(
        'HMAC',
        key,
        enc.encode(message)
      )
      return Array.from(new Uint8Array(sigBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    }
  } catch {
    // Fallback below
  }
  return fallbackHashHex(`${secret}:${message}`)
}

export function validateTimestampWindow(
  timestampSec: number,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000)
): { valid: boolean; ageSec: number; reason: string } {
  const ageSec = nowSec - timestampSec
  if (!Number.isFinite(timestampSec) || timestampSec <= 0) {
    return { valid: false, ageSec: 0, reason: 'Invalid UNIX timestamp.' }
  }
  if (Math.abs(ageSec) > toleranceSec) {
    return {
      valid: false,
      ageSec,
      reason: `Timestamp outside ±${toleranceSec}s replay tolerance window (age: ${ageSec}s).`,
    }
  }
  return {
    valid: true,
    ageSec,
    reason: `Timestamp accepted within ±${toleranceSec}s window (age: ${ageSec}s).`,
  }
}

export async function verifySignatureDemo(params: {
  payload: string
  timestampSec: number
  secret: string
  providedSignature: string
  toleranceSec?: number
  nowSec?: number
}): Promise<{
  signatureMatch: boolean
  timestampValid: boolean
  expectedSignature: string
  reason: string
}> {
  const expectedSignature = await signPayloadDemo(
    params.payload,
    params.timestampSec,
    params.secret
  )
  const signatureMatch =
    expectedSignature.toLowerCase() === params.providedSignature.trim().toLowerCase()
  const tsCheck = validateTimestampWindow(
    params.timestampSec,
    params.toleranceSec ?? 300,
    params.nowSec
  )

  const reason =
    signatureMatch && tsCheck.valid
      ? 'Signature and timestamp verified (demo only).'
      : !signatureMatch
        ? 'Signature mismatch — payload, timestamp, or secret differs.'
        : tsCheck.reason

  return {
    signatureMatch,
    timestampValid: tsCheck.valid,
    expectedSignature,
    reason,
  }
}
