interface QuranStatsBlockProps {
  juzTotal: number
  juzReserved: number
  juzCompleted: number
  khatmRepetitions: number
}

export function QuranStatsBlock({
  juzTotal,
  juzReserved,
  juzCompleted,
  khatmRepetitions,
}: QuranStatsBlockProps) {
  const free = juzTotal - juzReserved
  const pct = juzTotal > 0 ? Math.round((juzCompleted / juzTotal) * 100) : 0

  return (
    <div className="rounded-xl border bg-muted/30 p-4">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-2xl font-bold text-primary">{juzCompleted}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">complétés</p>
        </div>
        <div>
          <p className="text-2xl font-bold">{juzReserved}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">réservés</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-muted-foreground">{free}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">libres</p>
        </div>
      </div>
      <div className="mt-3 border-t pt-2 text-center text-xs text-muted-foreground">
        {juzCompleted}/{juzTotal} juz · {pct}%
        {khatmRepetitions > 1 && ` · ${khatmRepetitions} khatms`}
      </div>
    </div>
  )
}
