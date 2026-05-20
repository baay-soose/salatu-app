interface Props {
  size?: number
  showText?: boolean
  className?: string
}

export function Logo({ size = 36, showText = true, className }: Props) {
  return (
    <div className={`flex items-center gap-2 ${className ?? ''}`}>
      <div
        className="rounded-[22%] overflow-hidden shrink-0"
        style={{ width: size, height: size }}
      >
        <img
          src="/logo-128.png"
          alt="Niyya"
          width={size}
          height={size}
          className="block w-full h-full object-cover"
        />
      </div>
      {showText && (
        <span className="font-bold text-emerald-700 text-xl select-none">Niyya</span>
      )}
    </div>
  )
}
