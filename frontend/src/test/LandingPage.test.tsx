import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() }, Toaster: () => null }))

vi.mock('@/api/auth', () => ({
  authApi: { me: vi.fn(), login: vi.fn(), register: vi.fn() },
}))

vi.mock('@/api/client', () => ({
  apiClient: {}, saveTokens: vi.fn(), clearTokens: vi.fn(),
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

function makeQC() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

function renderApp(initialPath: string) {
  return render(
    <QueryClientProvider client={makeQC()}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          {/* Use a stub for the protected dashboard so DashboardPage deps don't interfere */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<div>Dashboard stub</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('LandingPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche la landing page quand non authentifié sur /', async () => {
    const { useAuth } = await import('@/hooks/useAuth')
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: false, isLoading: false,
    } as never)

    renderApp('/')
    expect(screen.getByText(/Vos intentions collectives/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /commencer gratuitement/i })).toBeInTheDocument()
  })

  it('affiche un lien Se connecter vers /login', async () => {
    const { useAuth } = await import('@/hooks/useAuth')
    vi.mocked(useAuth).mockReturnValue({ isAuthenticated: false, isLoading: false } as never)

    renderApp('/')
    expect(screen.getByRole('link', { name: /se connecter/i })).toHaveAttribute('href', '/login')
  })

  it('bouton Commencer pointe vers /register', async () => {
    const { useAuth } = await import('@/hooks/useAuth')
    vi.mocked(useAuth).mockReturnValue({ isAuthenticated: false, isLoading: false } as never)

    renderApp('/')
    expect(screen.getByRole('link', { name: /commencer gratuitement/i })).toHaveAttribute('href', '/register')
  })

  it('affiche le dashboard stub (pas la landing) quand authentifié sur /', async () => {
    const { useAuth } = await import('@/hooks/useAuth')
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true, isLoading: false,
      user: { id: 'u1', email: 'a@b.com', full_name: 'Alice', created_at: '' },
      logout: vi.fn(),
    } as never)

    renderApp('/')
    expect(screen.queryByText(/Commencer gratuitement/i)).not.toBeInTheDocument()
    expect(screen.getByText('Dashboard stub')).toBeInTheDocument()
  })

  it('redirige /login vers / si déjà authentifié', async () => {
    const { useAuth } = await import('@/hooks/useAuth')
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true, isLoading: false,
      user: { id: 'u1', email: 'a@b.com', full_name: 'Alice', created_at: '' },
      logout: vi.fn(),
    } as never)

    renderApp('/login')
    // LoginPage redirects to / via useEffect — Dashboard stub appears
    expect(await screen.findByText('Dashboard stub')).toBeInTheDocument()
  })

  it('redirige /register vers / si déjà authentifié', async () => {
    const { useAuth } = await import('@/hooks/useAuth')
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true, isLoading: false,
      user: { id: 'u1', email: 'a@b.com', full_name: 'Alice', created_at: '' },
      logout: vi.fn(),
    } as never)

    renderApp('/register')
    // RegisterPage redirects to / via useEffect — Dashboard stub appears
    expect(await screen.findByText('Dashboard stub')).toBeInTheDocument()
  })
})
