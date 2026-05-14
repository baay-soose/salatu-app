import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { CreateSessionDialog } from '@/components/sessions/CreateSessionDialog'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const mockMutateAsync = vi.fn()

vi.mock('@/hooks/useSessions', () => ({
  useCreateSession: vi.fn(() => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  })),
}))

function renderDialog(open = true, onOpenChange = vi.fn()) {
  return render(
    <MemoryRouter>
      <CreateSessionDialog open={open} onOpenChange={onOpenChange} communityId="comm-1" />
    </MemoryRouter>,
  )
}

describe('CreateSessionDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateAsync.mockResolvedValue({ id: 'sess-1', title: 'Test' })
  })

  it('affiche les 3 cards de type', () => {
    renderDialog()
    expect(screen.getByText('Coran')).toBeInTheDocument()
    expect(screen.getByText('Druss')).toBeInTheDocument()
    expect(screen.getByText('Wird')).toBeInTheDocument()
  })

  it('le champ titre est masqué avant la sélection du type', () => {
    renderDialog()
    expect(screen.queryByLabelText(/titre/i)).not.toBeInTheDocument()
  })

  it('sélectionner Coran révèle le champ khatm_repetitions', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Coran'))
    expect(await screen.findByLabelText(/combien de fois/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/khassida/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/dhikr/i)).not.toBeInTheDocument()
  })

  it('sélectionner Druss révèle le sélecteur de khassida et l\'objectif', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Druss'))
    expect(await screen.findByLabelText(/khassida/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/objectif total/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/combien de fois/i)).not.toBeInTheDocument()
  })

  it('sélectionner Wird révèle le sélecteur de dhikr et l\'objectif', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Wird'))
    expect(await screen.findByLabelText(/dhikr/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/objectif total/i)).toBeInTheDocument()
  })

  it('Druss : "Autre" révèle le champ texte libre', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Druss'))
    const select = await screen.findByLabelText(/sélectionner un khassida/i)
    await userEvent.selectOptions(select, '__other__')
    expect(await screen.findByLabelText(/nom du khassida/i)).toBeInTheDocument()
  })

  it('Wird : "Autre" révèle le champ texte libre', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Wird'))
    const select = await screen.findByLabelText(/sélectionner un dhikr/i)
    await userEvent.selectOptions(select, '__other__')
    expect(await screen.findByLabelText(/texte du dhikr/i)).toBeInTheDocument()
  })

  it('Druss : changer de preset masque le champ texte libre', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Druss'))
    const select = await screen.findByLabelText(/sélectionner un khassida/i)
    await userEvent.selectOptions(select, '__other__')
    expect(screen.getByLabelText(/nom du khassida/i)).toBeInTheDocument()
    await userEvent.selectOptions(select, 'Tuhfatu')
    expect(screen.queryByLabelText(/nom du khassida/i)).not.toBeInTheDocument()
  })

  it('Coran : valide khatm_repetitions >= 1', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Coran'))
    const titleInput = await screen.findByLabelText(/titre/i)
    await userEvent.type(titleInput, 'Mon khatm')
    const khatmInput = screen.getByLabelText(/combien de fois/i)
    // fireEvent.change est plus fiable que userEvent.clear sur les inputs number contrôlés
    fireEvent.change(khatmInput, { target: { value: '' } })
    await userEvent.click(screen.getByRole('button', { name: /créer/i }))
    await waitFor(() => {
      expect(screen.getByText(/nombre de khatm requis/i)).toBeInTheDocument()
    })
  })

  it('Druss : valide target_count >= 1', async () => {
    renderDialog()
    await userEvent.click(screen.getByText('Druss'))
    const titleInput = await screen.findByLabelText(/titre/i)
    await userEvent.type(titleInput, 'Mon druss')
    const select = screen.getByLabelText(/sélectionner un khassida/i)
    await userEvent.selectOptions(select, 'Tuhfatu')
    await userEvent.click(screen.getByRole('button', { name: /créer/i }))
    await waitFor(() => {
      expect(screen.getByText(/objectif requis/i)).toBeInTheDocument()
    })
  })

  it('Coran : soumet avec le bon payload', async () => {
    const onOpenChange = vi.fn()
    renderDialog(true, onOpenChange)
    await userEvent.click(screen.getByText('Coran'))
    const titleInput = await screen.findByLabelText(/titre/i)
    await userEvent.type(titleInput, 'Khatm du vendredi')
    const khatmInput = screen.getByLabelText(/combien de fois/i)
    fireEvent.change(khatmInput, { target: { value: '2' } })
    await userEvent.click(screen.getByRole('button', { name: /créer/i }))
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          session_type: 'quran',
          title: 'Khatm du vendredi',
          khatm_repetitions: 2,
        }),
      )
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('Druss : soumet avec preset standard', async () => {
    const onOpenChange = vi.fn()
    renderDialog(true, onOpenChange)
    await userEvent.click(screen.getByText('Druss'))
    const titleInput = await screen.findByLabelText(/titre/i)
    await userEvent.type(titleInput, 'Druss Tuhfatu')
    const select = screen.getByLabelText(/sélectionner un khassida/i)
    await userEvent.selectOptions(select, 'Tuhfatu')
    const targetInput = screen.getByLabelText(/objectif total/i)
    await userEvent.type(targetInput, '100')
    await userEvent.click(screen.getByRole('button', { name: /créer/i }))
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          session_type: 'druss',
          title: 'Druss Tuhfatu',
          content_name: 'Tuhfatu',
          target_count: 100,
        }),
      )
    })
  })

  it('Druss : soumet avec "Autre" et texte libre', async () => {
    const onOpenChange = vi.fn()
    renderDialog(true, onOpenChange)
    await userEvent.click(screen.getByText('Druss'))
    const titleInput = await screen.findByLabelText(/titre/i)
    await userEvent.type(titleInput, 'Mon khassida')
    const select = screen.getByLabelText(/sélectionner un khassida/i)
    await userEvent.selectOptions(select, '__other__')
    const customInput = await screen.findByLabelText(/nom du khassida/i)
    await userEvent.type(customInput, 'Khassida spécial')
    const targetInput = screen.getByLabelText(/objectif total/i)
    await userEvent.type(targetInput, '50')
    await userEvent.click(screen.getByRole('button', { name: /créer/i }))
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          session_type: 'druss',
          content_name: 'Khassida spécial',
          target_count: 50,
        }),
      )
    })
  })

  it('le bouton Créer est désactivé avant la sélection du type', () => {
    renderDialog()
    expect(screen.getByRole('button', { name: /créer/i })).toBeDisabled()
  })
})
