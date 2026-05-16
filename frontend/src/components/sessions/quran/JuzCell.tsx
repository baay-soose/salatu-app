import { Check, Undo2, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
  onComplete: () => void
  onUncomplete: () => void
  onRelease: () => void
}

export function JuzCell({
  juz,
  currentUserId,
  isSelected,
  isActive,
  onFreeClick,
  onComplete,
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

  // Both 'mine' and 'mine-completed' open a DropdownMenu when the session is active
  if ((state === 'mine' || state === 'mine-completed') && isActive) {
    const ariaLabel =
      state === 'mine-completed'
        ? `Juz ${juz.juz_number} complété, options`
        : `Juz ${juz.juz_number}, pris, options`

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={tooltip}
            aria-label={ariaLabel}
            className={cellClassName}
          >
            {cellContent}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="w-56">
          {state === 'mine' ? (
            <>
              <DropdownMenuItem onClick={onComplete}>
                <Check className="mr-2 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p>Marquer complété</p>
                  <p className="text-xs text-muted-foreground">Le juz devient lu</p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onRelease}
                className="text-destructive focus:text-destructive"
              >
                <X className="mr-2 h-4 w-4 shrink-0" />
                <div>
                  <p>Libérer le juz</p>
                  <p className="text-xs text-muted-foreground/80">
                    Quelqu'un d'autre pourra le prendre
                  </p>
                </div>
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onClick={onUncomplete}>
                <Undo2 className="mr-2 h-4 w-4 shrink-0" />
                <div>
                  <p>Annuler la complétion</p>
                  <p className="text-xs text-muted-foreground">Le juz reste à moi</p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onRelease}
                className="text-destructive focus:text-destructive"
              >
                <X className="mr-2 h-4 w-4 shrink-0" />
                <div>
                  <p>Libérer le juz</p>
                  <p className="text-xs text-muted-foreground/80">
                    Quelqu'un d'autre pourra le prendre
                  </p>
                </div>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  function handleClick() {
    if (!isClickable) return
    if (state === 'free' || state === 'selected') onFreeClick()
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
