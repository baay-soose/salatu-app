import { render, screen, waitFor } from '@testing-library/react'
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

  it('le champ est vide à l\'ouverture (pas pré-rempli avec completed_count)', () => {
    renderDialog(400, 100)
    const input = screen.getByRole('spinbutton')
    expect((input as HTMLInputElement).value).toBe('')
  })

  it('affiche les raccourcis rapides +10/+50/+100/+500 pour un grand engagement', () => {
    renderDialog(400)
    expect(screen.getByRole('button', { name: '+10' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+50' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+100' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+500' })).toBeInTheDocument()
  })

  it('affiche les raccourcis +1/+5/+10/+25 pour un petit engagement (< 50)', () => {
    renderDialog(20)
    expect(screen.getByRole('button', { name: '+1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+5' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+10' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+25' })).toBeInTheDocument()
  })

  it('cliquer +50 met 50 dans le champ', async () => {
    renderDialog(400, 0)
    await userEvent.click(screen.getByRole('button', { name: '+50' }))
    const input = screen.getByRole('spinbutton')
    expect(Number((input as HTMLInputElement).value)).toBe(50)
  })

  it('cliquer +50 puis +100 met 150 dans le champ (cumul)', async () => {
    renderDialog(400, 0)
    await userEvent.click(screen.getByRole('button', { name: '+50' }))
    await userEvent.click(screen.getByRole('button', { name: '+100' }))
    const input = screen.getByRole('spinbutton')
    expect(Number((input as HTMLInputElement).value)).toBe(150)
  })

  it('le +500 est désactivé si l\'incrément dépasserait le remaining', () => {
    renderDialog(400, 350)  // remaining = 50
    // +500 would exceed remaining of 50
    expect(screen.getByRole('button', { name: '+500' })).toBeDisabled()
  })

  it('l\'incrément est plafonné au remaining quand on saisit trop', async () => {
    renderDialog(400, 350)  // remaining = 50
    const input = screen.getByRole('spinbutton')
    await userEvent.clear(input)
    await userEvent.type(input, '9999')
    expect(Number((input as HTMLInputElement).value)).toBe(50)  // clamped
  })

  it('le live preview "Nouveau total" apparaît quand increment > 0', async () => {
    renderDialog(6000, 2277)
    const input = screen.getByRole('spinbutton')
    await userEvent.type(input, '1915')
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent('4 192')  // 2277 + 1915 formatted
    })
  })

  it('le bouton Confirmer est désactivé quand increment = 0', () => {
    renderDialog()
    expect(screen.getByRole('button', { name: /confirmer/i })).toBeDisabled()
  })

  it('appelle onSubmit avec l\'incrément (pas le total)', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderDialog(400, 100, onSubmit)

    const input = screen.getByRole('spinbutton')
    await userEvent.type(input, '50')
    await userEvent.click(screen.getByRole('button', { name: /confirmer/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(50)  // increment, not total (150)
    })
  })

  it('affiche les infos engagement et déjà fait', () => {
    renderDialog(6000, 2277)
    expect(screen.getByRole('dialog')).toHaveTextContent('6 000')
    expect(screen.getByRole('dialog')).toHaveTextContent('2 277')
  })
})
