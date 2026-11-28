import React, { useRef } from 'react'
import { useReducedMotion, useScroll, useTransform, motion, type MotionValue } from 'framer-motion'

/**
 * A title over a device-framed card that starts tilted back and lifts flat as you scroll past it.
 * Adapted from the Aceternity "container scroll" component: the frame takes the app's theme tokens,
 * and under reduced motion the card stands flat and still.
 */
export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode
  children: React.ReactNode
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: containerRef })
  const reduce = useReducedMotion()
  const [isMobile, setIsMobile] = React.useState(false)

  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const rotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [20, 0])
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : isMobile ? [0.7, 0.9] : [1.05, 1])
  const translate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -8])

  return (
    // Two screens tall with the stage pinned: the first screen shows the card tilted back, scrolling one
    // screen lifts it flat, and the page can stop at both (scroll-snap marks on the outer box and the half).
    <div className="container-scroll relative h-[200svh]" ref={containerRef}>
      <span className="container-scroll__half" aria-hidden="true" />
      <div className="sticky top-0 flex h-svh w-full flex-col px-2 pb-6 pt-[calc(72px+clamp(16px,4svh,48px))] md:px-20" style={{ perspective: '1000px' }}>
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} translate={translate} scale={scale}>
          {children}
        </Card>
      </div>
    </div>
  )
}

export const Header = ({ translate, titleComponent }: { translate: MotionValue<number>; titleComponent: React.ReactNode }) => (
  <motion.div style={{ translateY: translate }} className="mx-auto max-w-5xl shrink-0 text-center">
    {titleComponent}
  </motion.div>
)

export const Card = ({
  rotate,
  scale,
  children,
}: {
  rotate: MotionValue<number>
  scale: MotionValue<number>
  translate: MotionValue<number>
  children: React.ReactNode
}) => (
  <motion.div
    style={{
      rotateX: rotate,
      scale,
      boxShadow: '0 9px 20px #0000002e, 0 37px 37px #00000026, 0 84px 50px #00000017, 0 149px 60px #00000008',
    }}
    className="mx-auto mt-[clamp(16px,4svh,40px)] min-h-[200px] w-full max-w-5xl flex-1 md:max-h-[40rem] rounded-[30px] border-4 border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] p-2 md:p-4"
  >
    <div className="h-full w-full overflow-hidden rounded-2xl bg-[var(--color-surface)] md:rounded-2xl">
      {children}
    </div>
  </motion.div>
)
