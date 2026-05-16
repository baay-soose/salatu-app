import type { LucideIcon } from 'lucide-react'
import { ChevronRight } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface CountTriggerProps {
  icon: LucideIcon
  label: string
  count: number
  description: string
  onClick: () => void
  className?: string
}

export function CountTrigger({ icon: Icon, label, count: _count, description, onClick, className }: CountTriggerProps) {
  return (
    <button type="button" onClick={onClick} className={`w-full text-left ${className ?? ''}`}>
      <Card className="cursor-pointer transition-colors hover:border-emerald-300 hover:bg-emerald-50/30">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
              <Icon className="h-5 w-5 text-emerald-700" />
            </div>
            <div>
              <p className="font-medium text-foreground">{label}</p>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </CardContent>
      </Card>
    </button>
  )
}
