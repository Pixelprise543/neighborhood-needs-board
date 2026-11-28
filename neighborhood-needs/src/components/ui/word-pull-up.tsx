import { motion, useReducedMotion, type Variants } from 'framer-motion'
import { cn } from '@/lib/utils'

interface WordPullUpProps {
  words: string
  delayMultiple?: number
  wrapperFramerProps?: Variants
  framerProps?: Variants
  className?: string
  id?: string
}

/** A heading whose words rise into place one after another on load (from Magic UI). Still under reduced motion. */
function WordPullUp({
  words,
  wrapperFramerProps = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.2 } },
  },
  framerProps = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 },
  },
  className,
  id,
}: WordPullUpProps) {
  const reduce = useReducedMotion()
  return (
    <motion.h1
      id={id}
      variants={wrapperFramerProps}
      initial={reduce ? false : 'hidden'}
      animate="show"
      aria-label={words}
      className={cn('font-display text-center text-4xl font-bold leading-[5rem] tracking-[-0.02em] drop-shadow-sm', className)}
    >
      {words.split(' ').map((word, i) => (
        <motion.span key={i} variants={framerProps} aria-hidden="true" style={{ display: 'inline-block', paddingRight: '0.22em' }}>
          {word === '' ? <span>&nbsp;</span> : word}
        </motion.span>
      ))}
    </motion.h1>
  )
}

export { WordPullUp }
