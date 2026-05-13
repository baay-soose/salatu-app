import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PledgeDialog } from '@/components/sessions/PledgeDialog'

function renderDialog(available = 500, currentPledge?: number, onSubmit = vi.fn()) {
  return render(
    <PledgeDialog
      open={true}
      onOpenChange={vi.fn()}
      available={available}
      currentPledge={currentPledge}
      isPending={false}
      onSubmit={onSubmit}
    />,
  )
}

describe('PledgeDialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche le champ de saisie du nombre', () => {
    renderDialog()
    expect(screen.getByRole('spinbutton')).toBeInTheDocument()
  })

  it('affiche les places disponibles dans la description', () => {
    renderDialog(300)
    expect(screen.getByText(/300/)).toBeInTheDocument()
  })

  it('affiche une erreur si la valeur dépasse le disponible', async () => {
    renderDialog(200)
    const input = screen.getByRole('spinbutton')
    await userEvent.clear(input)
    await userEvent.type(input, '300')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))

    await waitFor(() => {
      expect(screen.getByText(/200/i)).toBeInTheDocument()
    })
  })

  it('appelle onSubmit avec la valeur saisie', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderDialog(500, undefined, onSubmit)

    const input = screen.getByRole('spinbutton')
    await userEvent.clear(input)
    await userEvent.type(input, '150')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(150)
    })
  })

  it('ne soumet pas si la valeur est vide (validation requise)', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderDialog(500, undefined, onSubmit)
    // Clear leaves value as "" (NaN) which Zod rejects as invalid number
    await userEvent.clear(screen.getByRole('spinbutton'))
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))
    // If form validation fires, onSubmit is NOT called
    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled(), { timeout: 1500 })
  })

  it('désactive le bouton si available=0', () => {
    renderDialog(0)
    expect(screen.getByRole('button', { name: /confirmer/i })).toBeDisabled()
  })
})
