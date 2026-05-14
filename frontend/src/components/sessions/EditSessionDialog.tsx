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
  content_name: z.string().min(2, 'Requis').optional(),
  target_count: z
    .number({ invalid_type_error: 'Objectif requis' })
    .int('Nombre entier requis')
    .min(1, 'Objectif minimum : 1')
    .optional(),
  deadline: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionId: string
  communityId: string
  currentTitle: string
  currentContentName?: string | null
  currentTargetCount?: number | null
  currentDeadline?: string | null
  showTargetCount?: boolean
}

export function EditSessionDialog({
  open,
  onOpenChange,
  sessionId,
  communityId,
  currentTitle,
  currentContentName,
  currentTargetCount,
  currentDeadline,
  showTargetCount = true,
}: Props) {
  const { mutateAsync, isPending } = useUpdateSession(sessionId, communityId)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: currentTitle,
      content_name: currentContentName ?? '',
      target_count: currentTargetCount ?? undefined,
      deadline: currentDeadline ? new Date(currentDeadline).toISOString().slice(0, 16) : '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        title: currentTitle,
        content_name: currentContentName ?? '',
        target_count: currentTargetCount ?? undefined,
        deadline: currentDeadline ? new Date(currentDeadline).toISOString().slice(0, 16) : '',
      })
    }
  }, [open, form, currentTitle, currentContentName, currentTargetCount, currentDeadline])

  const handleSubmit = async (values: FormValues) => {
    await mutateAsync({
      title: values.title,
      content_name: values.content_name || undefined,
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

            {currentContentName != null && (
              <FormField
                control={form.control}
                name="content_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom du contenu</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {showTargetCount && (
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
                        value={field.value ?? ''}
                        onChange={(e) => {
                          const v = e.target.valueAsNumber
                          field.onChange(isNaN(v) ? undefined : v)
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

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
