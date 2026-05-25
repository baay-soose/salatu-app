import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { UserMenu } from '@/components/user/UserMenu'

export function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/50 to-white dark:from-gray-950 dark:to-gray-900">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm dark:bg-gray-900/80 border-b border-slate-200 dark:border-slate-700/40">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link to="/" className="hover:opacity-80 transition-opacity">
            <Logo size={36} showText />
          </Link>

          <div className="flex items-center gap-1">
            <NotificationBell />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white dark:bg-gray-900 border-t border-slate-200 dark:border-slate-700/40 py-3 text-sm text-slate-500 text-center dark:text-gray-500">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
