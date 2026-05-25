import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NotificationsDropdown } from '@/components/notifications/NotificationsDropdown'
import type { Notification } from '@/api/types'

const mockMarkAsRead = vi.fn()
const mockMarkAllAsRead = vi.fn()
const mockNavigate = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate }
})

vi.mock('@/hooks/useNotifications', () => ({
  useNotifications: vi.fn(),
  useMarkAsRead: vi.fn(() => ({ mutateAsync: mockMarkAsRead, isPending: false })),
  useMarkAllAsRead: vi.fn(() => ({ mutate: mockMarkAllAsRead, isPending: false })),
}))

const MOCK_NOTIF: Notification = {
  id: 'notif-1',
  type: 'session_created',
  title: 'Nouvelle session : Ramadan',
  body: 'Admin a créé une nouvelle session.',
  link: '/sessions/sess-1',
  read_at: null,
  created_at: new Date().toISOString(),
}

function renderDropdown(isOpen = true) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <NotificationsDropdown isOpen={isOpen} onClose={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('NotificationsDropdown', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche "Aucune notification" si la liste est vide', async () => {
    const { useNotifications } = await import('@/hooks/useNotifications')
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [], total: 0, unread_count: 0 },
      isLoading: false,
    } as never)

    renderDropdown()
    expect(screen.getByText(/aucune notification/i)).toBeInTheDocument()
  })

  it('affiche les notifications si la liste est non vide', async () => {
    const { useNotifications } = await import('@/hooks/useNotifications')
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [MOCK_NOTIF], total: 1, unread_count: 1 },
      isLoading: false,
    } as never)

    renderDropdown()
    expect(screen.getByText('Nouvelle session : Ramadan')).toBeInTheDocument()
    expect(screen.getByText('Admin a créé une nouvelle session.')).toBeInTheDocument()
  })

  it('affiche "Tout marquer comme lu" si unread_count > 0', async () => {
    const { useNotifications } = await import('@/hooks/useNotifications')
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [MOCK_NOTIF], total: 1, unread_count: 1 },
      isLoading: false,
    } as never)

    renderDropdown()
    expect(screen.getByText(/tout marquer comme lu/i)).toBeInTheDocument()
  })

  it('clic sur "Tout marquer comme lu" appelle markAllAsRead', async () => {
    const { useNotifications } = await import('@/hooks/useNotifications')
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [MOCK_NOTIF], total: 1, unread_count: 1 },
      isLoading: false,
    } as never)

    renderDropdown()
    await userEvent.click(screen.getByText(/tout marquer comme lu/i))
    expect(mockMarkAllAsRead).toHaveBeenCalledOnce()
  })

  it('clic sur une notification non-lue appelle markAsRead + navigate', async () => {
    const { useNotifications } = await import('@/hooks/useNotifications')
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [MOCK_NOTIF], total: 1, unread_count: 1 },
      isLoading: false,
    } as never)
    mockMarkAsRead.mockResolvedValue({})

    renderDropdown()
    await userEvent.click(screen.getByText('Nouvelle session : Ramadan'))

    await waitFor(() => {
      expect(mockMarkAsRead).toHaveBeenCalledWith('notif-1')
      expect(mockNavigate).toHaveBeenCalledWith('/sessions/sess-1')
    })
  })

  it('clic sur une notification déjà lue ne re-appelle pas markAsRead', async () => {
    const { useNotifications } = await import('@/hooks/useNotifications')
    const readNotif: Notification = { ...MOCK_NOTIF, read_at: new Date().toISOString() }
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [readNotif], total: 1, unread_count: 0 },
      isLoading: false,
    } as never)
    mockMarkAsRead.mockResolvedValue({})

    renderDropdown()
    await userEvent.click(screen.getByText('Nouvelle session : Ramadan'))

    await waitFor(() => {
      expect(mockMarkAsRead).not.toHaveBeenCalled()
      expect(mockNavigate).toHaveBeenCalledWith('/sessions/sess-1')
    })
  })
})
