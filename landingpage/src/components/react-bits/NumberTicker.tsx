import { useEffect, useRef, useState } from 'react'

interface NumberTickerProps {
  value: number
  direction?: 'up' | 'down'
  delay?: number
  className?: string
  decimalPlaces?: number
  suffix?: string
  prefix?: string
}

export function NumberTicker({
  value,
  direction = 'up',
  delay = 0,
  className = '',
  decimalPlaces = 0,
  suffix = '',
  prefix = '',
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [displayValue, setDisplayValue] = useState(direction === 'down' ? value : 0)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true

          setTimeout(() => {
            const startTime = performance.now()
            const duration = 1800 // 1.8 seconds

            const updateNumber = (currentTime: number) => {
              const elapsed = currentTime - startTime
              const progress = Math.min(elapsed / duration, 1)

              // easeOutExpo
              const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
              const currentVal =
                direction === 'down'
                  ? value - easeProgress * value
                  : easeProgress * value

              setDisplayValue(currentVal)

              if (progress < 1) {
                requestAnimationFrame(updateNumber)
              } else {
                setDisplayValue(value)
              }
            }

            requestAnimationFrame(updateNumber)
          }, delay * 1000)
        }
      },
      { threshold: 0.2 }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [value, direction, delay])

  const formatted = displayValue.toLocaleString(undefined, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  })

  return (
    <span ref={ref} className={`inline-block tabular-nums font-bold ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
