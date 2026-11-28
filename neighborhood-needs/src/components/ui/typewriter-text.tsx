import { useEffect, useState } from 'react'

export interface TypewriterProps {
  text: string | string[]
  speed?: number
  cursor?: string
  loop?: boolean
  deleteSpeed?: number
  delay?: number
  className?: string
  /** Typing waits until this is true (for example, once the text scrolls into view). */
  start?: boolean
}

/** Types its text one letter at a time, optionally deleting and cycling through several lines (from HextaUI). */
export function Typewriter({
  text,
  speed = 100,
  cursor = '|',
  loop = false,
  deleteSpeed = 50,
  delay = 1500,
  className,
  start = true,
}: TypewriterProps) {
  const [displayText, setDisplayText] = useState('')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [textArrayIndex, setTextArrayIndex] = useState(0)

  const textArray = Array.isArray(text) ? text : [text]
  const currentText = textArray[textArrayIndex] || ''

  useEffect(() => {
    if (!currentText || !start) return
    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          if (currentIndex < currentText.length) {
            setDisplayText((prev) => prev + currentText[currentIndex])
            setCurrentIndex((prev) => prev + 1)
          } else if (loop) {
            setTimeout(() => setIsDeleting(true), delay)
          }
        } else if (displayText.length > 0) {
          setDisplayText((prev) => prev.slice(0, -1))
        } else {
          setIsDeleting(false)
          setCurrentIndex(0)
          setTextArrayIndex((prev) => (prev + 1) % textArray.length)
        }
      },
      isDeleting ? deleteSpeed : speed,
    )
    return () => clearTimeout(timeout)
  }, [currentIndex, isDeleting, currentText, loop, speed, deleteSpeed, delay, displayText, textArray.length, start])

  return (
    <span className={className}>
      {displayText}
      <span className="animate-pulse">{cursor}</span>
    </span>
  )
}
