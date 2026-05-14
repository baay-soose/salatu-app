import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCreateSession } from '@/hooks/useSessions'
import { DHIKR_PRESETS, KHASSIDA_PRESETS, SESSION_TYPE_META } from '@/lib/sessionPresets'
import type { PrayerSessionCreate, SessionType } from '@/api/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

// ---------------------------------------------------------------------------
// Schéma Zod — champ plat avec validation conditionnelle par type
// ---------------------------------------------------------------------------

const schema = z
  .object({
    session_type: z.enum(['quran', 'druss', 'wird'] as const, {
      required_error: 'Choisissez un type de session',
    }),
    title: z.string().min(3, 'Titre trop court (3 caractères minimum)').max(100),
    khatm_repetitions: z
      .number({ invalid_type_error: 'Nombre entier requis' })
      .int()
      .min(1)
      .max(100)
      .optional(),
    preset: z.string().optional(),
    content_name_custom: z.string().optional(),
    target_count: z
      .number({ invalid_type_error: 'Objectif requis' })
      .int()
      .min(1)
      .optional(),
    deadline: z.string().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.session_type === 'quran') {
      if (!data.khatm_repetitions || data.khatm_repetitions < 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'Nombre de khatm requis (minimum 1)',
          path: ['khatm_repetitions'],
        })
      }
    } else {
      if (!data.preset) {
        ctx.addIssue({ code: 'custom', message: 'Sélectionnez un choix', path: ['preset'] })
      }
      if (data.preset === '__other__' && !data.content_name_custom?.trim()) {
        ctx.addIssue({ code: 'custom', message: 'Nom requis', path: ['content_name_custom'] })
      }
      if (!data.target_count || data.target_count < 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'Objectif requis (minimum 1)',
          path: ['target_count'],
        })
      }
    }
  })

type FormValues = z.infer<typeof schema>

const SESSION_TYPES: SessionType[] = ['quran', 'druss', 'wird']

const DEFAULT_VALUES: FormValues = {
  session_type: undefined as unknown as SessionType,
  title: '',
  khatm_repetitions: 1,
  preset: '',
  content_name_custom: '',
  target_count: undefined,
  deadline: '',
}

// ---------------------------------------------------------------------------
// Sous-composants de champs spécifiques au type
// ---------------------------------------------------------------------------

function QuranFields({ control }: { control: ReturnType<typeof useForm<FormValues>>['control'] }) {
  const khatm = useWatch({ control, name: 'khatm_repetitions' }) ?? 1
  const total = typeof khatm === 'number' && khatm >= 1 ? khatm * 30 : 30

  return (
    <FormField
      control={control}
      name="khatm_repetitions"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Combien de fois lire le Coran ?</FormLabel>
          <FormControl>
            <Input
              type="number"
              min={1}
              max={100}
              {...field}
              value={field.value ?? ''}
              onChange={(e) => {
                const v = e.target.valueAsNumber
                field.onChange(isNaN(v) ? undefined : v)
              }}
            />
          </FormControl>
          <FormDescription>
            {khatm === 1
              ? 'Une lecture complète du Coran. 30 juz à se partager dans la communauté.'
              : `${khatm} lectures complètes. ${total} juz à se partager au total.`}
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function DrussFields({ control }: { control: ReturnType<typeof useForm<FormValues>>['control'] }) {
  const preset = useWatch({ control, name: 'preset' })

  return (
    <>
      <FormField
        control={control}
        name="preset"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Khassida</FormLabel>
            <FormControl>
              <select
                {...field}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Sélectionner un khassida"
              >
                <option value="">Choisir un khassida…</option>
                {KHASSIDA_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                <option value="__other__">Autre (saisir le nom)</option>
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {preset === '__other__' && (
        <FormField
          control={control}
          name="content_name_custom"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nom du khassida</FormLabel>
              <FormControl>
                <Input placeholder="Saisir le nom du khassida" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      <FormField
        control={control}
        name="target_count"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Objectif total de lectures</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={1}
                placeholder="Ex: 100"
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
    </>
  )
}

function WirdFields({ control }: { control: ReturnType<typeof useForm<FormValues>>['control'] }) {
  const preset = useWatch({ control, name: 'preset' })
  const selectedDhikr = DHIKR_PRESETS.find((p) => p.value === preset)

  return (
    <>
      <FormField
        control={control}
        name="preset"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Dhikr</FormLabel>
            <FormControl>
              <select
                {...field}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Sélectionner un dhikr"
              >
                <option value="">Choisir un dhikr…</option>
                {DHIKR_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label} — {p.arabic}
                  </option>
                ))}
                <option value="__other__">Autre (saisir le texte)</option>
              </select>
            </FormControl>
            {selectedDhikr && (
              <FormDescription>
                <span lang="ar" dir="rtl" className="text-emerald-700 text-base">
                  {selectedDhikr.arabic}
                </span>
              </FormDescription>
            )}
            <FormMessage />
          </FormItem>
        )}
      />

      {preset === '__other__' && (
        <FormField
          control={control}
          name="content_name_custom"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Texte du dhikr</FormLabel>
              <FormControl>
                <Input placeholder="Saisir le texte du dhikr" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      <FormField
        control={control}
        name="target_count"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Objectif total de récitations</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={1}
                placeholder="Ex: 1000"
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
    </>
  )
}

// ---------------------------------------------------------------------------
// Dialog principal
// ---------------------------------------------------------------------------

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  communityId: string
}

function buildPayload(values: FormValues): PrayerSessionCreate {
  const deadline = values.deadline || null

  if (values.session_type === 'quran') {
    return {
      session_type: 'quran',
      title: values.title,
      khatm_repetitions: values.khatm_repetitions!,
      deadline,
    }
  }

  const content_name =
    values.preset === '__other__' ? values.content_name_custom! : values.preset!

  return {
    session_type: values.session_type,
    title: values.title,
    content_name,
    target_count: values.target_count!,
    deadline,
  }
}

export function CreateSessionDialog({ open, onOpenChange, communityId }: Props) {
  const { mutateAsync: createSession, isPending } = useCreateSession(communityId)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  })

  const sessionType = useWatch({ control: form.control, name: 'session_type' })

  // Réinitialiser les champs de type au changement de type
  useEffect(() => {
    form.resetField('preset')
    form.resetField('content_name_custom')
    form.resetField('khatm_repetitions', { defaultValue: 1 })
    form.resetField('target_count')
  }, [sessionType, form])

  // Réinitialiser content_name_custom quand preset change vers non-"__other__"
  const preset = useWatch({ control: form.control, name: 'preset' })
  useEffect(() => {
    if (preset !== '__other__') {
      form.resetField('content_name_custom')
    }
  }, [preset, form])

  useEffect(() => {
    if (open) form.reset(DEFAULT_VALUES)
  }, [open, form])

  const handleSubmit = async (values: FormValues) => {
    await createSession(buildPayload(values))
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nouvelle session de prière</DialogTitle>
          <DialogDescription>
            Choisissez le type puis configurez les détails.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
            {/* Sélecteur de type — 3 cards */}
            <FormField
              control={form.control}
              name="session_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de session</FormLabel>
                  <FormControl>
                    <div className="grid grid-cols-3 gap-2">
                      {SESSION_TYPES.map((type) => {
                        const meta = SESSION_TYPE_META[type]
                        const selected = field.value === type
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => field.onChange(type)}
                            className={[
                              'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center cursor-pointer transition-colors duration-200',
                              selected
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                                : 'border-input bg-transparent hover:bg-muted text-muted-foreground hover:text-foreground',
                            ].join(' ')}
                          >
                            <span className="text-2xl" role="img" aria-label={meta.label}>
                              {meta.emoji}
                            </span>
                            <span className="text-sm font-semibold">{meta.label}</span>
                            <span className="text-xs leading-tight">{meta.description}</span>
                          </button>
                        )
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Champs spécifiques — révélés après sélection du type */}
            {sessionType && (
              <div className="space-y-4 border-t pt-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Titre de la session</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ex: Guddig Ajjuma — 15 mai"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {sessionType === 'quran' && <QuranFields control={form.control} />}
                {sessionType === 'druss' && <DrussFields control={form.control} />}
                {sessionType === 'wird' && <WirdFields control={form.control} />}

                <FormField
                  control={form.control}
                  name="deadline"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date limite (optionnel)</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isPending || !sessionType}>
                {isPending ? 'Création…' : 'Créer la session'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
