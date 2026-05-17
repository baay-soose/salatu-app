import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ChevronRight, Loader2, Lock } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useChangePassword, useUpdateProfile } from '@/hooks/useUser'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { avatarColorClass, getInitials } from '@/lib/avatarUtils'

type AccountSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const profileSchema = z.object({
  full_name: z.string().min(2, 'Au moins 2 caractères').max(100),
})
type ProfileForm = z.infer<typeof profileSchema>

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Requis'),
    new_password: z
      .string()
      .min(8, 'Au moins 8 caractères')
      .regex(/[a-zA-Z]/, 'Au moins une lettre')
      .regex(/\d/, 'Au moins un chiffre'),
    confirm_password: z.string(),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirm_password'],
  })
type PasswordForm = z.infer<typeof passwordSchema>

export function AccountSheet({ open, onOpenChange }: AccountSheetProps) {
  const { user, logout } = useAuth()
  const [showPasswordSection, setShowPasswordSection] = useState(false)
  const updateProfile = useUpdateProfile()
  const changePassword = useChangePassword()

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: user?.full_name ?? '' },
  })

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  useEffect(() => {
    if (open && user) {
      profileForm.reset({ full_name: user.full_name })
      setShowPasswordSection(false)
      passwordForm.reset()
    }
  }, [open, user?.full_name])

  if (!user) return null

  const onSubmitProfile = async (data: ProfileForm) => {
    await updateProfile.mutateAsync({ full_name: data.full_name })
    toast.success('Profil mis à jour')
  }

  const onSubmitPassword = async (data: PasswordForm) => {
    try {
      await changePassword.mutateAsync({
        current_password: data.current_password,
        new_password: data.new_password,
      })
      toast.success('Mot de passe modifié. Vous allez être déconnecté.')
      setTimeout(() => logout(), 1500)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Erreur lors du changement'
      toast.error(msg)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Mon compte</SheetTitle>
          <SheetDescription>Gérez vos informations personnelles</SheetDescription>
        </SheetHeader>

        {/* Avatar */}
        <div className="flex justify-center py-6 border-b border-slate-100">
          <Avatar className="w-20 h-20">
            <AvatarFallback className={`text-2xl font-medium ${avatarColorClass(user.id)}`}>
              {getInitials(user.full_name)}
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Profile form */}
        <form
          onSubmit={profileForm.handleSubmit(onSubmitProfile)}
          className="space-y-4 py-6 border-b border-slate-100"
        >
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Nom complet</Label>
            <Input id="full_name" {...profileForm.register('full_name')} />
            {profileForm.formState.errors.full_name && (
              <p className="text-xs text-destructive">
                {profileForm.formState.errors.full_name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-slate-500">
              Email
            </Label>
            <Input
              id="email"
              value={user.email}
              disabled
              className="bg-slate-50 text-slate-500 cursor-not-allowed"
            />
            <p className="text-xs text-slate-500">L'email ne peut pas être modifié</p>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={!profileForm.formState.isDirty || updateProfile.isPending}
          >
            {updateProfile.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Enregistrer les modifications
          </Button>
        </form>

        {/* Password section */}
        <div className="py-6">
          {!showPasswordSection ? (
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() => setShowPasswordSection(true)}
            >
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Changer mon mot de passe
              </span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <form
              onSubmit={passwordForm.handleSubmit(onSubmitPassword)}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-sm">Changer mon mot de passe</h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowPasswordSection(false)
                    passwordForm.reset()
                  }}
                >
                  Annuler
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="current_password">Mot de passe actuel</Label>
                <Input
                  id="current_password"
                  type="password"
                  autoComplete="current-password"
                  {...passwordForm.register('current_password')}
                />
                {passwordForm.formState.errors.current_password && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.current_password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new_password">Nouveau mot de passe</Label>
                <Input
                  id="new_password"
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register('new_password')}
                />
                {passwordForm.formState.errors.new_password && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.new_password.message}
                  </p>
                )}
                <p className="text-xs text-slate-500">8 caractères min, avec lettres et chiffres</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm_password">Confirmer le nouveau mot de passe</Label>
                <Input
                  id="confirm_password"
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register('confirm_password')}
                />
                {passwordForm.formState.errors.confirm_password && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.confirm_password.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={changePassword.isPending}>
                {changePassword.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Modifier mon mot de passe
              </Button>

              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3">
                Après le changement, vous serez automatiquement déconnecté et devrez vous
                reconnecter avec votre nouveau mot de passe.
              </p>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
