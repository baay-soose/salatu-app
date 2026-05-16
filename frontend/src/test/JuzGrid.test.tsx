import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { JuzGrid } from '@/components/sessions/quran/JuzGrid'
import type { JuzAssignmentRead } from '@/api/types'

function makeAssignments(count = 30, overrides: Partial<JuzAssignmentRead> = {}): JuzAssignmentRead[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `juz-${i + 1}`,
    juz_number: i + 1,
    repetition_index: 1,
    user_id: null,
    user_full_name: null,
    completed: false,
    reserved_at: null,
    completed_at: null,
    ...overrides,
  }))
}

const defaultProps = {
  currentUserId: 'u1',
  selectedIds: new Set<string>(),
  isActive: true,
  onFreeClick: vi.fn(),
  onComplete: vi.fn(),
  onUncomplete: vi.fn(),
  onRelease: vi.fn(),
}

describe('JuzGrid', () => {
  it('affiche les 30 cellules', () => {
    const assignments = makeAssignments(30)
    render(<JuzGrid {...defaultProps} assignments={assignments} />)
    expect(screen.getAllByRole('button')).toHaveLength(30)
  })

  it('trie les cellules par juz_number', () => {
    const assignments = makeAssignments(5).reverse()
    render(<JuzGrid {...defaultProps} assignments={assignments} />)
    const buttons = screen.getAllByRole('button')
    const numbers = buttons.map((b) => b.textContent?.trim())
    expect(numbers).toEqual(['1', '2', '3', '4', '5'])
  })

  it('marque la cellule sélectionnée', () => {
    const assignments = makeAssignments(5)
    const selectedIds = new Set(['juz-2'])
    render(<JuzGrid {...defaultProps} assignments={assignments} selectedIds={selectedIds} />)
    const juz2 = screen.getByLabelText('Juz 2')
    expect(juz2).toHaveClass('ring-1')
  })

  it('appelle onFreeClick avec le bon id au clic sur une cellule libre', async () => {
    const onFreeClick = vi.fn()
    const assignments = makeAssignments(3)
    render(<JuzGrid {...defaultProps} assignments={assignments} onFreeClick={onFreeClick} />)
    await userEvent.click(screen.getByLabelText('Juz 2'))
    expect(onFreeClick).toHaveBeenCalledWith('juz-2')
  })

  it('appelle onComplete avec le bon id via le menu sur une cellule mine', async () => {
    const onComplete = vi.fn()
    const assignments = makeAssignments(3)
    assignments[1] = { ...assignments[1], user_id: 'u1', completed: false }
    render(<JuzGrid {...defaultProps} assignments={assignments} onComplete={onComplete} />)
    await userEvent.click(screen.getByLabelText('Juz 2, pris, options'))
    await userEvent.click(await screen.findByText('Marquer complété'))
    expect(onComplete).toHaveBeenCalledWith('juz-2')
  })

  it('affiche une grille vide sans erreur', () => {
    render(<JuzGrid {...defaultProps} assignments={[]} />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})
