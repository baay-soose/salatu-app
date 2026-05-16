export function JuzLegend() {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-border bg-white" />
          Libre
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-primary ring-1 ring-primary bg-primary/15" />
          Sélectionné
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-primary/50 bg-primary/20" />
          Le mien
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-primary bg-primary" />
          Complété
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-border bg-muted opacity-60" />
          Autre membre
        </span>
      </div>
      <p className="text-xs italic text-muted-foreground">
        Cliquez sur un juz libre pour le sélectionner, sur un juz pris pour le marquer complété,
        ou sur un juz complété pour l'annuler / le libérer.
      </p>
    </div>
  )
}
