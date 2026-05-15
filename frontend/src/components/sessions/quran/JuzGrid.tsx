import type { JuzAssignmentRead } from '@/api/types'
import { JuzCell } from './JuzCell'

interface JuzGridProps {
  assignments: JuzAssignmentRead[]
  currentUserId: string
  selectedIds: Set<string>
  isActive: boolean
  onFreeClick: (id: string) => void
  onMineClick: (id: string, completed: boolean) => void
}

export function JuzGrid({
  assignments,
  currentUserId,
  selectedIds,
  isActive,
  onFreeClick,
  onMineClick,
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
          onMineClick={() => onMineClick(juz.id, juz.completed)}
        />
      ))}
    </div>
  )
}
