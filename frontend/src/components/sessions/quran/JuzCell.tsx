import { Undo2, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
  onUncomplete: () => void
  onRelease: () => void
}

export function JuzCell({
  juz,
  currentUserId,
  isSelected,
  isActive,
  onFreeClick,
  onMineClick,
  onUncomplete,
  onRelease,
}: JuzCellProps) {
  const state = getJuzCellState(juz, currentUserId, isSelected)
  const isClickable = isActive && state !== 'others'

  const tooltip = juz.user_full_name
    ? `${juz.user_full_name}${juz.completed ? ' ✓' : ''}`
    : `Juz ${juz.juz_number}`

  const cellContent = (
    <>
      <span>{juz.juz_number}</span>
      {state === 'mine-completed' && (
        <span className="absolute -right-1 -top-1 text-[9px] leading-none">✓</span>
      )}
    </>
  )

  const cellClassName = `relative flex h-10 w-full items-center justify-center rounded-md border text-xs font-semibold
    select-none transition-all duration-150
    ${CELL_CLASSES[state]}
    ${!isClickable ? 'cursor-default' : ''}
  `

  if (state === 'mine-completed' && isActive) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={tooltip}
            aria-label={`Juz ${juz.juz_number} complété, options`}
            className={cellClassName}
          >
            {cellContent}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="w-56">
          <DropdownMenuItem onClick={onUncomplete}>
            <Undo2 className="mr-2 h-4 w-4 shrink-0" />
            <div>
              <p>Annuler la complétion</p>
              <p className="text-xs text-muted-foreground">Le juz reste à moi</p>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={onRelease}
            className="text-destructive focus:text-destructive"
          >
            <X className="mr-2 h-4 w-4 shrink-0" />
            <div>
              <p>Libérer le juz</p>
              <p className="text-xs text-muted-foreground/80">Quelqu'un d'autre pourra le prendre</p>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  function handleClick() {
    if (!isClickable) return
    if (state === 'free' || state === 'selected') onFreeClick()
    else if (state === 'mine') onMineClick()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!isClickable}
      title={tooltip}
      aria-label={`Juz ${juz.juz_number}`}
      className={cellClassName}
    >
      {cellContent}
    </button>
  )
}
