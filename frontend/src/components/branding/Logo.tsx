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
        <rect width="256" height="256" rx="56" fill="#047857" />
        <g
          transform="translate(64,64) scale(5.33)"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path d="M7 20h10" />
          <path d="M10 20c5.5-2.5 .8-6.4 3-10" />
          <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
          <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
        </g>
      </svg>

      {showText && (
        <span className="font-bold text-emerald-700 text-xl select-none">Niyya</span>
      )}
    </div>
  )
}
