import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { MyContributionCard } from '@/components/sessions/MyContributionCard'
import type { ContributionSummary } from '@/api/types'

const CONTRIB: ContributionSummary = {
  user_id: 'u1',
  full_name: 'Fatou Diallo',
  reserved_count: 400,
  completed_count: 150,
}

function renderCard(
  myContribution: ContributionSummary | undefined,
  status: 'active' | 'complete' | 'archived' = 'active',
  onPledge = vi.fn(),
  onUpdateProgress = vi.fn(),
) {
  return render(
    <MyContributionCard
      myContribution={myContribution}
      sessionStatus={status}
      onPledge={onPledge}
      onUpdateProgress={onUpdateProgress}
    />,
  )
}

describe('MyContributionCard', () => {
  it('affiche CTA "M\'engager" quand aucun engagement (session active)', () => {
    renderCard(undefined)
    expect(screen.getByRole('button', { name: /m'engager/i })).toBeInTheDocument()
    expect(screen.getByText(/prenez votre part/i)).toBeInTheDocument()
  })

  it("n'affiche pas de bouton CTA quand session non active et pas d'engagement", () => {
    renderCard(undefined, 'complete')
    expect(screen.queryByRole('button', { name: /m'engager/i })).not.toBeInTheDocument()
  })

  it('affiche la progression et le bouton "Déclarer" si engagé partiellement', () => {
    renderCard(CONTRIB)
    expect(screen.getByText(/déclarer ma progression/i)).toBeInTheDocument()
    expect(screen.getByText(/150/)).toBeInTheDocument()
    expect(screen.getByText(/400/)).toBeInTheDocument()
  })

  it('affiche le message de complétion si 100%', () => {
    renderCard({ ...CONTRIB, completed_count: 400 })
    expect(screen.getByText(/engagement complet/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /déclarer/i })).not.toBeInTheDocument()
  })

  it('appelle onPledge au clic sur M\'engager', async () => {
    const onPledge = vi.fn()
    renderCard(undefined, 'active', onPledge)
    await userEvent.click(screen.getByRole('button', { name: /m'engager/i }))
    expect(onPledge).toHaveBeenCalledOnce()
  })

  it('appelle onUpdateProgress au clic sur Déclarer', async () => {
    const onUpdateProgress = vi.fn()
    renderCard(CONTRIB, 'active', vi.fn(), onUpdateProgress)
    await userEvent.click(screen.getByRole('button', { name: /déclarer ma progression/i }))
    expect(onUpdateProgress).toHaveBeenCalledOnce()
  })
})
