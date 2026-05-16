import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAddPledge } from '@/hooks/useSessions'
import type { PrayerSessionDetail } from '@/api/types'
import type { SessionVocab } from '@/lib/sessionPresets'

interface ContinueContributingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  session: PrayerSessionDetail
  vocab: SessionVocab
}

export function ContinueContributingDialog({
  open,
  onOpenChange,
  session,
  vocab,
}: ContinueContributingDialogProps) {
  const [additionalCount, setAdditionalCount] = useState<number | ''>('')
  const { mutateAsync: addPledge, isPending } = useAddPledge(session.id)

  const target = session.target_count ?? 0
  const totalPledged = session.total_pledged ?? 0
  const available = target - totalPledged

  const isValid =
    typeof additionalCount === 'number' && additionalCount >= 1 && additionalCount <= available

  async function handleSubmit() {
    if (!isValid) return
    await addPledge(additionalCount as number)
    setAdditionalCount('')
    onOpenChange(false)
  }

  function handleOpenChange(next: boolean) {
    if (!next) setAdditionalCount('')
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Continuer à contribuer</DialogTitle>
          <DialogDescription>
            Mashallah, vous avez complété votre engagement. Combien de {vocab.unitPlural}{' '}
            supplémentaires souhaitez-vous prendre ?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="additional_count">
              Nombre de {vocab.unitPlural} supplémentaires
            </Label>
            <Input
              id="additional_count"
              type="number"
              min={1}
              max={available}
              value={additionalCount}
              onChange={(e) => {
                const val = e.target.value
                setAdditionalCount(val === '' ? '' : parseInt(val, 10))
              }}
              placeholder="Ex: 50"
              autoFocus
            />
          </div>

          <div className="rounded-lg border bg-emerald-50 p-3 text-sm">
            {available > 0 ? (
              <p className="text-emerald-900">
                Il reste{' '}
                <strong>
                  {available.toLocaleString()} {vocab.unitPlural}
                </strong>{' '}
                disponibles dans l'objectif communautaire.
              </p>
            ) : (
              <p className="text-amber-700">
                L'objectif communautaire est entièrement engagé. Il n'est plus possible
                d'ajouter à votre engagement pour le moment.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid || isPending}>
            {isPending ? 'En cours...' : 'Confirmer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
