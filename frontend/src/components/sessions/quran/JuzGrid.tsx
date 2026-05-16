import type { JuzAssignmentRead } from '@/api/types'
import { JuzCell } from './JuzCell'

interface JuzGridProps {
  assignments: JuzAssignmentRead[]
  currentUserId: string
  selectedIds: Set<string>
  isActive: boolean
  onFreeClick: (id: string) => void
  onComplete: (id: string) => void
  onUncomplete: (id: string) => void
  onRelease: (id: string) => void
}

export function JuzGrid({
  assignments,
  currentUserId,
  selectedIds,
  isActive,
  onFreeClick,
  onComplete,
  onUncomplete,
  onRelease,
}: JuzGridProps) {
  const sorted = [...assignments].sort((a, b) => a.juz_number - b.juz_number)

  return (
    <div className="grid grid-cols-5 gap-1.5">
      {sorted.map((juz) => (
        <JuzCell
          key={juz.id}
          juz={juz}
          currentUserId={currentUserId}
          isSelected={selectedIds.has(juz.id)}
          isActive={isActive}
          onFreeClick={() => onFreeClick(juz.id)}
          onComplete={() => onComplete(juz.id)}
          onUncomplete={() => onUncomplete(juz.id)}
          onRelease={() => onRelease(juz.id)}
        />
      ))}
    </div>
  )
}
