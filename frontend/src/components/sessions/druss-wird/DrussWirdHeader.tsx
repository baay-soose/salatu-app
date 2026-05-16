import { Card, CardContent } from '@/components/ui/card'
import { getArabicForDhikr } from '@/lib/sessionPresets'
import type { PrayerSessionDetail } from '@/api/types'

interface DrussWirdHeaderProps {
  session: PrayerSessionDetail
}

export function DrussWirdHeader({ session }: DrussWirdHeaderProps) {
  const isWird = session.session_type === 'wird'
  const contentLabel = isWird ? 'Dhikr' : 'Khassida'
  const arabicText = isWird ? getArabicForDhikr(session.content_name) : null

  return (
    <Card className="overflow-hidden border-emerald-100 bg-gradient-to-br from-emerald-50/50 to-white">
      <CardContent className="space-y-3 py-8 text-center md:py-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600">
          {contentLabel}
        </p>
        <h2 className="text-2xl font-semibold text-emerald-900 md:text-3xl">
          {session.content_name}
        </h2>
        {arabicText && (
          <p
            lang="ar"
            dir="rtl"
            className="pt-2 font-arabic text-4xl leading-relaxed text-emerald-700 md:text-5xl"
          >
            {arabicText}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
