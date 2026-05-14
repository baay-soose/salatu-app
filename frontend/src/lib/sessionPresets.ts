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
