import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { toast } from 'sonner'
import { getRefetchInterval, usePledge, useUpdateProgress } from '@/hooks/useSessions'
import type { ContributionRead, PrayerSessionDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/api/sessions', () => ({
  sessionsApi: {
    get: vi.fn(),
    reserve: vi.fn(),
    updateProgress: vi.fn(),
    list: vi.fn(),
    create: vi.fn(),
    close: vi.fn(),
  },
  parseApiError: vi.fn((err: { response?: { data?: { detail?: string } } }, fallback: string) =>
    err?.response?.data?.detail ?? fallback,
  ),
}))

function makeWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children)
}

// ── getRefetchInterval ──────────────────────────────────────────────────────

describe('getRefetchInterval', () => {
  const base = {
    id: 's1',
    community_id: 'c1',
    session_type: 'wird',
    title: 'T',
    status: 'active',
    khatm_repetitions: null,
    content_name: null,
    target_count: 100,
    deadline: null,
    created_by: null,
    created_at: '',
    creator: null,
    total_pledged: null,
    total_completed: null,
    completion_percentage: 0,
    contributions: [],
    juz_total: null,
    juz_reserved: null,
    juz_completed: null,
    juz_assignments: [],
    my_contribution: null,
    my_juz_count: null,
  } satisfies PrayerSessionDetail

  it('retourne 5000 pour une session active', () => {
    expect(getRefetchInterval({ ...base, status: 'active' })).toBe(5000)
  })

  it('retourne false pour une session complete', () => {
    expect(getRefetchInterval({ ...base, status: 'complete' })).toBe(false)
  })

  it('retourne false pour une session archivée', () => {
    expect(getRefetchInterval({ ...base, status: 'archived' })).toBe(false)
  })

  it('retourne false si data est undefined', () => {
    expect(getRefetchInterval(undefined)).toBe(false)
  })
})

// ── usePledge ───────────────────────────────────────────────────────────────

describe('usePledge', () => {
  beforeEach(() => vi.clearAllMocks())

  it("affiche le message du backend sur dépassement d'objectif", async () => {
    const { sessionsApi } = await import('@/api/sessions')
    vi.mocked(sessionsApi.reserve).mockRejectedValueOnce({
      response: {
        status: 400,
        data: { detail: 'Réservation refusée : 0 place(s) disponible(s) sur 1000' },
      },
    })

    const { result } = renderHook(() => usePledge('sess-1'), { wrapper: makeWrapper() })

    await act(async () => {
      await result.current.mutateAsync(600).catch(() => {})
    })

    expect(toast.error).toHaveBeenCalledWith(
      'Réservation refusée : 0 place(s) disponible(s) sur 1000',
    )
  })

  it('appelle sessionsApi.reserve avec le bon count', async () => {
    const { sessionsApi } = await import('@/api/sessions')
    vi.mocked(sessionsApi.reserve).mockResolvedValueOnce({
      id: 'c1', session_id: 'sess-1', user_id: 'u1', updated_at: '',
      reserved_count: 300,
      completed_count: 0,
    } satisfies ContributionRead)

    const { result } = renderHook(() => usePledge('sess-1'), { wrapper: makeWrapper() })

    await act(async () => {
      await result.current.mutateAsync(300)
    })

    expect(sessionsApi.reserve).toHaveBeenCalledWith('sess-1', 300)
  })
})

// ── useUpdateProgress ───────────────────────────────────────────────────────

describe('useUpdateProgress', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche une erreur si completed dépasse pledged', async () => {
    const { sessionsApi } = await import('@/api/sessions')
    vi.mocked(sessionsApi.updateProgress).mockRejectedValueOnce({
      response: {
        status: 400,
        data: { detail: 'completed_count (500) > reserved_count (400)' },
      },
    })

    const { result } = renderHook(() => useUpdateProgress('sess-1'), { wrapper: makeWrapper() })

    await act(async () => {
      await result.current.mutateAsync(500).catch(() => {})
    })

    expect(toast.error).toHaveBeenCalledWith('completed_count (500) > reserved_count (400)')
  })

  it('appelle sessionsApi.updateProgress avec le bon count', async () => {
    const { sessionsApi } = await import('@/api/sessions')
    vi.mocked(sessionsApi.updateProgress).mockResolvedValueOnce({
      id: 'c1', session_id: 'sess-1', user_id: 'u1', updated_at: '',
      reserved_count: 400,
      completed_count: 200,
    } satisfies ContributionRead)

    const { result } = renderHook(() => useUpdateProgress('sess-1'), { wrapper: makeWrapper() })

    await act(async () => {
      await result.current.mutateAsync(200)
    })

    expect(sessionsApi.updateProgress).toHaveBeenCalledWith('sess-1', 200)
  })
})
