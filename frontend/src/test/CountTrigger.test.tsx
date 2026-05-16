import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { Users } from 'lucide-react'
import { CountTrigger } from '@/components/shared/CountTrigger'

describe('CountTrigger', () => {
  it('affiche le label et la description', () => {
    render(
      <CountTrigger
        icon={Users}
        label="Membres"
        count={3}
        description="3 personnes"
        onClick={vi.fn()}
      />,
    )
    expect(screen.getByText('Membres')).toBeInTheDocument()
    expect(screen.getByText('3 personnes')).toBeInTheDocument()
  })

  it('déclenche onClick au clic', async () => {
    const onClick = vi.fn()
    render(
      <CountTrigger
        icon={Users}
        label="Participants"
        count={5}
        description="5 participants"
        onClick={onClick}
      />,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('accepte une className optionnelle', () => {
    const { container } = render(
      <CountTrigger
        icon={Users}
        label="Test"
        count={0}
        description="0 personne"
        onClick={vi.fn()}
        className="mt-4"
      />,
    )
    expect(container.querySelector('button')).toHaveClass('mt-4')
  })
})
