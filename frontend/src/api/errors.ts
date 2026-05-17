import type { EmailNotVerifiedDetail } from './types'

interface AxiosError {
  request?: unknown
  response?: {
    status?: number
    data?: { detail?: string | object | Array<{ msg?: string }> }
  }
  message?: string
}

export function parseApiError(err: unknown, fallback: string): string {
  const e = err as AxiosError

  if (e.request && !e.response) {
    return 'Impossible de contacter le serveur, vérifiez votre connexion'
  }

  const detail = e?.response?.data?.detail
  if (!detail) return fallback

  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail[0]?.msg ?? fallback
  }

  return fallback
}

export function isRateLimitError(err: unknown): boolean {
  return (err as AxiosError)?.response?.status === 429
}

export function parseEmailNotVerified(err: unknown): EmailNotVerifiedDetail | null {
  const e = err as AxiosError
  if (e?.response?.status !== 403) return null

  const detail = e?.response?.data?.detail
  if (
    detail &&
    typeof detail === 'object' &&
    !Array.isArray(detail) &&
    (detail as EmailNotVerifiedDetail).code === 'EMAIL_NOT_VERIFIED'
  ) {
    return detail as EmailNotVerifiedDetail
  }
  return null
}
