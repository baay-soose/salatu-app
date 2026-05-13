import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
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
import { useJoinCommunity } from '@/hooks/useCommunities'

const schema = z.object({
  code: z
    .string()
    .min(1, 'Le code est requis')
    .transform((v) => v.toUpperCase().replace(/\s/g, '')),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function JoinCommunityDialog({ open, onOpenChange }: Props) {
  const { mutateAsync, isPending } = useJoinCommunity()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    setFocus,
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (open) {
      setTimeout(() => setFocus('code'), 50)
    } else {
      reset()
    }
  }, [open, reset, setFocus])

  const onSubmit = async (data: FormValues) => {
    await mutateAsync({ code_invitation: data.code })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rejoindre une communauté</DialogTitle>
          <DialogDescription>
            Entrez le code d'invitation fourni par un administrateur.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="code">Code d'invitation</Label>
            <Input
              id="code"
              placeholder="ABCD EFGH"
              autoComplete="off"
              className="font-mono tracking-widest uppercase"
              {...register('code')}
            />
            {errors.code && (
              <p className="text-xs text-destructive">{errors.code.message}</p>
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
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Rejoindre…
                </>
              ) : (
                'Rejoindre'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
