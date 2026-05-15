import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check } from 'lucide-react'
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

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  pledged: number
  currentCompleted: number
  isPending: boolean
  unitPlural?: string
  completeLabel?: string
  onSubmit: (completedCount: number) => Promise<void>
}

function buildSchema(pledged: number) {
  return z.object({
    completed_count: z
      .number({ invalid_type_error: 'Entrez un nombre' })
      .int('Nombre entier requis')
      .min(0, 'La progression ne peut pas être négative')
      .max(pledged, `Maximum : ${pledged.toLocaleString()} (votre engagement)`),
  })
}

const QUICK_FRACTIONS = [0.25, 0.5, 0.75, 1]

export function ProgressDialog({
  open,
  onOpenChange,
  pledged,
  currentCompleted,
  isPending,
  unitPlural = 'récitations',
  completeLabel = 'complété',
  onSubmit,
}: Props) {
  const schema = buildSchema(pledged)
  type FormValues = z.infer<typeof schema>

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { completed_count: currentCompleted },
  })

  useEffect(() => {
    if (open) form.reset({ completed_count: currentCompleted })
  }, [open, currentCompleted, form])

  const handleSubmit = async (values: FormValues) => {
    await onSubmit(values.completed_count)
    onOpenChange(false)
  }

  const setQuick = (fraction: number) => {
    form.setValue('completed_count', Math.round(pledged * fraction), { shouldValidate: true })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-primary" />
            Déclarer ma progression
          </DialogTitle>
          <DialogDescription>
            Votre engagement : <strong>{pledged.toLocaleString()}</strong> {unitPlural}.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="flex gap-2">
              {QUICK_FRACTIONS.map((f) => {
                const val = Math.round(pledged * f)
                return (
                  <Button
                    key={f}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => setQuick(f)}
                  >
                    {Math.round(f * 100)}%
                  </Button>
                )
              })}
            </div>

            <FormField
              control={form.control}
              name="completed_count"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre {completeLabel}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      max={pledged}
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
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
                {isPending ? 'Enregistrement…' : 'Confirmer'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
