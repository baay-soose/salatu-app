import { useState } from 'react'
import { ChevronDown, LogOut, UserCog } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { avatarColorClass, getInitials } from '@/lib/avatarUtils'
import { AccountSheet } from './AccountSheet'

export function UserMenu() {
  const { user, logout } = useAuth()
  const [accountSheetOpen, setAccountSheetOpen] = useState(false)

  if (!user) return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-emerald-50 transition-colors group">
            <Avatar className="w-7 h-7">
              <AvatarFallback className={`text-xs font-medium ${avatarColorClass(user.id)}`}>
                {getInitials(user.full_name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium text-emerald-900 max-w-[120px] truncate hidden sm:inline">
              {user.full_name}
            </span>
            <ChevronDown className="w-4 h-4 text-emerald-700 group-hover:text-emerald-800" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-64">
          {/* User header */}
          <div className="px-3 py-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className={`font-medium ${avatarColorClass(user.id)}`}>
                  {getInitials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 truncate">{user.full_name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
          </div>

          <div className="py-1">
            <DropdownMenuItem
              onClick={() => setAccountSheetOpen(true)}
              className="cursor-pointer"
            >
              <UserCog className="w-4 h-4 mr-2 text-slate-600" />
              Mon compte
            </DropdownMenuItem>
          </div>

          <DropdownMenuSeparator />

          <div className="py-1">
            <DropdownMenuItem
              onClick={logout}
              className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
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
