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
  creator: null,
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
    render(<DrussWirdHeader session={BASE} />)
    expect(screen.getByText('La ilaha illa Llah')).toBeInTheDocument()
  })

  it('affiche "Dhikr" comme label pour une session Wird', () => {
    render(<DrussWirdHeader session={BASE} />)
    expect(screen.getByText('Dhikr')).toBeInTheDocument()
  })

  it('affiche "Khassida" comme label pour une session Druss', () => {
    const session: PrayerSessionDetail = {
      ...BASE,
      session_type: 'druss',
      content_name: 'Tuhfatu',
    }
    render(<DrussWirdHeader session={session} />)
    expect(screen.getByText('Khassida')).toBeInTheDocument()
    expect(screen.getByText('Tuhfatu')).toBeInTheDocument()
  })

  it('affiche le grand texte arabe pour Wird avec un preset connu', () => {
    render(<DrussWirdHeader session={BASE} />)
    const arabic = screen.getByText('لا إله إلا الله')
    expect(arabic).toBeInTheDocument()
    expect(arabic).toHaveAttribute('lang', 'ar')
    expect(arabic).toHaveAttribute('dir', 'rtl')
  })

  it("n'affiche pas de texte arabe pour Wird avec un contenu custom (non-preset)", () => {
    render(<DrussWirdHeader session={{ ...BASE, content_name: 'Ya Rabb' }} />)
    expect(document.querySelector('[lang="ar"]')).toBeNull()
  })

  it("n'affiche jamais de texte arabe pour Druss", () => {
    const session: PrayerSessionDetail = { ...BASE, session_type: 'druss', content_name: 'Tuhfatu' }
    render(<DrussWirdHeader session={session} />)
    expect(document.querySelector('[lang="ar"]')).toBeNull()
  })
})
