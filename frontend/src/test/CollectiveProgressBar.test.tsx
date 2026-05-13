import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { CollectiveProgressBar } from '@/components/sessions/CollectiveProgressBar'

function renderBar(totalReserved: number, totalCompleted: number, targetCount = 100) {
  const completionPercentage =
    targetCount > 0 ? Math.round((totalCompleted / targetCount) * 100) : 0
  return render(
    <CollectiveProgressBar
      targetCount={targetCount}
      totalReserved={totalReserved}
      totalCompleted={totalCompleted}
      completionPercentage={completionPercentage}
    />,
  )
}

describe('CollectiveProgressBar', () => {
  it('affiche 0% complétées quand tout est à zéro', () => {
    renderBar(0, 0, 100)
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByText(/complétées/)).toBeInTheDocument()
  })

  it('affiche 50% complétées correctement', () => {
    renderBar(70, 50, 100)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
    // Verify that '70 promises' text is present somewhere in the component
    expect(
      screen.queryAllByText((_, el) =>
        Boolean(el?.textContent?.includes('70') && el?.textContent?.includes('promises')),
      ).length,
    ).toBeGreaterThan(0)
  })

  it('affiche 100% et le texte correct', () => {
    renderBar(100, 100, 100)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByText(/100%/)).toBeInTheDocument()
    expect(screen.getByText(/complétées/)).toBeInTheDocument()
  })

  it('ne dépasse pas 100% même avec des valeurs excessives', () => {
    renderBar(120, 110, 100)
    const bar = screen.getByRole('progressbar')
    const valuenow = Number(bar.getAttribute('aria-valuenow'))
    expect(valuenow).toBeLessThanOrEqual(100)
  })
})
