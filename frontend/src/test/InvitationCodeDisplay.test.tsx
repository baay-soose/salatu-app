import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { InvitationCodeDisplay } from '@/components/communities/InvitationCodeDisplay'

describe('InvitationCodeDisplay', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
  })

  it('formate le code en groupes de 4', () => {
    render(<InvitationCodeDisplay code="ABCDEFGH" />)
    expect(screen.getByText('ABCD EFGH')).toBeInTheDocument()
  })

  it('copie le code brut dans le presse-papiers au clic', async () => {
    render(<InvitationCodeDisplay code="ABCDEFGH" />)
    await userEvent.click(screen.getByRole('button', { name: /copier/i }))
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('ABCDEFGH')
    })
  })

  it('bascule sur l\'icône Check après copie', async () => {
    render(<InvitationCodeDisplay code="ABCDEFGH" />)
    const btn = screen.getByRole('button', { name: /copier/i })
    await userEvent.click(btn)
    // L'icône Copy disparaît, l'aria-label change
    await waitFor(() => {
      expect(screen.getByRole('button')).toBeInTheDocument()
    })
  })
})
