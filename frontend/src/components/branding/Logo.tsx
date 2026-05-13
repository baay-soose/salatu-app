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

        {/* Éléments blancs : mosquée stylisée */}
        <g fill="white">
          {/* Croissant (ouverture à droite, centre 128,55) */}
          <path d="M 134 47 A 10 10 0 1 0 134 63 A 8 8 0 1 1 134 47 Z" />

          {/* Pinacle */}
          <rect x="124" y="65" width="8" height="25" rx="4" />

          {/* Minaret gauche */}
          <circle cx="53" cy="95" r="10" />
          <rect x="46" y="105" width="14" height="103" rx="3" />

          {/* Minaret droit */}
          <circle cx="203" cy="95" r="10" />
          <rect x="196" y="105" width="14" height="103" rx="3" />

          {/* Dôme bulbeux */}
          <path d="M 78 148 C 58 118 64 90 128 88 C 192 90 198 118 178 148 Z" />

          {/* Base / portique */}
          <rect x="76" y="148" width="104" height="60" rx="2" />
        </g>

        {/* Arche d'entrée découpée (couleur fond) */}
        <path
          d="M 108 208 L 108 180 Q 108 163 128 163 Q 148 163 148 180 L 148 208 Z"
          fill="#047857"
        />
      </svg>

      {showText && (
        <span className="font-bold text-emerald-700 text-xl select-none">Niyya</span>
      )}
    </div>
  )
}
