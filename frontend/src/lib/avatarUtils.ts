// Palette de couleurs douces — les classes doivent être des strings complètes
// pour que Tailwind les détecte et les inclue dans le bundle.
const COLORS = [
  'bg-emerald-100 text-emerald-800',
  'bg-blue-100 text-blue-800',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-800',
  'bg-violet-100 text-violet-800',
  'bg-sky-100 text-sky-800',
  'bg-orange-100 text-orange-800',
  'bg-teal-100 text-teal-800',
] as const

export function avatarColorClass(seed: string): string {
  const hash = seed.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return COLORS[hash % COLORS.length]
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

/** Alias for initials — used in UserMenu / AccountSheet components. */
export const getInitials = initials
