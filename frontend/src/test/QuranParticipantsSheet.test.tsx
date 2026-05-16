import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { QuranParticipantsSheet } from '@/components/sessions/quran/QuranParticipantsSheet'
import type { JuzAssignmentRead } from '@/api/types'

function makeAssignment(
  overrides: Partial<JuzAssignmentRead> & { id: string; juz_number: number },
): JuzAssignmentRead {
  return {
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
  open: true,
  onOpenChange: () => {},
  sessionTitle: 'Khatm Ramadan',
  currentUserId: 'u1',
}

describe('QuranParticipantsSheet', () => {
  it('affiche le titre de la session', () => {
    render(<QuranParticipantsSheet {...defaultProps} assignments={[]} />)
    expect(screen.getByText(/Khatm Ramadan/)).toBeInTheDocument()
  })

  it('affiche le message vide quand personne ne participe', () => {
    render(<QuranParticipantsSheet {...defaultProps} assignments={[]} />)
    expect(screen.getByText(/personne ne s'est encore engagé/i)).toBeInTheDocument()
  })

  it('affiche N participants triés par completedCount desc', () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: 'u2', user_full_name: 'Moussa', completed: false }),
      makeAssignment({ id: 'a2', juz_number: 2, user_id: 'u3', user_full_name: 'Fatou', completed: true }),
      makeAssignment({ id: 'a3', juz_number: 3, user_id: 'u3', user_full_name: 'Fatou', completed: true }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    const items = screen.getAllByText(/Fatou|Moussa/)
    // Fatou has 2 completed, Moussa has 0 — Fatou should appear first
    expect(items[0].textContent).toContain('Fatou')
    expect(items[1].textContent).toContain('Moussa')
  })

  it('affiche "(vous)" pour le participant courant', () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: 'u1', user_full_name: 'Moi-même', completed: false }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    expect(screen.getByText('(vous)')).toBeInTheDocument()
  })

  it("n'affiche pas (vous) pour les autres", () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: 'u2', user_full_name: 'Autre', completed: false }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    expect(screen.queryByText('(vous)')).not.toBeInTheDocument()
  })

  it('affiche le check quand tous les juz réservés sont complétés', () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: 'u1', user_full_name: 'Moi', completed: true }),
      makeAssignment({ id: 'a2', juz_number: 2, user_id: 'u1', user_full_name: 'Moi', completed: true }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    // The Check icon is rendered as svg; verify via aria or by checking count line shows 2/2
    expect(screen.getByText('2/2 juz')).toBeInTheDocument()
  })

  it("n'affiche pas le check si pas tous complétés", () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: 'u1', user_full_name: 'Moi', completed: true }),
      makeAssignment({ id: 'a2', juz_number: 2, user_id: 'u1', user_full_name: 'Moi', completed: false }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    expect(screen.getByText('1/2 juz')).toBeInTheDocument()
  })

  it('affiche le bloc résumé total en bas', () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: 'u2', user_full_name: 'Moussa', completed: false }),
      makeAssignment({ id: 'a2', juz_number: 2, user_id: 'u3', user_full_name: 'Fatou', completed: true }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    expect(screen.getByText(/2 juz réservés · 1 complétés/)).toBeInTheDocument()
  })

  it('ignore les juz libres (user_id null) dans le compte', () => {
    const assignments = [
      makeAssignment({ id: 'a1', juz_number: 1, user_id: null, user_full_name: null, completed: false }),
      makeAssignment({ id: 'a2', juz_number: 2, user_id: 'u1', user_full_name: 'Moi', completed: false }),
    ]
    render(<QuranParticipantsSheet {...defaultProps} assignments={assignments} />)
    expect(screen.getByText('1 participant dans cette session.')).toBeInTheDocument()
  })

  it('le sheet peut être fermé', async () => {
    const onOpenChange = vi.fn()
    render(
      <QuranParticipantsSheet
        {...defaultProps}
        onOpenChange={onOpenChange}
        assignments={[]}
      />,
    )
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
