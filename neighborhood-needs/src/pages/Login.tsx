import { useCallback, useEffect, useRef, useState } from 'react'
import { LoginForm } from '../components/auth/LoginForm'
import { useAuth, enableDemoMode } from '../hooks/useAuth'
import { NeighborhoodPulse, type PulseStage } from '../components/ui/NeighborhoodPulse'
import { DEMO_NEEDS } from '../lib/demoData'
import { useTasteKit } from '../lib/tasteKit'
import { ContainerScroll } from '../components/ui/container-scroll-animation'
import { Typewriter } from '../components/ui/typewriter-text'
import { WordPullUp } from '../components/ui/word-pull-up'
import { LogoMark } from '../components/ui/Logo'
import { ThemeSwitch } from '../components/ui/ThemeSwitch'
import { TopographyBackdrop } from '../components/ui/TopographyBackdrop'

/*
  tasteskill 2.5.1 deal (plan line 2), built exactly as dealt:
  kind software · hero centred · palette mint-pink-accounts recoloured to the app's sky blue at the client's request
  (off-white ground, one sky-blue accent shared with the signed-in app) · type geist ·
  radius round (a consumer app) · lit ground sky behind the hero window · nav-centre (nav-cards was
  dealt, but the page has no photographs for its picture cards, so it was dealt again without them) ·
  footer-dark · close-type · rhythm space · buttons arrow · mark initial · moment letters-assemble
  (the privacy statement) · no shader effect.
*/

const ARROW = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path className="m-arrow__stem" d="M1 6h8" /><path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" /></svg>
)

const KIND: Record<string, string> = { ride: 'Ride', tech_help: 'Tech help', tool_lending: 'Tool lending', errand: 'Errand', childcare: 'Childcare', cooking: 'Cooking', other: 'Other' }
const URGENCY: Record<string, string> = { low: 'Low urgency', medium: 'Medium urgency', high: 'High urgency', emergency: 'Emergency' }
const initials = (name: string) => name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2)

const PAGE_CSS = `
html[data-type] { background: var(--bg); }
html[data-type] body { background: transparent; color: var(--ink); }
/* dark theme: the lit sky ground and the drawn UI follow the app's dark tokens */
html[data-theme="dark"][data-ground="sky"] { --ground-bg: #132330; --ground-surface: #1a2c3a; --ground-ink: #e6edf2; --ground-muted: #9fb0bd; --ground-accent: #38bdf8; }
html[data-theme="dark"] .ui { --fx-bg: #151718; --fx-surface: #1c1f21; --fx-ink: #f3f4f4; --fx-muted: #a3a8ab; --fx-accent: #38bdf8; }
#root { display: contents; }
.hero--centred .hero__lead, #privacy .nb-statement__sub { color: var(--ink); }
.nb-statement { display: grid; margin: 0; font-family: var(--font-display); font-weight: var(--display-weight); font-size: clamp(56px, 9vw, 168px); line-height: 0.98; letter-spacing: -0.04em; color: var(--ink); max-width: 13ch; }
.nb-statement > span { grid-area: 1 / 1; }
.nb-statement__ghost { visibility: hidden; }
.nb-statement__type .animate-pulse { color: var(--action); font-weight: 400; margin-left: 0.02em; }
.nb-statement__sub { margin-top: var(--s-6); max-width: 52ch; font-size: var(--t-lead); line-height: 1.5; }
@media (max-width: 639px) { .nb-statement { font-size: clamp(44px, 14vw, 88px); } }
/* the hero: the title over the board, which lifts from tilted to flat as you scroll */
main > section.nb-hero { position: relative; height: auto; padding: 0; }
.container-scroll { scroll-snap-align: start; }
.container-scroll__half { position: absolute; top: 100svh; left: 0; width: 1px; height: 1px; scroll-snap-align: start; }
.nb-hero__c { display: grid; justify-items: center; gap: var(--s-4); max-width: 880px; margin: 0 auto; }
.nb-hero__c h1 { font: 700 clamp(40px, 4.6vw + 8px, 76px)/1.02 var(--font-display); letter-spacing: var(--display-tracking-xl); margin: 0; max-width: 16ch; }
.nb-hero__c .hero__lead { max-width: 52ch; font-size: var(--t-lead); line-height: 1.5; color: var(--ink); margin: 0; }
.nb-hero__c .btn-row { justify-content: center; margin-top: var(--s-3); }
.nb-win--card { height: 100%; border: 0; border-radius: 0; box-shadow: none; }
.nb-win--card .nb-win__body { min-height: 0; height: 100%; }
/* each screen settles into place when you stop scrolling near it */
html[data-type] { scroll-snap-type: y mandatory; }
main > section, footer.closing { scroll-snap-align: start; }
@media (max-width: 439px) { .nav__bar .nav__logo .nb-name { display: none; } }
@media (min-width: 480px) and (max-width: 1023px) { .nav:not(.is-open) .nav__actions > .nb-theme { display: flex; } }

/* the hero window: the board's list beside the open request, in the kit's ui tokens */
.nb-win { display: grid; grid-template-rows: auto 1fr; text-align: left; }
.nb-win__bar { display: flex; align-items: center; gap: 12px; height: 44px; padding: 0 16px; border-bottom: 1px solid var(--u-line); font-size: 13px; color: var(--u-muted); }
.nb-win__bar b { color: var(--u-ink); font-weight: 500; }
.nb-win__bar .sp { flex: 1; }
.nb-win__body { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); min-height: 420px; }
.nb-list { list-style: none; margin: 0; padding: 8px; border-right: 1px solid var(--u-line); display: grid; align-content: start; gap: 2px; }
.nb-row { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; gap: 2px 10px; padding: 10px; border-radius: 10px; font-size: 13px; }
.nb-row.is-on { background: var(--u-surface-2, rgb(0 0 0 / .045)); }
.nb-row .ui-avatar { grid-column: 1; grid-row: 1 / span 2; }
.nb-row b { grid-column: 2; grid-row: 1; } .nb-row em { grid-column: 3; grid-row: 1; }
.nb-row b { font-weight: 500; color: var(--u-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nb-row > span:not(.ui-avatar) { grid-column: 2 / -1; grid-row: 2; color: var(--u-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nb-row em { font-style: normal; color: var(--u-muted); font-variant-numeric: tabular-nums; }
.nb-open { padding: 18px 20px; display: grid; align-content: start; gap: 10px; font-size: 14px; color: var(--u-ink); }
.nb-open h3 { margin: 0; font: 500 18px/1.3 var(--font-text); letter-spacing: -0.01em; }
.nb-open__meta { color: var(--u-muted); font-size: 13px; }
.nb-open p { margin: 0; line-height: 1.5; }
.nb-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.nb-chip { height: 26px; padding: 0 10px; border-radius: 99px; display: inline-flex; align-items: center; font-size: 13px; background: var(--u-surface-2, rgb(0 0 0 / .05)); color: var(--u-ink); }
.nb-chip--accent { background: color-mix(in oklch, var(--action) 14%, transparent); color: var(--action); font-weight: 500; }
.nb-offer { display: grid; grid-template-columns: 32px 1fr; gap: 10px; padding: 12px; border-radius: 12px; border: 1px solid var(--u-line); }
.nb-offer b { font-weight: 500; }
.nb-offer small { display: block; color: var(--u-muted); font-size: 13px; }
.nb-acts { display: flex; gap: 8px; }
.nb-acts span { height: 32px; padding: 0 14px; border-radius: 99px; display: inline-flex; align-items: center; font-size: 13px; font-weight: 500; background: var(--action); color: var(--action-ink, #fff); }
.nb-acts span + span { background: transparent; color: var(--u-ink); box-shadow: inset 0 0 0 1px var(--u-line); }
@media (max-width: 639px) {
  .nb-win__body { grid-template-columns: minmax(0, 1fr); }
  .nb-list, .nb-win__bar .nb-win__right { display: none; }
  .nb-open { padding: 14px 16px; gap: 8px; }
  .nb-open > p { display: none; }
}

/* how it works: the steps on the left line, the live map on the split line */
.nb-steps { list-style: none; margin: var(--s-7) 0 0; padding: 0; display: grid; }
.nb-steps li { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: var(--s-4); padding: var(--s-5) 0; border-bottom: 1px solid var(--line); color: var(--ink); }
.nb-steps li:first-child { border-top: 1px solid var(--line); }
.nb-steps li b { font-weight: 500; color: var(--ink); }
.nb-steps li[aria-current="step"] b { color: var(--action); }
.nb-map { --p-h: auto; aspect-ratio: 1 / 0.86; display: grid; place-items: center; padding: var(--s-5); background: var(--ground-bg, #e3eadf); border-radius: var(--r-lg); position: relative; overflow: hidden; }
.nb-map .nb-pulse { width: 100%; aspect-ratio: 37 / 26; }
.nb-map .nb-bubble { font: 500 13px/1.3 var(--font-text); }

/* feature panels: one post as the board files it, and the chat after an offer */
.nb-post { padding: 18px 20px; display: grid; gap: 12px; font-size: 14px; }
.nb-post__text { margin: 0; line-height: 1.5; color: var(--u-ink); }
.nb-post__label { color: var(--u-muted); font-size: 13px; }

/* sign in: the form on the left line, the questions on the split line */
.signin { display: grid; gap: var(--s-5); margin-top: var(--s-7); max-width: 460px; }
#privacy { overflow: clip; }
.signin__form { display: grid; gap: var(--s-4); }
.signin__hint { margin: var(--s-2) 0 0; font-size: 14px; color: var(--muted); }
.signin__form .btn { width: 100%; }
.signin__sent { font-size: var(--t-lead); line-height: 1.5; margin: 0; }
.nb-seen { margin-top: var(--s-7); max-width: 520px; padding: 6px; }
.nb-map--setup { aspect-ratio: auto; height: 100%; min-height: 520px; }
.nb-setup { width: min(440px, 100% - 32px); padding: 22px 24px; display: grid; gap: 14px; font-size: 14px; color: var(--u-ink); }
.nb-setup h3 { margin: 0; font: 500 20px/1.3 var(--font-text); letter-spacing: -0.01em; }
.nb-field { display: grid; gap: 4px; padding: 10px 12px; border-radius: 10px; box-shadow: inset 0 0 0 1px var(--u-line); }
.nb-field span { color: var(--u-muted); font-size: 13px; }
.nb-field b { font-weight: 500; }
.nb-field .nb-muted { color: var(--u-muted); font-weight: 400; }
@media (min-width: 640px) and (max-width: 1023px) {
  #how .nb-map { aspect-ratio: auto; height: 400px; margin-top: var(--s-6); }
  #how .nb-steps li { padding: var(--s-4) 0; }
  #features .card--open .panel { --p-h: 440px; }
  #privacy .nb-seen { margin-top: var(--s-9); }
}
@media (max-width: 1023px) { .nb-map--setup { min-height: 0; padding: var(--s-6) var(--s-4); margin-top: var(--s-6); } }
`

export function LoginPage() {
  const { loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-text-muted)]">Loading...</div>
  // signed-in neighbors can come back here too: the page swaps its sign-in parts for a way back to the board
  return <Landing />
}

const STATEMENT = 'Your address stays yours'

/** The privacy statement types itself out once it scrolls into view; the full line holds its space. */
function PrivacyStatement() {
  const ref = useRef<HTMLHeadingElement>(null)
  const [seen, setSeen] = useState(false)
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [reduce])
  return (
    <h2 ref={ref} id="privacy-h" className="nb-statement" aria-label={STATEMENT}>
      <span className="nb-statement__ghost" aria-hidden="true">{STATEMENT}</span>
      <span className="nb-statement__live" aria-hidden="true">
        {reduce ? STATEMENT : <Typewriter text={STATEMENT} speed={85} cursor="|" start={seen} className="nb-statement__type" />}
      </span>
    </h2>
  )
}

function startDemo() {
  enableDemoMode()
  window.location.href = '/'
}

/** The page's main action: Try the demo for visitors, Open the board for anyone already signed in (or in the demo). */
function DemoButton({ className = '' }: { className?: string }) {
  const { user } = useAuth()
  if (user) return <a href="/" className={`btn btn--primary ${className}`}>Open the board{ARROW}</a>
  return (
    <a href="/" onClick={(e) => { e.preventDefault(); startDemo() }} className={`btn btn--primary ${className}`}>Try the demo{ARROW}</a>
  )
}

/** Where the sign-in form sits for visitors: who you are signed in as, and the way out. */
function SignedIn() {
  const { user, isDemo, signOut } = useAuth()
  if (!user) return null
  return (
    <div className="signin">
      <p className="signin__sent" role="status">
        {isDemo ? <>You are in demo mode with four sample needs.</> : <>You are signed in as <b>{user.email}</b>. You stay signed in on this device until you sign out.</>}
      </p>
      <div className="btn-row">
        <a href="/" className="btn btn--primary">Open the board{ARROW}</a>
        <button type="button" onClick={() => void signOut()} className="btn btn--secondary">{isDemo ? 'Leave demo' : 'Sign out'}</button>
      </div>
    </div>
  )
}

function Landing() {
  const { user, isDemo, signOut } = useAuth()
  const ready = useTasteKit(PAGE_CSS)
  const [stage, setStage] = useState<PulseStage>('post')
  const onStage = useCallback((s: PulseStage) => setStage(s), [])
  if (!ready) return null

  const open = DEMO_NEEDS[0]
  const rows = [...DEMO_NEEDS].sort((a, b) => (a.id === open.id ? -1 : b.id === open.id ? 1 : 0))

  return (
    <>
      <TopographyBackdrop />
      <header className="nav nav--centre">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Skip to content</a>
          <a className="nav__logo" href="#top" aria-label="Neighborhood Needs"><LogoMark size={28} /><span className="nb-name">Neighborhood Needs</span></a>
          <nav className="nav__links" aria-label="Main">
            <div className="nav__item"><a className="nav__link" href="#how">Steps</a></div>
            <div className="nav__item"><a className="nav__link" href="#privacy">Privacy</a></div>
            <div className="nav__item"><a className="nav__link" href="#features">Features</a></div>
          </nav>
          <div className="nav__actions">
            <ThemeSwitch className="nb-theme" />
            {user
              ? <button type="button" className="nav__link" onClick={() => void signOut()}>{isDemo ? 'Leave demo' : 'Sign out'}</button>
              : <a className="nav__link" href="#sign-in">Sign in</a>}
            <DemoButton />
          </div>
          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="nb-hero" aria-labelledby="hero-h">
          <ContainerScroll
            titleComponent={
              <div className="hero__c nb-hero__c">
                <WordPullUp id="hero-h" words="A help board for your neighborhood" className="drop-shadow-none" />
                <p className="hero__lead">Post a small need, like a ride or a borrowed drill, and neighbors within 2 km can offer to help. Your street address stays private until you accept.</p>
                <div className="btn-row">
                  <DemoButton />
                  {!user && <a className="btn btn--secondary" href="#sign-in">Sign in to post</a>}
                </div>
              </div>
            }
          >
            <div className="h-full" role="img" aria-label={`The board near Central Square: ${DEMO_NEEDS.length} requests, the ride to the pharmacy open with an offer from Sam L.`}>
              <div className="ui ui-panel nb-win nb-win--card" aria-hidden="true">
                <div className="nb-win__bar">
                  <span className="ui-dots"><i /><i /><i /></span>
                  <span>Needs <i>/</i> <b>Nearby</b></span>
                  <span className="sp" />
                  <span className="nb-win__right">Within 2 km of Cambridge, MA</span>
                </div>
                <div className="nb-win__body">
                  <ul className="nb-list">
                    {rows.map((n, i) => (
                      <li key={n.id} className={`nb-row ${i === 0 ? 'is-on' : ''}`}>
                        <span className="ui-avatar" data-tone={String((i % 5) + 1)}>{initials(n.poster?.display_name ?? 'N')}</span>
                        <b>{n.title}</b><em>{n.distance_km} km</em>
                        <span>{n.location_label} · {n.time_window}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="nb-open" data-ly-steps="900">
                    <h3>{open.title}</h3>
                    <div className="nb-open__meta">{open.poster?.display_name} · {open.location_label} · {open.distance_km} km</div>
                    <p>{open.description}</p>
                    <div className="nb-chips" data-step>
                      <span className="nb-chip nb-chip--accent">{KIND[open.category]}</span>
                      <span className="nb-chip">{URGENCY[open.urgency]}</span>
                      <span className="nb-chip">{open.time_window}</span>
                    </div>
                    <div className="nb-offer" data-step>
                      <span className="ui-avatar" data-tone="3">SL</span>
                      <span><b>Sam L. offered to help</b><small>0.6 km away · I can drive you at 3:30.</small></span>
                    </div>
                    <div className="nb-acts" data-step><span>Accept offer</span><span>Message</span></div>
                  </div>
                </div>
              </div>
            </div>
          </ContainerScroll>
        </section>

        <section className="section" id="how" aria-labelledby="how-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-6">
                <h2 id="how-h">How a request reaches a neighbor</h2>
                <p className="t-lead">The board shows each request to people nearby, so help comes from the next street over.</p>
                <ol className="nb-steps" aria-label="Steps">
                  {([
                    ['post', 'Post', 'Write what you need in your own words and when.'],
                    ['match', 'Match', 'Neighbors within 2 km see it and can offer to help.'],
                    ['connect', 'Connect', 'Accept an offer, then chat to sort out the details.'],
                  ] as const).map(([key, title, body]) => (
                    <li key={key} aria-current={stage === key ? 'step' : undefined}><b>{title}</b><span>{body}</span></li>
                  ))}
                </ol>
              </div>
              <div className="span-6 start-7">
                <div className="nb-map">
                  <NeighborhoodPulse titles={DEMO_NEEDS.map((n) => n.title)} onStage={onStage} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="privacy" aria-labelledby="privacy-h">
          <div className="wrap">
            <PrivacyStatement />
            <p className="nb-statement__sub">Neighbors see the area and the distance, like Near Central Square, 0.8 km. Your street address goes only to the neighbor whose offer you accept.</p>
            <div className="ui ui-panel nb-seen" role="img" aria-label="What a neighbor sees: Maya R., near Central Square, 0.8 km away, a ride to the pharmacy">
              <div className="nb-row"><span className="ui-avatar" data-tone="1" aria-hidden="true">MR</span><b>Maya R. · Ride to pharmacy</b><em>0.8 km</em><span>Near Central Square · street address hidden</span></div>
              <div className="nb-row"><span className="ui-avatar" data-tone="4" aria-hidden="true">JP</span><b>Jordan P. · Grocery pickup</b><em>1.9 km</em><span>Inman Square · street address hidden</span></div>
            </div>
          </div>
        </section>

        <section className="section" id="features" aria-labelledby="features-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="features-h">The board files posts and opens chats</h2>
            </div>
            <div className="grid">
              <article className="card card--row card--open span-6">
                <h3>Files each post by kind and urgency</h3>
                <p>Write it the way you would say it. The board files it under one of seven kinds, like rides or tool lending.</p>
                <div className="panel">
                  <div className="stage stage--fade-b"><div className="at-rise fit" style={{ ['--fit-max' as string]: '440px', ['--ax' as string]: 'max(24px, 50% - 220px)', ['--ay' as string]: '40px', ['--ay-sm' as string]: '16px' }}>
                    <div className="ui ui-panel nb-post" data-ly-steps="900" role="img" aria-label="A post about borrowing a drill, filed as tool lending, low urgency, tomorrow morning">
                      <span className="nb-post__label">New post</span>
                      <p className="nb-post__text">Need a cordless drill for about an hour to mount two shelves. Tomorrow morning works.</p>
                      <div className="nb-chips" data-step>
                        <span className="nb-chip nb-chip--accent">Tool lending</span>
                        <span className="nb-chip">Low urgency</span>
                        <span className="nb-chip">Tomorrow morning</span>
                        <span className="nb-chip">About 1 hour</span>
                      </div>
                    </div>
                  </div></div>
                </div>
              </article>
              <article className="card card--row card--open span-6">
                <h3>Opens a chat with your helper</h3>
                <p>Plan the pickup in the app's chat. A phone number on your profile is optional.</p>
                <div className="panel">
                  <div className="stage stage--fade-b"><div className="at-rise fit" style={{ ['--fit-max' as string]: '400px', ['--ax' as string]: 'max(24px, 50% - 200px)', ['--ay' as string]: '40px', ['--ay-sm' as string]: '16px' }} data-ui-loop>
                    <div className="ui ui-panel ui-chat" data-ui="chat" role="img" aria-label="Maya and Sam arranging a ride to the pharmacy">
                      <div className="ui-head"><span className="ui-avatar" data-tone="3" aria-hidden="true">SL</span><div className="ui-title">Sam L.</div><span className="ui-chat__online">0.6 km away</span><span className="ui-spacer" /></div>
                      <div className="ui-chat__body">
                        <div className="ui-chat__day">Today, 2:48 PM</div>
                        <div className="ui-msg ui-msg--me" data-chat-q><span className="ui-msg__text">Thanks for offering. Can you be outside the library at 3:30?</span></div>
                        <div className="ui-msg ui-msg--bot" data-chat-a>
                          <span className="ui-avatar ui-msg__av" data-tone="3" aria-hidden="true">SL</span>
                          <span className="ui-msg__col">
                            <span className="ui-chat__typing" aria-hidden="true"><i /><i /><i /></span>
                            <span className="ui-chat__answer">Yes. Grey Honda, I'll wait by the <b>main steps</b>.</span>
                          </span>
                        </div>
                      </div>
                      <div className="ui-chat__input"><span className="ui-chat__ph">Write a message</span><span className="ui-chat__send" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14"><path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></span></div>
                    </div>
                  </div></div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="section" id="sign-in" aria-labelledby="signin-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-6">
                <h2 id="signin-h">{user ? (isDemo ? 'Exploring the demo' : 'You are signed in') : 'Sign in to post and offer help'}</h2>
                <p className="t-lead">{user ? 'Pick up where you left off on the board.' : 'No password. We email you a one-time link, and you stay signed in on this device.'}</p>
                {user ? <SignedIn /> : <LoginForm variant="landing" />}
              </div>
              <div className="span-6 start-7">
                <div className="nb-map nb-map--setup">
                  <div className="ui ui-panel nb-setup" role="img" aria-label="The profile you set up after your first sign-in: display name, area and the kinds of help you can give">
                    <span className="nb-post__label">After your first sign-in</span>
                    <h3>Set up your profile</h3>
                    <div className="nb-field"><span>Display name</span><b>Alex D.</b></div>
                    <div className="nb-field"><span>Area</span><b>Cambridge, MA · 02139</b></div>
                    <div className="nb-field"><span>Phone</span><b className="nb-muted">Optional</b></div>
                    <div><span className="nb-post__label">I can help with</span>
                      <div className="nb-chips" style={{ marginTop: 8 }}>
                        <span className="nb-chip nb-chip--accent">Errands</span><span className="nb-chip nb-chip--accent">Tech help</span><span className="nb-chip nb-chip--accent">Cooking</span><span className="nb-chip">Rides</span><span className="nb-chip">Tool lending</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing footer--dark ground-inverse" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">{user ? 'Back to your neighborhood board' : 'See the board with four sample requests'}</h2>
              <p>{user ? 'Needs near you, sorted by when help is needed.' : 'No account needed. Nothing you do in the demo reaches a real neighbor.'}</p>
            </div>
            <DemoButton className="btn--xl btn--wide" />
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                <a className="nav__logo" href="#top"><LogoMark size={28} />Neighborhood Needs</a>
                <p className="footer__lede">A help board for neighbors, made for the CSC Winter Sparkathon.</p>
              </div>
              <div className="span-2 footer__col"><h3>Board</h3><ul><li><a href="#how">Steps</a></li><li><a href="#features">Features</a></li></ul></div>
              <div className="span-2 footer__col"><h3>Account</h3><ul><li><a href="#sign-in">Sign in</a></li><li><a href="#privacy">Privacy</a></li></ul></div>
              <div className="span-2 footer__col"><h3>Code</h3><ul><li><a href="https://github.com/Pixelprise543/neighborhood-needs-board">Source code</a></li><li><a href="https://github.com/Pixelprise543/neighborhood-needs-board/blob/main/LICENSE">MIT licence</a></li></ul></div>
            </div>
            <div className="footer__legal">
              <span>&copy; 2026 Neighborhood Needs</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
