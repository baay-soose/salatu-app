interface Props {
  className?: string
}

export function MosqueSilhouette({ className }: Props) {
  return (
    <svg
      viewBox="0 0 800 160"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* ── Petite mosquée gauche ── */}
      {/* Mini-minaret gauche */}
      <rect x="28" y="82" width="8" height="78" rx="2" />
      <path d="M24,82 A4,6 0 0 1 40,82 Z" />
      <rect x="30" y="72" width="4" height="12" />
      {/* Corps + dôme */}
      <rect x="45" y="110" width="82" height="50" />
      <path d="M45,110 A41,36 0 0 1 127,110 Z" />
      {/* Mini-minaret droit */}
      <rect x="136" y="82" width="8" height="78" rx="2" />
      <path d="M132,82 A4,6 0 0 1 148,82 Z" />
      <rect x="138" y="72" width="4" height="12" />

      {/* ── Grand minaret gauche ── */}
      <rect x="198" y="22" width="18" height="138" rx="3" />
      <rect x="194" y="18" width="26" height="8" rx="2" />
      <path d="M194,18 A13,10 0 0 1 220,18 Z" />
      <rect x="205" y="4" width="4" height="16" rx="2" />
      <ellipse cx="207" cy="4" rx="5" ry="4" />

      {/* ── Mosquée centrale ── */}
      {/* Mini-minaret flanquant gauche */}
      <rect x="254" y="52" width="12" height="108" rx="2" />
      <path d="M250,52 A6,8 0 0 1 270,52 Z" />
      <rect x="258" y="42" width="4" height="12" />
      {/* Mini-minaret flanquant droit */}
      <rect x="534" y="52" width="12" height="108" rx="2" />
      <path d="M530,52 A6,8 0 0 1 550,52 Z" />
      <rect x="538" y="42" width="4" height="12" />
      {/* Corps principal */}
      <rect x="268" y="84" width="264" height="76" />
      {/* Grand dôme */}
      <path d="M268,84 A132,88 0 0 1 532,84 Z" />
      {/* Pinnacle + petit dôme */}
      <rect x="397" y="0" width="6" height="26" rx="3" />
      <ellipse cx="400" cy="26" rx="8" ry="6" />

      {/* ── Grand minaret droit ── */}
      <rect x="584" y="22" width="18" height="138" rx="3" />
      <rect x="580" y="18" width="26" height="8" rx="2" />
      <path d="M580,18 A13,10 0 0 1 606,18 Z" />
      <rect x="591" y="4" width="4" height="16" rx="2" />
      <ellipse cx="593" cy="4" rx="5" ry="4" />

      {/* ── Petite mosquée droite ── */}
      {/* Mini-minaret gauche */}
      <rect x="644" y="82" width="8" height="78" rx="2" />
      <path d="M640,82 A4,6 0 0 1 656,82 Z" />
      <rect x="646" y="72" width="4" height="12" />
      {/* Corps + dôme */}
      <rect x="673" y="110" width="82" height="50" />
      <path d="M673,110 A41,36 0 0 1 755,110 Z" />
      {/* Mini-minaret droit */}
      <rect x="764" y="82" width="8" height="78" rx="2" />
      <path d="M760,82 A4,6 0 0 1 776,82 Z" />
      <rect x="766" y="72" width="4" height="12" />
    </svg>
  )
}
