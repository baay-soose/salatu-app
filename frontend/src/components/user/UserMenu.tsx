import { useState } from 'react'
import { ChevronDown, LogOut, Moon, UserCog } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { avatarColorClass, getInitials } from '@/lib/avatarUtils'
import { AccountSheet } from './AccountSheet'

export function UserMenu() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const [accountSheetOpen, setAccountSheetOpen] = useState(false)

  if (!user) return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-emerald-50 dark:hover:bg-slate-800/60 transition-colors group">
            <Avatar className="w-7 h-7">
              <AvatarFallback className={`text-xs font-medium ${avatarColorClass(user.id)}`}>
                {getInitials(user.full_name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium text-slate-900 dark:text-slate-200 max-w-[120px] truncate hidden sm:inline">
              {user.full_name}
            </span>
            <ChevronDown className="w-4 h-4 text-emerald-700 dark:text-slate-400 group-hover:text-emerald-800 dark:group-hover:text-slate-300" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-64">
          {/* User header */}
          <div className="px-3 py-3 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className={`font-medium ${avatarColorClass(user.id)}`}>
                  {getInitials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{user.full_name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
          </div>

          <div className="py-1">
            <DropdownMenuItem
              onClick={() => setAccountSheetOpen(true)}
              className="cursor-pointer"
            >
              <UserCog className="w-4 h-4 mr-2 text-slate-600 dark:text-slate-400" />
              Mon compte
            </DropdownMenuItem>

            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="cursor-default focus:bg-transparent"
            >
              <Moon className="w-4 h-4 mr-2 text-slate-600 dark:text-slate-400 shrink-0" />
              <span className="flex-1">Mode sombre</span>
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={toggle}
                aria-label="Activer le mode sombre"
              />
            </DropdownMenuItem>
          </div>

          <DropdownMenuSeparator />

          <div className="py-1">
            <DropdownMenuItem
              onClick={logout}
              className="cursor-pointer text-red-600 dark:text-red-400 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Se déconnecter
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <AccountSheet open={accountSheetOpen} onOpenChange={setAccountSheetOpen} />
    </>
  )
}
