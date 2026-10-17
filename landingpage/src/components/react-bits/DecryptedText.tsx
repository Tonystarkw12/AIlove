import { useEffect, useState, useRef } from 'react'

interface DecryptedTextProps {
  text: string
  speed?: number
  maxIterations?: number
  className?: string
  encryptedClassName?: string
  sequential?: boolean
}

const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+'

export function DecryptedText({
  text,
  speed = 45,
  maxIterations = 10,
  className = '',
  sequential = true,
}: DecryptedTextProps) {
  const [displayText, setDisplayText] = useState(text)
  const isScrambling = useRef(false)

  const triggerAnimation = () => {
    if (isScrambling.current) return
    isScrambling.current = true

    let iteration = 0
    const textLength = text.length

    const interval = setInterval(() => {
      setDisplayText(() => {
        return text
          .split('')
          .map((char, index) => {
            if (char === ' ') return ' '
            if (sequential) {
              if (index < iteration) {
                return text[index]
              }
            } else {
              if (iteration >= maxIterations) {
                return text[index]
              }
            }
            return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)]
          })
          .join('')
      })

      iteration += 1

      if (iteration > (sequential ? textLength : maxIterations)) {
        clearInterval(interval)
        setDisplayText(text)
        isScrambling.current = false
      }
    }, speed)
  }

  useEffect(() => {
    triggerAnimation()
  }, [text])

  return (
    <span
      className={`inline-block cursor-pointer select-none ${className}`}
      onMouseEnter={() => triggerAnimation()}
    >
      {displayText}
    </span>
  )
}
