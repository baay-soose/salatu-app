interface Props {
  size?: number
  showText?: boolean
  className?: string
}

export function Logo({ size = 36, showText = true, className }: Props) {
  return (
    <div className={`flex items-center gap-2 ${className ?? ''}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        width={size}
        height={size}
        aria-label="Logo Niyya"
        role="img"
      >
        {/* Fond carré arrondi émeraude */}
        <rect width="256" height="256" rx="56" fill="#047857" />

        <g fill="white">
          {/* Croissant centré */}
          <path d="M 128 36 A 10 10 0 1 0 128 52 A 8 8 0 1 1 128 36 Z" />

          {/* Pinacle */}
          <rect x="124" y="52" width="8" height="22" rx="4" />

          {/* Minaret gauche */}
          <circle cx="38" cy="68" r="11" />
          <rect x="32" y="79" width="12" height="123" rx="3" />

          {/* Minaret droit */}
          <circle cx="218" cy="68" r="11" />
          <rect x="212" y="79" width="12" height="123" rx="3" />

          {/* Dôme bulbeux (onion shape) — déborde en largeur pour l'effet bombé */}
          <path d="M 90 152 C 68 150 56 118 72 96 C 86 78 106 72 128 70 C 150 72 170 78 184 96 C 200 118 188 150 166 152 Z" />

          {/* Base / portique */}
          <rect x="88" y="152" width="80" height="50" rx="2" />
        </g>

        {/* Arche d'entrée découpée */}
        <path
          d="M 108 202 L 108 176 Q 108 160 128 160 Q 148 160 148 176 L 148 202 Z"
          fill="#047857"
        />
      </svg>

      {showText && (
        <span className="font-bold text-emerald-700 text-xl select-none">Niyya</span>
      )}
    </div>
  )
}
