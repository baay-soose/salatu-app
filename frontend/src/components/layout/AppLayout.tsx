import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { UserMenu } from '@/components/user/UserMenu'

export function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/50 to-white">
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link to="/" className="hover:opacity-80 transition-opacity">
            <Logo size={36} showText />
          </Link>

          <UserMenu />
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
