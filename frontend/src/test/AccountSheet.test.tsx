import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { toast } from 'sonner'
import { AccountSheet } from '@/components/user/AccountSheet'

const mockMutateProfile = vi.hoisted(() => vi.fn())
const mockMutatePassword = vi.hoisted(() => vi.fn())
const mockLogout = vi.fn()

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() }, Toaster: () => null }))

vi.mock('@/api/auth', () => ({
  authApi: {
    me: vi.fn(),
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
  }),
}))

vi.mock('@/hooks/useUser', () => ({
  useUpdateProfile: () => ({
    mutateAsync: mockMutateProfile,
    isPending: false,
  }),
  useChangePassword: () => ({
    mutateAsync: mockMutatePassword,
    isPending: false,
  }),
}))

function renderSheet(open = true) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AccountSheet open={open} onOpenChange={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AccountSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateProfile.mockResolvedValue({})
    mockMutatePassword.mockResolvedValue({ message: 'ok' })
  })

  it('affiche le Sheet si open=true', () => {
    renderSheet(true)
    expect(screen.getByText('Mon compte')).toBeInTheDocument()
  })

  it('n\'affiche pas le Sheet si open=false', () => {
    renderSheet(false)
    expect(screen.queryByText('Gérez vos informations personnelles')).not.toBeInTheDocument()
  })

  it('affiche l\'email désactivé', () => {
    renderSheet()
    const emailInput = screen.getByDisplayValue('baay@test.com')
    expect(emailInput).toBeDisabled()
  })

  it('affiche le message "email ne peut pas être modifié"', () => {
    renderSheet()
    expect(screen.getByText(/email ne peut pas être modifié/i)).toBeInTheDocument()
  })

  it('soumet le formulaire profil et appelle updateProfile', async () => {
    renderSheet()
    const input = screen.getByLabelText(/nom complet/i)
    await userEvent.clear(input)
    await userEvent.type(input, 'Nouveau Nom')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer les modifications/i }))
    await waitFor(() => {
      expect(mockMutateProfile).toHaveBeenCalledWith({ full_name: 'Nouveau Nom' })
    })
  })

  it('affiche un toast de succès après mise à jour du profil', async () => {
    renderSheet()
    const input = screen.getByLabelText(/nom complet/i)
    await userEvent.clear(input)
    await userEvent.type(input, 'Autre Nom')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer les modifications/i }))
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Profil mis à jour')
    })
  })

  it('affiche le formulaire mot de passe après clic "Changer mon mot de passe"', async () => {
    renderSheet()
    await userEvent.click(screen.getByRole('button', { name: /changer mon mot de passe/i }))
    await waitFor(() => {
      expect(screen.getByLabelText(/mot de passe actuel/i)).toBeInTheDocument()
    })
  })

  it('valide la confirmation du mot de passe', async () => {
    renderSheet()
    await userEvent.click(screen.getByRole('button', { name: /changer mon mot de passe/i }))
    await waitFor(() => screen.getByLabelText(/mot de passe actuel/i))

    await userEvent.type(screen.getByLabelText(/mot de passe actuel/i), 'ancien123')
    await userEvent.type(screen.getByLabelText(/^nouveau mot de passe$/i), 'nouveau456')
    await userEvent.type(screen.getByLabelText(/confirmer le nouveau/i), 'different789')
    await userEvent.click(screen.getByRole('button', { name: /modifier mon mot de passe/i }))

    await waitFor(() => {
      expect(screen.getByText(/ne correspondent pas/i)).toBeInTheDocument()
    })
  })

  it('appelle changePassword avec les bonnes données', async () => {
    renderSheet()
    await userEvent.click(screen.getByRole('button', { name: /changer mon mot de passe/i }))
    await waitFor(() => screen.getByLabelText(/mot de passe actuel/i))

    await userEvent.type(screen.getByLabelText(/mot de passe actuel/i), 'ancien123')
    await userEvent.type(screen.getByLabelText(/^nouveau mot de passe$/i), 'nouveau456')
    await userEvent.type(screen.getByLabelText(/confirmer le nouveau/i), 'nouveau456')
    await userEvent.click(screen.getByRole('button', { name: /modifier mon mot de passe/i }))

    await waitFor(() => {
      expect(mockMutatePassword).toHaveBeenCalledWith({
        current_password: 'ancien123',
        new_password: 'nouveau456',
      })
    })
  })

  it('valide le mot de passe trop court', async () => {
    renderSheet()
    await userEvent.click(screen.getByRole('button', { name: /changer mon mot de passe/i }))
    await waitFor(() => screen.getByLabelText(/mot de passe actuel/i))

    await userEvent.type(screen.getByLabelText(/mot de passe actuel/i), 'ancien123')
    await userEvent.type(screen.getByLabelText(/^nouveau mot de passe$/i), 'ab1')
    await userEvent.type(screen.getByLabelText(/confirmer le nouveau/i), 'ab1')
    await userEvent.click(screen.getByRole('button', { name: /modifier mon mot de passe/i }))

    await waitFor(() => {
      expect(screen.getByText(/au moins 8 caractères/i)).toBeInTheDocument()
    })
  })
})
