import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Target } from 'lucide-react'
import { useUpdateSession } from '@/hooks/useSessions'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'

const schema = z.object({
  title: z.string().min(3, 'Titre requis (3 caractères minimum)').max(255),
  prayer_type: z.string().min(2, 'Type de prière requis'),
  target_count: z
    .number({ invalid_type_error: 'Objectif requis' })
    .int('Nombre entier requis')
    .min(1, 'Objectif minimum : 1'),
  deadline: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionId: string
  communityId: string
  currentTitle: string
  currentPrayerType: string
  currentTargetCount: number
  currentDeadline?: string | null
}

export function EditSessionDialog({
  open,
  onOpenChange,
  sessionId,
  communityId,
  currentTitle,
  currentPrayerType,
  currentTargetCount,
  currentDeadline,
}: Props) {
  const { mutateAsync, isPending } = useUpdateSession(sessionId, communityId)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: currentTitle,
      prayer_type: currentPrayerType,
      target_count: currentTargetCount,
      deadline: currentDeadline ? new Date(currentDeadline).toISOString().slice(0, 16) : '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        title: currentTitle,
        prayer_type: currentPrayerType,
        target_count: currentTargetCount,
        deadline: currentDeadline ? new Date(currentDeadline).toISOString().slice(0, 16) : '',
      })
    }
  }, [open, form, currentTitle, currentPrayerType, currentTargetCount, currentDeadline])

  const handleSubmit = async (values: FormValues) => {
    await mutateAsync({
      title: values.title,
      prayer_type: values.prayer_type,
      target_count: values.target_count,
      deadline: values.deadline || null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Modifier la session
          </DialogTitle>
          <DialogDescription>
            Modifiez les paramètres de cette session de prière.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titre</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="prayer_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de prière</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="target_count"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Objectif (nombre de récitations)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="deadline"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date limite (optionnel)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                {isPending ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
