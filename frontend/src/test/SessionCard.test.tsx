import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { SessionCard } from '@/components/sessions/SessionCard'
import type { PrayerSession } from '@/api/types'

const BASE: PrayerSession = {
  id: 'sess-1',
  community_id: 'comm-1',
  title: 'Ramadan 2026',
  session_type: 'wird',
  content_name: 'Salatu alan-nabi',
  target_count: 10000,
  khatm_repetitions: null,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
  creator: { user_id: 'u1', full_name: 'Baay Soose' },
}

function renderCard(session: PrayerSession) {
  return render(
    <MemoryRouter>
      <SessionCard session={session} />
    </MemoryRouter>,
  )
}

describe('SessionCard', () => {
  it('affiche le titre', () => {
    renderCard(BASE)
    expect(screen.getByText('Ramadan 2026')).toBeInTheDocument()
  })

  it('affiche le contenu (content_name) pour une session Wird', () => {
    renderCard(BASE)
    expect(screen.getByText(/Salatu alan-nabi/)).toBeInTheDocument()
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
    renderCard({ ...BASE, deadline: '2026-12-15T12:00:00Z' })
    expect(screen.getByText(/déc\.? 2026/i)).toBeInTheDocument()
  })

  it('lie vers /sessions/:id', () => {
    renderCard(BASE)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/sessions/sess-1')
  })

  it('affiche le label Coran et le nombre de juz pour une session Quran', () => {
    const quran: PrayerSession = {
      ...BASE,
      session_type: 'quran',
      content_name: null,
      target_count: null,
      khatm_repetitions: 3,
    }
    renderCard(quran)
    expect(screen.getByText(/Coran/)).toBeInTheDocument()
    expect(screen.getByText(/90 juz/)).toBeInTheDocument()
  })

  it('affiche le label Druss et le khassida pour une session Druss', () => {
    const druss: PrayerSession = {
      ...BASE,
      session_type: 'druss',
      content_name: 'Tuhfatu',
      target_count: 500,
    }
    renderCard(druss)
    expect(screen.getByText(/Druss/)).toBeInTheDocument()
    expect(screen.getByText(/Tuhfatu/)).toBeInTheDocument()
  })

  it('affiche "Créée par [nom]" quand le créateur est présent', () => {
    renderCard(BASE)
    expect(screen.getByText('Créée par Baay Soose')).toBeInTheDocument()
  })

  it('n\'affiche pas la ligne créateur quand creator est null', () => {
    renderCard({ ...BASE, creator: null })
    expect(screen.queryByText(/Créée par/)).not.toBeInTheDocument()
  })

  it('affiche le nom du créateur tronqué dans un élément block', () => {
    renderCard(BASE)
    const el = screen.getByText('Créée par Baay Soose')
    expect(el.tagName).toBe('P')
  })
})
