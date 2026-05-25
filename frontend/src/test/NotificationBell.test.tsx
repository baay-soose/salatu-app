import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NotificationBell } from '@/components/notifications/NotificationBell'

const mockMarkAllAsRead = vi.fn()
const mockMarkAsRead = vi.fn()

vi.mock('@/hooks/useNotifications', () => ({
  useUnreadCount: vi.fn(),
  useNotifications: vi.fn(() => ({ data: null, isLoading: false })),
  useMarkAsRead: vi.fn(() => ({ mutateAsync: mockMarkAsRead, isPending: false })),
  useMarkAllAsRead: vi.fn(() => ({ mutate: mockMarkAllAsRead, isPending: false })),
}))

function renderBell() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('NotificationBell', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche la cloche sans badge si unreadCount = 0', async () => {
    const { useUnreadCount } = await import('@/hooks/useNotifications')
    vi.mocked(useUnreadCount).mockReturnValue({
      data: { unread_count: 0 },
    } as never)

    renderBell()
    expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })

  it('affiche le badge "3" si unreadCount = 3', async () => {
    const { useUnreadCount } = await import('@/hooks/useNotifications')
    vi.mocked(useUnreadCount).mockReturnValue({
      data: { unread_count: 3 },
    } as never)

    renderBell()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('affiche le badge "99+" si unreadCount = 150', async () => {
    const { useUnreadCount } = await import('@/hooks/useNotifications')
    vi.mocked(useUnreadCount).mockReturnValue({
      data: { unread_count: 150 },
    } as never)

    renderBell()
    expect(screen.getByText('99+')).toBeInTheDocument()
  })

  it('clic sur la cloche ouvre le dropdown', async () => {
    const { useUnreadCount, useNotifications } = await import('@/hooks/useNotifications')
    vi.mocked(useUnreadCount).mockReturnValue({ data: { unread_count: 1 } } as never)
    vi.mocked(useNotifications).mockReturnValue({
      data: { notifications: [], total: 0, unread_count: 1 },
      isLoading: false,
    } as never)

    renderBell()
    await userEvent.click(screen.getByRole('button', { name: /notifications/i }))
    await waitFor(() => {
      expect(screen.getByText('Notifications')).toBeInTheDocument()
    })
  })
})
