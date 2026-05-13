import { useState } from 'react'
import { useDeleteSession } from '@/hooks/useSessions'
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

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionId: string
  communityId: string
  sessionTitle: string
  onDeleted: () => void
}

export function DeleteSessionDialog({
  open,
  onOpenChange,
  sessionId,
  communityId,
  sessionTitle,
  onDeleted,
}: Props) {
  const [confirm, setConfirm] = useState('')
  const { mutateAsync, isPending } = useDeleteSession(sessionId, communityId)

  const handleDelete = async () => {
    await mutateAsync()
    onOpenChange(false)
    onDeleted()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setConfirm('')
        onOpenChange(v)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Supprimer la session</DialogTitle>
          <DialogDescription>
            Cette action est irréversible. Tous les engagements et progressions seront supprimés.
            Tapez <strong>{sessionTitle}</strong> pour confirmer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5 py-2">
          <Label htmlFor="session-delete-confirm">Titre de la session</Label>
          <Input
            id="session-delete-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={sessionTitle}
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setConfirm('')
              onOpenChange(false)
            }}
            disabled={isPending}
          >
            Annuler
          </Button>
          <Button
            variant="destructive"
            disabled={confirm !== sessionTitle || isPending}
            onClick={handleDelete}
          >
            {isPending ? 'Suppression…' : 'Supprimer définitivement'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
