import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { LeaveCommunityDialog } from '@/components/communities/LeaveCommunityDialog'

vi.mock('@/api/communities', () => ({
  communitiesApi: {
    leaveImpact: vi.fn(),
    leave: vi.fn(),
    promoteMember: vi.fn(),
  },
  extractErrorMessage: vi.fn((_, fallback) => fallback),
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

describe('LeaveCommunityDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows blocking message when last admin', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: false,
      blocking_reason: 'admin',
      active_reservations: [],
      session_impacts: [],
      is_last_admin: true,
      is_last_member: false,
      promotable_members: [
        { user_id: 'user-1', full_name: 'Membre Test', joined_at: '2026-01-01T00:00:00Z' },
      ],
      community_becomes_inactive: false,
    })

    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={vi.fn()}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    await waitFor(() => {
      expect(screen.getByText(/seul administrateur/i)).toBeInTheDocument()
    })

    const quitBtn = screen.getByRole('button', { name: /quitter/i })
    expect(quitBtn).toBeDisabled()
  })

  it('shows active reservations blocking message', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: false,
      blocking_reason: 'active_reservations',
      active_reservations: [
        {
          session_id: 's1',
          session_title: 'Session Wird',
          reserved_count: 10,
          completed_count: 0,
          session_type: 'wird' as const,
        },
      ],
      session_impacts: [],
      is_last_admin: false,
      is_last_member: false,
      promotable_members: [],
      community_becomes_inactive: false,
    })

    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={vi.fn()}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    await waitFor(() => {
      expect(screen.getByText(/Session Wird/)).toBeInTheDocument()
      expect(screen.getByText(/10 restant/i)).toBeInTheDocument()
    })

    const quitBtns = screen.getAllByRole('button', { name: /quitter/i })
    expect(quitBtns.some((b) => b.hasAttribute('disabled'))).toBe(true)
  })

  it('shows impact list when can_leave is true', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: true,
      blocking_reason: null,
      active_reservations: [],
      session_impacts: [
        { session_id: 's2', session_title: 'Khatm Coran', reserved_count: 3, completed_count: 3 },
      ],
      is_last_admin: false,
      is_last_member: false,
      promotable_members: [],
      community_becomes_inactive: false,
    })

    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={vi.fn()}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    await waitFor(() => {
      expect(screen.getByText('Khatm Coran')).toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: /quitter/i })).toBeEnabled()
  })

  it('calls leave and closes dialog on confirm', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: true,
      blocking_reason: null,
      active_reservations: [],
      session_impacts: [],
      is_last_admin: false,
      is_last_member: false,
      promotable_members: [],
      community_becomes_inactive: false,
    })
    vi.mocked(communitiesApi.leave).mockResolvedValueOnce({
      can_leave: true,
      blocking_reason: null,
      active_reservations: [],
      session_impacts: [],
      is_last_admin: false,
      is_last_member: false,
      promotable_members: [],
      community_becomes_inactive: false,
    })

    const onOpenChange = vi.fn()
    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={onOpenChange}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    const quitBtn = await screen.findByRole('button', { name: /quitter/i })
    await userEvent.click(quitBtn)

    await waitFor(() => {
      expect(communitiesApi.leave).toHaveBeenCalledWith('comm-1')
    })
  })

  it('cancel button closes the dialog', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: true,
      blocking_reason: null,
      active_reservations: [],
      session_impacts: [],
      is_last_admin: false,
      is_last_member: false,
      promotable_members: [],
      community_becomes_inactive: false,
    })

    const onOpenChange = vi.fn()
    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={onOpenChange}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    await userEvent.click(screen.getByRole('button', { name: /annuler/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('shows promotable members when user is last admin', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: false,
      blocking_reason: 'admin',
      active_reservations: [],
      session_impacts: [],
      is_last_admin: true,
      is_last_member: false,
      promotable_members: [
        { user_id: 'user-2', full_name: 'Fatou Diop', joined_at: '2026-01-15T00:00:00Z' },
        { user_id: 'user-3', full_name: 'Ousmane Sarr', joined_at: '2026-02-20T00:00:00Z' },
      ],
      community_becomes_inactive: false,
    })

    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={vi.fn()}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    await waitFor(() => {
      expect(screen.getByText(/seul administrateur/i)).toBeInTheDocument()
      expect(screen.getByText('Fatou Diop')).toBeInTheDocument()
      expect(screen.getByText('Ousmane Sarr')).toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: /quitter/i })).toBeDisabled()
  })

  it('shows last-member warning when user is the only active member', async () => {
    const { communitiesApi } = await import('@/api/communities')
    vi.mocked(communitiesApi.leaveImpact).mockResolvedValueOnce({
      can_leave: true,
      blocking_reason: null,
      active_reservations: [],
      session_impacts: [],
      is_last_admin: true,
      is_last_member: true,
      promotable_members: [],
      community_becomes_inactive: true,
    })

    render(
      <LeaveCommunityDialog
        open={true}
        onOpenChange={vi.fn()}
        communityId="comm-1"
        communityName="Test"
      />,
      { wrapper: wrapper() },
    )

    await waitFor(() => {
      expect(screen.getByText(/seul membre/i)).toBeInTheDocument()
      expect(screen.getByText(/inactive/i)).toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: /quitter/i })).toBeEnabled()
  })
})
