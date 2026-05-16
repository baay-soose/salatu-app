import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { MembersTrigger } from '@/components/communities/MembersTrigger'

describe('MembersTrigger', () => {
  it('affiche "2 personnes" pour 2 membres', () => {
    render(<MembersTrigger memberCount={2} onClick={vi.fn()} />)
    expect(screen.getByText('2 personnes')).toBeInTheDocument()
    expect(screen.getByText('Membres')).toBeInTheDocument()
  })

  it('affiche "1 personne" pour 1 membre', () => {
    render(<MembersTrigger memberCount={1} onClick={vi.fn()} />)
    expect(screen.getByText('1 personne')).toBeInTheDocument()
  })

  it('affiche "0 personne" pour 0 membres', () => {
    render(<MembersTrigger memberCount={0} onClick={vi.fn()} />)
    expect(screen.getByText('0 personne')).toBeInTheDocument()
  })

  it('déclenche le callback onClick au clic', async () => {
    const onClick = vi.fn()
    render(<MembersTrigger memberCount={3} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
