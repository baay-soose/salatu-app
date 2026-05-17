import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ResetPasswordPage from '@/pages/ResetPasswordPage'

const mockSaveTokens = vi.hoisted(() => vi.fn())

vi.mock('@/api/auth', () => ({
  authApi: {
    verifyResetToken: vi.fn().mockResolvedValue({ valid: true }),
    resetPassword: vi.fn().mockResolvedValue({ access_token: 'new-at', refresh_token: 'new-rt' }),
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {},
  saveTokens: mockSaveTokens,
  clearTokens: vi.fn(),
}))

function renderPage(token = 'valid-token') {
  return render(
    <MemoryRouter initialEntries={[`/reset-password?token=${token}`]}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/" element={<div>Dashboard</div>} />
        <Route path="/forgot-password" element={<div>ForgotPassword</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('affiche un indicateur de chargement au départ', () => {
    renderPage()
    expect(screen.getByText(/vérification du lien/i)).toBeInTheDocument()
  })

  it('affiche le formulaire après validation du token', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /enregistrer le mot de passe/i })).toBeInTheDocument()
    })
  })

  it('affiche l\'état invalide si verifyResetToken échoue', async () => {
    const { authApi } = await import('@/api/auth')
    vi.mocked(authApi.verifyResetToken).mockRejectedValueOnce(new Error('Invalid'))
    renderPage('bad-token')
    await waitFor(() => {
      expect(screen.getByText(/lien invalide ou expiré/i)).toBeInTheDocument()
    })
  })

  it('affiche l\'état invalide si pas de token dans l\'URL', async () => {
    render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByText(/lien invalide ou expiré/i)).toBeInTheDocument()
    })
  })

  it('valide la politique de mot de passe', async () => {
    renderPage()
    await waitFor(() => screen.getByLabelText(/nouveau mot de passe/i))
    await userEvent.type(screen.getByLabelText(/nouveau mot de passe/i), 'sansChiffre')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    await waitFor(() => {
      expect(screen.getByText(/au moins un chiffre/i)).toBeInTheDocument()
    })
  })

  it('valide la correspondance des mots de passe', async () => {
    renderPage()
    await waitFor(() => screen.getByLabelText(/nouveau mot de passe/i))
    await userEvent.type(screen.getByLabelText(/nouveau mot de passe/i), 'Motdepasse1')
    await userEvent.type(screen.getByLabelText(/confirmer le mot de passe/i), 'Different1')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    await waitFor(() => {
      expect(screen.getByText(/ne correspondent pas/i)).toBeInTheDocument()
    })
  })

  it('appelle resetPassword et saveTokens en cas de succès', async () => {
    renderPage()
    await waitFor(() => screen.getByLabelText(/nouveau mot de passe/i))
    await userEvent.type(screen.getByLabelText(/nouveau mot de passe/i), 'NouveauMDP456')
    await userEvent.type(screen.getByLabelText(/confirmer le mot de passe/i), 'NouveauMDP456')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    await waitFor(() => {
      expect(mockSaveTokens).toHaveBeenCalledWith({ access_token: 'new-at', refresh_token: 'new-rt' })
    })
  })

  it('affiche l\'état de succès après réinitialisation', async () => {
    renderPage()
    await waitFor(() => screen.getByLabelText(/nouveau mot de passe/i))
    await userEvent.type(screen.getByLabelText(/nouveau mot de passe/i), 'NouveauMDP456')
    await userEvent.type(screen.getByLabelText(/confirmer le mot de passe/i), 'NouveauMDP456')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    await waitFor(() => {
      expect(screen.getByText(/mot de passe modifié/i)).toBeInTheDocument()
    })
  })
})
