/**
 * The Neighborhood Needs mark: a house in the accent with an N drawn in one stroke inside it,
 * the way a street sign sets a letter. Reads as "a home" first and as the name second.
 */
export const HOUSE_PATH = 'M16 4.5 28 14v12.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V14Z'
export const N_PATH = 'M11.25 24.5v-9l9.5 9v-9'

export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={HOUSE_PATH} fill="var(--color-primary)" stroke="var(--color-primary)" strokeWidth="3" strokeLinejoin="round" />
      <path d={N_PATH} fill="none" stroke="var(--color-primary-ink)" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ showName = true, nameClass = '' }: { showName?: boolean; nameClass?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      {showName && (
        <span className={`text-[20px] font-medium leading-none tracking-[-0.03em] ${nameClass}`}>
          Neighborhood<span className="text-[var(--color-text-muted)]"> Needs</span>
        </span>
      )}
    </span>
  )
}
