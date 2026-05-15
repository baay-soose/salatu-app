import { Button } from '@/components/ui/button'

interface ReservationBarProps {
  count: number
  isPending: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ReservationBar({ count, isPending, onConfirm, onCancel }: ReservationBarProps) {
  if (count === 0) return null

  return (
    <div className="animate-slide-up fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 px-4 py-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
        <p className="text-sm font-medium">
          {count} juz sélectionné{count > 1 ? 's' : ''}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isPending}>
            Annuler
          </Button>
          <Button size="sm" onClick={onConfirm} disabled={isPending}>
            {isPending ? 'Réservation…' : `Réserver ${count} juz`}
          </Button>
        </div>
      </div>
    </div>
  )
}
