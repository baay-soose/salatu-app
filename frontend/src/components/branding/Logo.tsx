interface Props {
  size?: number
  showText?: boolean
  className?: string
}

export function Logo({ size = 38, showText = true, className }: Props) {
  return (
    <div className={`flex items-center gap-2 ${className ?? ''}`}>
      <img
        src="/logo-128.png"
        alt="Niyya"
        width={size}
        height={size}
        className="rounded-[20%]"
      />
      {showText && (
        <span className="font-bold text-emerald-700 text-xl select-none">Niyya</span>
      )}
    </div>
  )
}
