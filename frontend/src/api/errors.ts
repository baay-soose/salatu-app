interface AxiosError {
  // présent si la requête a été émise mais aucune réponse reçue (erreur réseau)
  request?: unknown
  // présent si le serveur a répondu
  response?: {
    status?: number
    data?: { detail?: string | Array<{ msg?: string }> }
  }
  message?: string
}

/**
 * Extrait un message lisible depuis une erreur Axios.
 * - Pas de réponse du serveur → message "impossible de contacter le serveur"
 * - response.data.detail string → message du backend
 * - response.data.detail tableau (Pydantic 422) → premier message
 * - Sinon → fallback fourni
 */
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
