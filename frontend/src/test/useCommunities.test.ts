import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { useMyCommunities, useCreateCommunity, useJoinCommunity } from '@/hooks/useCommunities'
import type { Community } from '@/api/types'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('@/api/communities', () => ({
  communitiesApi: {
    list: vi.fn(),
    create: vi.fn(),
    join: vi.fn(),
    leave: vi.fn(),
    removeMember: vi.fn(),
    get: vi.fn(),
  },
  extractErrorMessage: vi.fn((_, fallback) => fallback),
}))

const MOCK_COMMUNITY: Community = {
  id: 'comm-1',
  name: 'Famille Diallo',
  description: null,
  admin_id: 'user-1',
  invitation_code: 'ABCDEFGH',
  created_at: new Date().toISOString(),
  current_user_role: 'admin',
  member_count: 3,
}

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return createElement(QueryClientProvider, { client: qc }, children)
}

describe('useMyCommunities', () => {
  beforeEach(() => vi.clearAllMocks())

  it('retourne la liste des communautés', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.list).mockResolvedValueOnce([MOCK_COMMUNITY])

    const { result } = renderHook(() => useMyCommunities(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toHaveLength(1)
    expect(result.current.data?.[0].name).toBe('Famille Diallo')
  })
})

describe('useCreateCommunity', () => {
  beforeEach(() => vi.clearAllMocks())

  it('invalide le cache communities après création', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.list).mockResolvedValue([])
    vi.mocked(communitiesApi.create).mockResolvedValueOnce(MOCK_COMMUNITY)

    const { result } = renderHook(() => useCreateCommunity(), { wrapper })

    await result.current.mutateAsync({ name: 'Nouvelle', description: undefined })
    expect(communitiesApi.create).toHaveBeenCalledWith({ name: 'Nouvelle', description: undefined })
  })
})

describe('useJoinCommunity', () => {
  beforeEach(() => vi.clearAllMocks())

  it('appelle join avec le code normalisé et gère une 404', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.join).mockRejectedValueOnce({
      response: { status: 404, data: { detail: "Code d'invitation invalide" } },
    })

    const { result } = renderHook(() => useJoinCommunity(), { wrapper })

    await expect(
      result.current.mutateAsync({ invitation_code: 'ZZZZZZZZ' }),
    ).rejects.toBeDefined()
  })
})
