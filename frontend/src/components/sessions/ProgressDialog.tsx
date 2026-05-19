import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  pledged: number
  currentCompleted: number
  isPending: boolean
  unitPlural?: string
  onSubmit: (increment: number) => Promise<void>
}

function getQuickIncrements(pledged: number): number[] {
  return pledged < 50 ? [1, 5, 10, 25] : [10, 50, 100, 500]
}

export function ProgressDialog({
  open,
  onOpenChange,
  pledged,
  currentCompleted,
  isPending,
  unitPlural = 'récitations',
  onSubmit,
}: Props) {
  const [increment, setIncrement] = useState(0)

  useEffect(() => {
    if (open) setIncrement(0)
  }, [open])

  const remaining = pledged - currentCompleted
  const remainingAfter = remaining - increment
  const newTotal = currentCompleted + increment
  const donePct = pledged > 0 ? Math.round((currentCompleted / pledged) * 100) : 0
  const quickIncrements = getQuickIncrements(pledged)

  const handleQuickAdd = (val: number) => {
    setIncrement((prev) => Math.min(prev + val, remaining))
  }

  const handleInputChange = (raw: string) => {
    const parsed = parseInt(raw, 10)
    if (isNaN(parsed) || parsed < 0) {
      setIncrement(0)
    } else {
      setIncrement(Math.min(parsed, remaining))
    }
  }

  const handleConfirm = async () => {
    if (increment <= 0 || increment > remaining) return
    await onSubmit(increment)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-primary" />
            Déclarer ma progression
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <p>
              Votre engagement :{' '}
              <strong>{pledged.toLocaleString('fr-FR')}</strong> {unitPlural}
            </p>
            <p className="text-muted-foreground">
              Déjà fait :{' '}
              <strong>{currentCompleted.toLocaleString('fr-FR')}</strong> / {pledged.toLocaleString('fr-FR')} ({donePct}%)
            </p>
          </div>

          <div>
            <Label className="text-sm text-muted-foreground">Ajouter rapidement :</Label>
            <div className="mt-1.5 flex gap-2">
              {quickIncrements.map((val) => (
                <Button
                  key={val}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={() => handleQuickAdd(val)}
                  disabled={increment + val > remaining}
                >
                  +{val}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="increment-input">
              Combien avez-vous fait depuis la dernière fois ?
            </Label>
            <Input
              id="increment-input"
              type="number"
              className="mt-1.5"
              value={increment || ''}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="0"
              min={0}
              max={remaining}
            />
          </div>

          {increment > 0 && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm dark:border-emerald-800 dark:bg-emerald-950/20">
              <p className="font-medium text-emerald-900 dark:text-emerald-300">
                Nouveau total :{' '}
                <strong>{newTotal.toLocaleString('fr-FR')}</strong> / {pledged.toLocaleString('fr-FR')}
              </p>
              <p className="mt-0.5 text-xs text-emerald-700/80 dark:text-emerald-400/80">
                Reste après cette déclaration : {remainingAfter.toLocaleString('fr-FR')} {unitPlural}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Annuler
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isPending || increment <= 0}
          >
            {isPending ? 'Enregistrement…' : 'Confirmer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
