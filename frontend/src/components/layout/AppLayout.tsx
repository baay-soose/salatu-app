import { LogOut } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Logo } from '@/components/branding/Logo'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { avatarColorClass, initials } from '@/lib/avatarUtils'

export function AppLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/50 to-white">
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link to="/" className="hover:opacity-80 transition-opacity">
            <Logo size={36} showText />
          </Link>

          {user && (
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback
                  className={`text-xs font-medium ${avatarColorClass(user.id)}`}
                >
                  {initials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:block text-sm text-muted-foreground">
                {user.full_name}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="gap-1.5 text-muted-foreground"
                title="Se déconnecter"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Se déconnecter</span>
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="py-6 text-sm text-slate-500 text-center border-t">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
