import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { ParticipantsSheet } from '@/components/sessions/druss-wird/ParticipantsSheet'
import type { ContributionSummary } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const CONTRIBUTIONS: ContributionSummary[] = [
  { user_id: 'u1', full_name: 'Fatou Diallo', reserved_count: 100, completed_count: 80 },
  { user_id: 'u2', full_name: 'Moussa Sy', reserved_count: 50, completed_count: 50 },
  { user_id: 'u3', full_name: 'Aïda Ndiaye', reserved_count: 200, completed_count: 10 },
]

describe('ParticipantsSheet', () => {
  beforeEach(() => vi.clearAllMocks())

  it('est fermé quand open=false', () => {
    render(
      <ParticipantsSheet
        open={false}
        onOpenChange={vi.fn()}
        sessionName="Yaa Nabi"
        contributions={CONTRIBUTIONS}
        pledgeLabel="engagées"
        completeLabel="récitées"
      />,
    )
    expect(screen.queryByText('Fatou Diallo')).not.toBeInTheDocument()
  })

  it('affiche tous les participants quand open=true', () => {
    render(
      <ParticipantsSheet
        open={true}
        onOpenChange={vi.fn()}
        sessionName="Yaa Nabi"
        contributions={CONTRIBUTIONS}
        pledgeLabel="engagées"
        completeLabel="récitées"
      />,
    )
    expect(screen.getByText('Fatou Diallo')).toBeInTheDocument()
    expect(screen.getByText('Moussa Sy')).toBeInTheDocument()
    expect(screen.getByText('Aïda Ndiaye')).toBeInTheDocument()
  })

  it('affiche le nom de la session dans le titre', () => {
    render(
      <ParticipantsSheet
        open={true}
        onOpenChange={vi.fn()}
        sessionName="Yaa Nabi"
        contributions={CONTRIBUTIONS}
        pledgeLabel="engagées"
        completeLabel="récitées"
      />,
    )
    expect(screen.getByText('Participants · Yaa Nabi')).toBeInTheDocument()
  })

  it('trie par completed_count décroissant', () => {
    render(
      <ParticipantsSheet
        open={true}
        onOpenChange={vi.fn()}
        sessionName="Session"
        contributions={CONTRIBUTIONS}
        pledgeLabel="engagées"
        completeLabel="récitées"
      />,
    )
    const names = screen.getAllByText(/Fatou Diallo|Moussa Sy|Aïda Ndiaye/).map((el) => el.textContent)
    // Moussa 50 > Fatou 80 — wait, Fatou=80 > Moussa=50 > Aïda=10
    expect(names[0]).toBe('Fatou Diallo')
    expect(names[1]).toBe('Moussa Sy')
    expect(names[2]).toBe('Aïda Ndiaye')
  })

  it('affiche un message vide quand aucun participant', () => {
    render(
      <ParticipantsSheet
        open={true}
        onOpenChange={vi.fn()}
        sessionName="Session"
        contributions={[]}
        pledgeLabel="engagées"
        completeLabel="récitées"
      />,
    )
    expect(screen.getByText(/premier à vous engager/i)).toBeInTheDocument()
  })
})
