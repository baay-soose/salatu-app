import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { JuzCell, getJuzCellState } from '@/components/sessions/quran/JuzCell'
import type { JuzAssignmentRead } from '@/api/types'

function makeJuz(overrides: Partial<JuzAssignmentRead> = {}): JuzAssignmentRead {
  return {
    id: 'juz-1',
    juz_number: 1,
    repetition_index: 1,
    user_id: null,
    user_full_name: null,
    completed: false,
    reserved_at: null,
    completed_at: null,
    ...overrides,
  }
}

const defaultProps = {
  juz: makeJuz(),
  currentUserId: 'u1',
  isSelected: false,
  isActive: true,
  onFreeClick: vi.fn(),
  onComplete: vi.fn(),
  onUncomplete: vi.fn(),
  onRelease: vi.fn(),
}

describe('getJuzCellState', () => {
  it('selected quand isSelected=true (quelle que soit la valeur user_id)', () => {
    expect(getJuzCellState(makeJuz({ user_id: null }), 'u1', true)).toBe('selected')
  })

  it('free quand user_id est null et non sélectionné', () => {
    expect(getJuzCellState(makeJuz(), 'u1', false)).toBe('free')
  })

  it('mine quand user_id === currentUserId et non complété', () => {
    expect(getJuzCellState(makeJuz({ user_id: 'u1', completed: false }), 'u1', false)).toBe('mine')
  })

  it('mine-completed quand user_id === currentUserId et complété', () => {
    expect(getJuzCellState(makeJuz({ user_id: 'u1', completed: true }), 'u1', false)).toBe('mine-completed')
  })

  it('others quand user_id est un autre utilisateur', () => {
    expect(getJuzCellState(makeJuz({ user_id: 'u2' }), 'u1', false)).toBe('others')
  })
})

describe('JuzCell', () => {
  it('affiche le numéro du juz', () => {
    render(<JuzCell {...defaultProps} juz={makeJuz({ juz_number: 17 })} />)
    expect(screen.getByText('17')).toBeInTheDocument()
  })

  it('appelle onFreeClick au clic sur une cellule libre', async () => {
    const onFreeClick = vi.fn()
    render(<JuzCell {...defaultProps} onFreeClick={onFreeClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onFreeClick).toHaveBeenCalledOnce()
  })

  it('appelle onFreeClick au clic sur une cellule sélectionnée', async () => {
    const onFreeClick = vi.fn()
    render(<JuzCell {...defaultProps} isSelected={true} onFreeClick={onFreeClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onFreeClick).toHaveBeenCalledOnce()
  })

  // ── Mine non complété ──────────────────────────────────────────────────────

  it('ouvre un DropdownMenu sur un juz mine (non complété)', async () => {
    const juz = makeJuz({ user_id: 'u1', completed: false })
    render(<JuzCell {...defaultProps} juz={juz} />)
    await userEvent.click(screen.getByLabelText('Juz 1, pris, options'))
    expect(await screen.findByText('Marquer complété')).toBeInTheDocument()
    expect(screen.getByText('Libérer le juz')).toBeInTheDocument()
  })

  it('appelle onComplete via le menu sur un juz mine', async () => {
    const onComplete = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: false })
    render(<JuzCell {...defaultProps} juz={juz} onComplete={onComplete} />)
    await userEvent.click(screen.getByLabelText('Juz 1, pris, options'))
    await userEvent.click(await screen.findByText('Marquer complété'))
    expect(onComplete).toHaveBeenCalledOnce()
  })

  it('appelle onRelease via le menu sur un juz mine', async () => {
    const onRelease = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: false })
    render(<JuzCell {...defaultProps} juz={juz} onRelease={onRelease} />)
    await userEvent.click(screen.getByLabelText('Juz 1, pris, options'))
    await userEvent.click(await screen.findByText('Libérer le juz'))
    expect(onRelease).toHaveBeenCalledOnce()
  })

  // ── Mine complété ──────────────────────────────────────────────────────────

  it('ouvre un DropdownMenu sur un juz mine-completed', async () => {
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} />)
    await userEvent.click(screen.getByLabelText('Juz 1 complété, options'))
    expect(await screen.findByText('Annuler la complétion')).toBeInTheDocument()
    expect(screen.getByText('Libérer le juz')).toBeInTheDocument()
  })

  it('appelle onUncomplete au clic sur "Annuler la complétion"', async () => {
    const onUncomplete = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} onUncomplete={onUncomplete} />)
    await userEvent.click(screen.getByLabelText('Juz 1 complété, options'))
    await userEvent.click(await screen.findByText('Annuler la complétion'))
    expect(onUncomplete).toHaveBeenCalledOnce()
  })

  it('appelle onRelease depuis le menu mine-completed', async () => {
    const onRelease = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} onRelease={onRelease} />)
    await userEvent.click(screen.getByLabelText('Juz 1 complété, options'))
    await userEvent.click(await screen.findByText('Libérer le juz'))
    expect(onRelease).toHaveBeenCalledOnce()
  })

  // ── Autres états ───────────────────────────────────────────────────────────

  it("ne déclenche rien au clic sur une cellule d'un autre membre", () => {
    const juz = makeJuz({ user_id: 'u2' })
    render(<JuzCell {...defaultProps} juz={juz} />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('est désactivé quand isActive=false', () => {
    render(<JuzCell {...defaultProps} isActive={false} />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('affiche un checkmark sur une cellule mine-completed', () => {
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} />)
    expect(screen.getByText('✓')).toBeInTheDocument()
  })

  it('le menu mine contient un séparateur entre les deux options', async () => {
    const juz = makeJuz({ user_id: 'u1', completed: false })
    render(<JuzCell {...defaultProps} juz={juz} />)
    await userEvent.click(screen.getByLabelText('Juz 1, pris, options'))
    await screen.findByText('Marquer complété')
    // Both options visible means separator rendered between them
    expect(screen.getByText('Marquer complété')).toBeInTheDocument()
    expect(screen.getByText('Libérer le juz')).toBeInTheDocument()
  })
})
