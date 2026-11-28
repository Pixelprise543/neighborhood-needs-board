import { useEffect, useState } from 'react'
import { TopographyBackground } from './backgrounds-topography'
import { getStoredTheme, type Theme } from '../../lib/theme'

function readVar(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

export function TopographyBackdrop({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(() => getStoredTheme())
  const [line, setLine] = useState('rgba(56, 189, 248, 0.16)')
  const [overlay, setOverlay] = useState('radial-gradient(ellipse 80% 60% at 50% 0%,rgba(7,19,29,0.24),rgba(7,19,29,0.68) 55%,rgba(7,19,29,0.9))')

  useEffect(() => {
    const sync = () => {
      const t = (document.documentElement.dataset.theme as Theme) || getStoredTheme()
      setTheme(t)
      setLine(readVar('--topo-line', t === 'dark' ? 'rgba(56,189,248,0.16)' : 'rgba(2,132,199,0.13)'))
      const a = readVar('--topo-overlay-a', 'rgba(7,19,29,0.24)')
      const b = readVar('--topo-overlay-b', 'rgba(7,19,29,0.68)')
      const c = readVar('--topo-overlay-c', 'rgba(7,19,29,0.9)')
      setOverlay(`radial-gradient(ellipse 80% 60% at 50% 0%,${a},${b} 55%,${c})`)
    }
    sync()
    const obs = new MutationObserver(sync)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])

  return (
    <div className={`fixed inset-0 -z-10 bg-[var(--color-bg)] ${className}`} aria-hidden="true">
      <TopographyBackground
        key={theme}
        className="size-full"
        lineColor={line}
        levels={14}
        speed={0.55}
        scale={1.1}
        peak={0.7}
      />
      <div className="absolute inset-0" style={{ background: overlay }} />
    </div>
  )
}