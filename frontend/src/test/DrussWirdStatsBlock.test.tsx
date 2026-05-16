import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { DrussWirdStatsBlock } from '@/components/sessions/druss-wird/DrussWirdStatsBlock'
import { getSessionVocabulary } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'

const BASE: PrayerSessionDetail = {
  id: 'sess-1',
  community_id: 'comm-1',
  session_type: 'wird',
  title: 'Wird du jeudi',
  content_name: 'La ilaha illa Llah',
  target_count: 500,
  khatm_repetitions: null,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
  total_pledged: 400,
  total_completed: 150,
  completion_percentage: 30,
  contributions: [],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: null,
  my_juz_count: null,
}

describe('DrussWirdStatsBlock', () => {
  it('affiche le titre "Progression collective"', () => {
    render(<DrussWirdStatsBlock session={BASE} vocab={getSessionVocabulary('wird')} />)
    expect(screen.getByText(/progression collective/i)).toBeInTheDocument()
  })

  it('affiche les valeurs target, pledged et completed dans le résumé discret', () => {
    render(<DrussWirdStatsBlock session={BASE} vocab={getSessionVocabulary('wird')} />)
    // Summary line: "400 engagées · 150 récitées sur 500"
    expect(screen.getByText(/400.*engagées.*150.*récitées.*500/i)).toBeInTheDocument()
  })

  it('affiche les labels du vocabulaire Wird', () => {
    render(<DrussWirdStatsBlock session={BASE} vocab={getSessionVocabulary('wird')} />)
    expect(screen.getAllByText(/récitations/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/engagées/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/récitées/i).length).toBeGreaterThan(0)
  })

  it('affiche les labels du vocabulaire Druss', () => {
    const session = { ...BASE, session_type: 'druss' as const }
    render(<DrussWirdStatsBlock session={session} vocab={getSessionVocabulary('druss')} />)
    expect(screen.getAllByText(/lectures/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/engagées/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/lues/i).length).toBeGreaterThan(0)
  })

  it("n'affiche pas la grille de stats numériques séparée", () => {
    render(<DrussWirdStatsBlock session={BASE} vocab={getSessionVocabulary('wird')} />)
    // The old grid had uppercase labels like "TOTAL RÉCITATIONS" — should no longer exist
    expect(screen.queryByText(/total récitations/i)).not.toBeInTheDocument()
  })
})
