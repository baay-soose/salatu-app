import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Heart } from 'lucide-react'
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
  available: number
  currentPledge?: number
  isPending: boolean
  unitPlural?: string
  onSubmit: (count: number) => Promise<void>
}

function buildSchema(available: number) {
  return z.object({
    count: z
      .number({ invalid_type_error: 'Entrez un nombre' })
      .int('Nombre entier requis')
      .min(1, 'Engagement minimum : 1')
      .max(available, `Il reste ${available.toLocaleString()} disponible(s)`),
  })
}

export function PledgeDialog({
  open,
  onOpenChange,
  available,
  currentPledge,
  isPending,
  unitPlural = 'récitations',
  onSubmit,
}: Props) {
  const schema = buildSchema(available)
  type FormValues = z.infer<typeof schema>

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { count: currentPledge ?? 1 },
  })

  useEffect(() => {
    if (open) {
      form.reset({ count: currentPledge ?? 1 })
    }
  }, [open, currentPledge, form])

  const handleSubmit = async (values: FormValues) => {
    await onSubmit(values.count)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            {currentPledge ? 'Modifier mon engagement' : 'M\'engager'}
          </DialogTitle>
          <DialogDescription>
            {available > 0
              ? `${available.toLocaleString()} place(s) encore disponible(s) dans l'objectif collectif.`
              : "L'objectif collectif est complet."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="count"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de {unitPlural} à prendre en charge</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={available}
                      disabled={available <= 0}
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
              <Button type="submit" disabled={isPending || available <= 0}>
                {isPending ? 'Enregistrement…' : 'Confirmer'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
