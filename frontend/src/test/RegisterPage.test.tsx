import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import RegisterPage from '@/pages/RegisterPage'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}))

vi.mock('@/api/auth', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn().mockRejectedValue(new Error('Not authenticated')),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderRegister() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('RegisterPage — validation formulaire', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('affiche une erreur si le mot de passe est trop court', async () => {
    renderRegister()
    await userEvent.type(screen.getByLabelText(/nom complet/i), 'Fatou Diallo')
    await userEvent.type(screen.getByLabelText(/email/i), 'fatou@test.com')
    await userEvent.type(screen.getByLabelText(/^mot de passe/i), 'court')
    await userEvent.type(screen.getByLabelText(/confirmer/i), 'court')
    await userEvent.click(screen.getByRole('button', { name: /s'inscrire/i }))

    await waitFor(() => {
      expect(screen.getByText(/au moins 8 caractères/i)).toBeInTheDocument()
    })
  })

  it("affiche une erreur si les mots de passe ne correspondent pas", async () => {
    renderRegister()
    await userEvent.type(screen.getByLabelText(/nom complet/i), 'Fatou Diallo')
    await userEvent.type(screen.getByLabelText(/email/i), 'fatou@test.com')
    await userEvent.type(screen.getByLabelText(/^mot de passe/i), 'motdepasse1')
    await userEvent.type(screen.getByLabelText(/confirmer/i), 'motdepasse2')
    await userEvent.click(screen.getByRole('button', { name: /s'inscrire/i }))

    await waitFor(() => {
      expect(screen.getByText(/ne correspondent pas/i)).toBeInTheDocument()
    })
  })
})
