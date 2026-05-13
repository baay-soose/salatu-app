import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ProgressDialog } from '@/components/sessions/ProgressDialog'

function renderDialog(pledged = 400, currentCompleted = 100, onSubmit = vi.fn()) {
  return render(
    <ProgressDialog
      open={true}
      onOpenChange={vi.fn()}
      pledged={pledged}
      currentCompleted={currentCompleted}
      isPending={false}
      onSubmit={onSubmit}
    />,
  )
}

describe('ProgressDialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('affiche les boutons de raccourcis (25%, 50%, 75%, 100%)', () => {
    renderDialog()
    expect(screen.getByRole('button', { name: '25%' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '50%' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '75%' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument()
  })

  it('le bouton 100% remplit le champ avec la valeur pledged', async () => {
    renderDialog(400)
    await userEvent.click(screen.getByRole('button', { name: '100%' }))
    const input = screen.getByRole('spinbutton')
    expect(Number((input as HTMLInputElement).value)).toBe(400)
  })

  it('le bouton 50% remplit le champ avec la moitié du pledged', async () => {
    renderDialog(400)
    await userEvent.click(screen.getByRole('button', { name: '50%' }))
    const input = screen.getByRole('spinbutton')
    expect(Number((input as HTMLInputElement).value)).toBe(200)
  })

  it('affiche une erreur si completed > pledged', async () => {
    renderDialog(400)
    const input = screen.getByRole('spinbutton')
    await userEvent.clear(input)
    await userEvent.type(input, '500')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))

    await waitFor(() => {
      expect(screen.getByText(/400/i)).toBeInTheDocument()
    })
  })

  it('ne soumet pas si le champ est vide (validation requise)', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderDialog(400, 100, onSubmit)
    await userEvent.clear(screen.getByRole('spinbutton'))
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))
    // Cleared input gives NaN → Zod rejects → onSubmit not called
    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled(), { timeout: 1500 })
  })

  it('appelle onSubmit avec la valeur correcte', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderDialog(400, 100, onSubmit)

    const input = screen.getByRole('spinbutton')
    await userEvent.clear(input)
    await userEvent.type(input, '200')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(200)
    })
  })
})
