interface ShinyTextProps {
  text: string
  disabled?: boolean
  speed?: number
  className?: string
}

export function ShinyText({
  text,
  disabled = false,
  speed = 4,
  className = '',
}: ShinyTextProps) {
  const animationDuration = `${speed}s`

  return (
    <span
      className={`inline-block bg-clip-text text-transparent ${
        disabled
          ? 'text-white/60'
          : 'bg-gradient-to-r from-white/40 via-white to-white/40 bg-[length:200%_100%] animate-[shimmer_linear_infinite]'
      } ${className}`}
      style={{
        animationDuration: disabled ? 'none' : animationDuration,
      }}
    >
      {text}
    </span>
  )
}
