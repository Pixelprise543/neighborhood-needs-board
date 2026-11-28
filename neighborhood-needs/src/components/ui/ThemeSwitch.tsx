import { useEffect, useState } from 'react'
import { Moon as MoonIcon, Sun as SunIcon } from 'lucide-react'
import { ExpandableTabs } from './expandable-tabs'
import { getStoredTheme, setTheme, type Theme } from '../../lib/theme'

export function ThemeSwitch({ className = "" }: { className?: string }) {
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme())
  useEffect(() => {
    const sync = () => setThemeState((document.documentElement.dataset.theme as Theme) || getStoredTheme())
    const obs = new MutationObserver(sync)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  // The animated pill: the chosen theme opens to show its name, the other stays an icon.
  return (
    <ExpandableTabs
      tabs={[{ title: 'Light', icon: SunIcon }, { title: 'Dark', icon: MoonIcon }]}
      selected={theme === 'light' ? 0 : 1}
      onChange={(index) => {
        if (index === 0) { setTheme('light'); setThemeState('light') }
        if (index === 1) { setTheme('dark'); setThemeState('dark') }
      }}
      activeColor="!bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
      className={`theme-tabs ${className} !flex-nowrap shrink-0 !gap-0.5 !rounded-full !border-[var(--color-border-strong)] !bg-[var(--color-bg)] !p-1 !shadow-none`}
    />
  )
}
