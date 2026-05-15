import type { JuzAssignmentRead } from '@/api/types'

export type JuzCellState = 'free' | 'selected' | 'mine' | 'mine-completed' | 'others'

export function getJuzCellState(
  juz: JuzAssignmentRead,
  currentUserId: string,
  isSelected: boolean,
): JuzCellState {
  if (isSelected) return 'selected'
  if (juz.user_id === null) return 'free'
  if (juz.user_id === currentUserId) return juz.completed ? 'mine-completed' : 'mine'
  return 'others'
}

const CELL_CLASSES: Record<JuzCellState, string> = {
  free: 'bg-white border-border hover:border-primary/60 hover:bg-primary/5 cursor-pointer',
  selected: 'bg-primary/15 border-primary ring-1 ring-primary cursor-pointer',
  mine: 'bg-primary/20 border-primary/50 cursor-pointer',
  'mine-completed': 'bg-primary text-primary-foreground border-primary cursor-pointer',
  others: 'bg-muted border-border opacity-60 cursor-default',
}

interface JuzCellProps {
  juz: JuzAssignmentRead
  currentUserId: string
  isSelected: boolean
  isActive: boolean
  onFreeClick: () => void
  onMineClick: () => void
}

export function JuzCell({
  juz,
  currentUserId,
  isSelected,
  isActive,
  onFreeClick,
  onMineClick,
}: JuzCellProps) {
  const state = getJuzCellState(juz, currentUserId, isSelected)
  const isClickable = isActive && state !== 'others'

  function handleClick() {
    if (!isClickable) return
    if (state === 'free' || state === 'selected') onFreeClick()
    else if (state === 'mine' || state === 'mine-completed') onMineClick()
  }

  const tooltip = juz.user_full_name
    ? `${juz.user_full_name}${juz.completed ? ' ✓' : ''}`
    : `Juz ${juz.juz_number}`

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!isClickable}
      title={tooltip}
      aria-label={`Juz ${juz.juz_number}`}
      className={`relative flex h-10 w-full items-center justify-center rounded-md border text-xs font-semibold
        select-none transition-all duration-150
        ${CELL_CLASSES[state]}
        ${!isClickable ? 'cursor-default' : ''}
      `}
    >
      <span>{juz.juz_number}</span>
      {state === 'mine-completed' && (
        <span className="absolute -top-1 -right-1 text-[9px] leading-none">✓</span>
      )}
    </button>
  )
}
