import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { SessionCard } from '@/components/sessions/SessionCard'
import type { PrayerSession } from '@/api/types'

const BASE: PrayerSession = {
  id: 'sess-1',
  community_id: 'comm-1',
  title: 'Ramadan 2026',
  prayer_type: 'Salatu alan-nabi',
  target_count: 10000,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
}

function renderCard(session: PrayerSession) {
  return render(
    <MemoryRouter>
      <SessionCard session={session} />
    </MemoryRouter>,
  )
}

describe('SessionCard', () => {
  it('affiche le titre et le type de prière', () => {
    renderCard(BASE)
    expect(screen.getByText('Ramadan 2026')).toBeInTheDocument()
    expect(screen.getByText('Salatu alan-nabi')).toBeInTheDocument()
  })

  it('affiche le badge "Active" pour une session active', () => {
    renderCard(BASE)
    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it('affiche le badge "Clôturée" pour une session complete', () => {
    renderCard({ ...BASE, status: 'complete' })
    expect(screen.getByText('Clôturée')).toBeInTheDocument()
  })

  it('affiche le badge "Archivée" pour une session archivée', () => {
    renderCard({ ...BASE, status: 'archived' })
    expect(screen.getByText('Archivée')).toBeInTheDocument()
  })

  it('affiche la date limite si présente', () => {
    // Use mid-month noon UTC to avoid timezone rollover to previous month
    renderCard({ ...BASE, deadline: '2026-12-15T12:00:00Z' })
    expect(screen.getByText(/déc\.? 2026/i)).toBeInTheDocument()
  })

  it('lie vers /sessions/:id', () => {
    renderCard(BASE)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/sessions/sess-1')
  })
})
