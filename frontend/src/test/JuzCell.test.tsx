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
  onMineClick: vi.fn(),
  onUncomplete: vi.fn(),
  onRelease: vi.fn(),
}

describe('getJuzCellState', () => {
  it('selected quand isSelected=true (quelle que soit la valeur user_id)', () => {
    const juz = makeJuz({ user_id: null })
    expect(getJuzCellState(juz, 'u1', true)).toBe('selected')
  })

  it('free quand user_id est null et non sélectionné', () => {
    expect(getJuzCellState(makeJuz(), 'u1', false)).toBe('free')
  })

  it('mine quand user_id === currentUserId et non complété', () => {
    const juz = makeJuz({ user_id: 'u1', completed: false })
    expect(getJuzCellState(juz, 'u1', false)).toBe('mine')
  })

  it('mine-completed quand user_id === currentUserId et complété', () => {
    const juz = makeJuz({ user_id: 'u1', completed: true })
    expect(getJuzCellState(juz, 'u1', false)).toBe('mine-completed')
  })

  it('others quand user_id est un autre utilisateur', () => {
    const juz = makeJuz({ user_id: 'u2' })
    expect(getJuzCellState(juz, 'u1', false)).toBe('others')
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

  it('appelle onMineClick au clic sur une cellule mine (non complétée)', async () => {
    const onMineClick = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: false })
    render(<JuzCell {...defaultProps} juz={juz} onMineClick={onMineClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onMineClick).toHaveBeenCalledOnce()
  })

  it('affiche un DropdownMenu sur une cellule mine-completed', async () => {
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} />)
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByText('Annuler la complétion')).toBeInTheDocument()
    expect(screen.getByText('Libérer le juz')).toBeInTheDocument()
  })

  it('appelle onUncomplete au clic sur "Annuler la complétion"', async () => {
    const onUncomplete = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} onUncomplete={onUncomplete} />)
    await userEvent.click(screen.getByRole('button'))
    await userEvent.click(await screen.findByText('Annuler la complétion'))
    expect(onUncomplete).toHaveBeenCalledOnce()
  })

  it('appelle onRelease au clic sur "Libérer le juz"', async () => {
    const onRelease = vi.fn()
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} onRelease={onRelease} />)
    await userEvent.click(screen.getByRole('button'))
    await userEvent.click(await screen.findByText('Libérer le juz'))
    expect(onRelease).toHaveBeenCalledOnce()
  })

  it("ne déclenche rien au clic sur une cellule d'un autre membre", async () => {
    const juz = makeJuz({ user_id: 'u2' })
    render(<JuzCell {...defaultProps} juz={juz} />)
    const btn = screen.getByRole('button')
    expect(btn).toBeDisabled()
  })

  it('est désactivé quand isActive=false (sauf others)', async () => {
    const onFreeClick = vi.fn()
    render(<JuzCell {...defaultProps} isActive={false} onFreeClick={onFreeClick} />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('affiche un checkmark sur une cellule mine-completed', () => {
    const juz = makeJuz({ user_id: 'u1', completed: true })
    render(<JuzCell {...defaultProps} juz={juz} />)
    expect(screen.getByText('✓')).toBeInTheDocument()
  })
})
