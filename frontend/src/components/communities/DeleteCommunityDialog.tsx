import { useState } from 'react'
import { useDeleteCommunity } from '@/hooks/useCommunities'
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
  communityId: string
  communityName: string
  onDeleted: () => void
}

export function DeleteCommunityDialog({
  open,
  onOpenChange,
  communityId,
  communityName,
  onDeleted,
}: Props) {
  const [confirm, setConfirm] = useState('')
  const { mutateAsync, isPending } = useDeleteCommunity()

  const handleDelete = async () => {
    await mutateAsync(communityId)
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
          <DialogTitle>Supprimer la communauté</DialogTitle>
          <DialogDescription>
            Cette action est irréversible. Toutes les sessions et contributions seront supprimées.
            Tapez <strong>{communityName}</strong> pour confirmer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5 py-2">
          <Label htmlFor="delete-confirm">Nom de la communauté</Label>
          <Input
            id="delete-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={communityName}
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
            disabled={confirm !== communityName || isPending}
            onClick={handleDelete}
          >
            {isPending ? 'Suppression…' : 'Supprimer définitivement'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
