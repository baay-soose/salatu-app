import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ForgotPasswordPage from '@/pages/ForgotPasswordPage'

vi.mock('@/api/auth', () => ({
  authApi: {
    forgotPassword: vi.fn().mockResolvedValue({ message: 'ok' }),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/forgot-password']}>
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/login" element={<div>Login</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('affiche le formulaire par défaut', () => {
    renderPage()
    expect(screen.getByText(/mot de passe oublié/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /envoyer le lien/i })).toBeInTheDocument()
  })

  it('valide le format email si champ vide', async () => {
    renderPage()
    // Submit without typing — blank email fails Zod .email() validation
    await userEvent.click(screen.getByRole('button', { name: /envoyer le lien/i }))
    await waitFor(() => {
      expect(screen.getByText(/adresse email invalide/i)).toBeInTheDocument()
    })
  })

  it('appelle forgotPassword avec l\'email soumis', async () => {
    const { authApi } = await import('@/api/auth')
    renderPage()
    await userEvent.type(screen.getByLabelText(/email/i), 'user@test.com')
    await userEvent.click(screen.getByRole('button', { name: /envoyer le lien/i }))
    await waitFor(() => {
      expect(authApi.forgotPassword).toHaveBeenCalledWith('user@test.com')
    })
  })

  it('affiche l\'état de confirmation après soumission', async () => {
    renderPage()
    await userEvent.type(screen.getByLabelText(/email/i), 'user@test.com')
    await userEvent.click(screen.getByRole('button', { name: /envoyer le lien/i }))
    await waitFor(() => {
      expect(screen.getByText(/vérifiez vos emails/i)).toBeInTheDocument()
    })
  })

  it('affiche un lien retour vers /login', () => {
    renderPage()
    expect(screen.getByRole('link', { name: /retour à la connexion/i })).toBeInTheDocument()
  })
})
