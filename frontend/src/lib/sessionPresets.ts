export const KHASSIDA_PRESETS = [
  { value: 'Tuhfatu', label: 'Tuhfatu' },
  { value: 'Matlaboul Fawzeyni', label: 'Matlaboul Fawzeyni' },
  { value: 'Massalikoul Jinan', label: 'Massalikoul Jinan' },
  { value: 'Mawahibou Nafih', label: 'Mawahibou Nafih' },
] as const

export const DHIKR_PRESETS = [
  { value: 'La ilaha illa Llah', label: 'La ilaha illa Llah', arabic: 'لا إله إلا الله' },
  { value: 'Astaghfirullah', label: 'Astaghfirullah', arabic: 'أستغفر الله' },
  { value: 'Salatu alan-nabi', label: 'Salatu alan-nabi', arabic: 'صلى الله عليه وسلم' },
  { value: 'Subhana Llah', label: 'Subhana Llah', arabic: 'سبحان الله' },
  { value: 'Alhamdulillah', label: 'Alhamdulillah', arabic: 'الحمد لله' },
] as const

export const SESSION_TYPE_META = {
  quran: {
    label: 'Coran',
    description: 'Lecture collective du Coran (30 juz)',
    emoji: '📖',
  },
  druss: {
    label: 'Druss',
    description: "Lecture répétée d'un khassida",
    emoji: '📜',
  },
  wird: {
    label: 'Wird',
    description: "Récitation d'un dhikr",
    emoji: '🕊️',
  },
} as const satisfies Record<string, { label: string; description: string; emoji: string }>

export function getArabicForDhikr(contentName: string | null): string | null {
  if (!contentName) return null
  const preset = DHIKR_PRESETS.find((p) => p.value === contentName)
  return preset?.arabic ?? null
}

export type SessionVocab = {
  unitSingular: string
  unitPlural: string
  actionPledge: string
  actionComplete: string
  actionLabel: string
  pledgeLabel: string
  completeLabel: string
  myContributionTitle: string
  goalLabel: string
}

import type { SessionType } from '@/api/types'

export function getSessionVocabulary(type: SessionType): SessionVocab {
  switch (type) {
    case 'quran':
      return {
        unitSingular: 'juz',
        unitPlural: 'juz',
        actionPledge: 'Réserver',
        actionComplete: 'Lire',
        actionLabel: 'lectures',
        pledgeLabel: 'réservés',
        completeLabel: 'lus',
        myContributionTitle: 'Mes juz',
        goalLabel: 'Objectif communautaire',
      }
    case 'druss':
      return {
        unitSingular: 'lecture',
        unitPlural: 'lectures',
        actionPledge: "M'engager",
        actionComplete: 'Déclarer',
        actionLabel: 'lectures',
        pledgeLabel: 'engagées',
        completeLabel: 'lues',
        myContributionTitle: 'Mon engagement',
        goalLabel: 'Objectif communautaire',
      }
    case 'wird':
      return {
        unitSingular: 'récitation',
        unitPlural: 'récitations',
        actionPledge: "M'engager",
        actionComplete: 'Déclarer',
        actionLabel: 'récitations',
        pledgeLabel: 'engagées',
        completeLabel: 'récitées',
        myContributionTitle: 'Mon engagement',
        goalLabel: 'Objectif communautaire',
      }
  }
}
