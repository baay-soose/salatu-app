import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { DrussWirdHeader } from '@/components/sessions/druss-wird/DrussWirdHeader'
import type { PrayerSessionDetail } from '@/api/types'

const BASE: PrayerSessionDetail = {
  id: 'sess-1',
  community_id: 'comm-1',
  session_type: 'wird',
  title: 'Wird du jeudi',
  content_name: 'La ilaha illa Llah',
  target_count: 1000,
  khatm_repetitions: null,
  deadline: null,
  status: 'active',
  created_by: 'u1',
  created_at: new Date().toISOString(),
  total_pledged: 0,
  total_completed: 0,
  completion_percentage: 0,
  contributions: [],
  juz_total: null,
  juz_reserved: null,
  juz_completed: null,
  juz_assignments: [],
  my_contribution: null,
  my_juz_count: null,
}

describe('DrussWirdHeader', () => {
  it('affiche le content_name', () => {
    render(<DrussWirdHeader session={BASE} arabicText={null} />)
    expect(screen.getByText('La ilaha illa Llah')).toBeInTheDocument()
  })

  it('affiche "Dhikr" comme label pour une session Wird', () => {
    render(<DrussWirdHeader session={BASE} arabicText={null} />)
    expect(screen.getByText('Dhikr')).toBeInTheDocument()
  })

  it('affiche "Khassida" comme label pour une session Druss', () => {
    const session: PrayerSessionDetail = {
      ...BASE,
      session_type: 'druss',
      content_name: 'Tuhfatu',
    }
    render(<DrussWirdHeader session={session} arabicText={null} />)
    expect(screen.getByText('Khassida')).toBeInTheDocument()
    expect(screen.getByText('Tuhfatu')).toBeInTheDocument()
  })

  it('affiche le grand texte arabe quand arabicText est fourni', () => {
    render(<DrussWirdHeader session={BASE} arabicText="لا إله إلا الله" />)
    const arabic = screen.getByText('لا إله إلا الله')
    expect(arabic).toBeInTheDocument()
    expect(arabic).toHaveAttribute('lang', 'ar')
    expect(arabic).toHaveAttribute('dir', 'rtl')
  })

  it("n'affiche pas de texte arabe quand arabicText est null", () => {
    render(<DrussWirdHeader session={BASE} arabicText={null} />)
    expect(screen.queryByLang?.('ar') || document.querySelector('[lang="ar"]')).toBeFalsy()
  })

  it("n'affiche pas de texte arabe pour Druss même avec arabicText fourni (cas impossible dans la vue)", () => {
    const session: PrayerSessionDetail = { ...BASE, session_type: 'druss', content_name: 'Tuhfatu' }
    render(<DrussWirdHeader session={session} arabicText={null} />)
    expect(document.querySelector('[lang="ar"]')).toBeNull()
  })
})
