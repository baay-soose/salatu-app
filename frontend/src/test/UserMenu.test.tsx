import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { UserMenu } from '@/components/user/UserMenu'

const mockLogout = vi.fn()
const mockToggle = vi.fn()

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() }, Toaster: () => null }))

vi.mock('@/hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'light', toggle: mockToggle }),
}))

vi.mock('@/api/auth', () => ({
  authApi: {
    me: vi.fn().mockResolvedValue({
      id: 'user-1',
      email: 'baay@test.com',
      full_name: 'Baay Soose',
      email_verified: true,
      created_at: new Date().toISOString(),
    }),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      email: 'baay@test.com',
      full_name: 'Baay Soose',
      email_verified: true,
      created_at: new Date().toISOString(),
    },
    logout: mockLogout,
    isAuthenticated: true,
  }),
}))

function renderMenu() {
  localStorage.setItem('access_token', 'tok')
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('UserMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('affiche le bouton trigger avec les initiales', () => {
    renderMenu()
    expect(screen.getByText('BS')).toBeInTheDocument()
  })

  it('affiche le nom tronqué dans le trigger', () => {
    renderMenu()
    expect(screen.getByText('Baay Soose')).toBeInTheDocument()
  })

  it('ouvre le dropdown au clic', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(screen.getByText('Mon compte')).toBeInTheDocument()
    })
  })

  it('affiche le nom et l\'email dans l\'en-tête du dropdown', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(screen.getByText('baay@test.com')).toBeInTheDocument()
    })
  })

  it('appelle logout au clic sur "Se déconnecter"', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button'))
    await waitFor(() => screen.getByText('Se déconnecter'))
    await userEvent.click(screen.getByText('Se déconnecter'))
    expect(mockLogout).toHaveBeenCalledOnce()
  })

  it('affiche le AccountSheet au clic sur "Mon compte"', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button'))
    await waitFor(() => screen.getByText('Mon compte'))
    await userEvent.click(screen.getByText('Mon compte'))
    await waitFor(() => {
      expect(screen.getByText('Gérez vos informations personnelles')).toBeInTheDocument()
    })
  })

  it('affiche le toggle "Mode sombre" dans le dropdown', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(screen.getByText('Mode sombre')).toBeInTheDocument()
    })
  })

  it('appelle toggle au clic sur le switch de thème', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button'))
    await waitFor(() => screen.getByRole('switch'))
    await userEvent.click(screen.getByRole('switch'))
    expect(mockToggle).toHaveBeenCalledOnce()
  })
})
