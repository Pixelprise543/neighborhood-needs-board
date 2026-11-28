import { useEffect, useState } from 'react'

// Loads the taste-skill kit (public/taste) for the landing page only, and takes it away again when the
// page unmounts, so the signed-in app keeps its own styles. The kit's CSS is unlayered, so it wins over
// the app's Tailwind layers while the landing page is open.

const BASE = '/taste/'
const FONTS = 'https://fonts.googleapis.com/css2?family=Geist:wght@400..600&family=Geist+Mono:wght@400..500&display=swap'
const STYLES = [FONTS, 'system.css', 'ui/cards.css', 'motion/motion.css', 'backgrounds/backgrounds.css', 'layout/layout.css', 'ui/base.css', 'ui/window/fragment.css', 'ui/chat/fragment.css']
const SCRIPTS = ['system.js', 'motion/motion.js', 'layout/layout.js']

const HTML_ATTRS: Record<string, string> = {
  lang: 'en',
  'data-type': 'software',
  'data-radius': 'round',
  'data-ground': 'sage',
  'data-buttons': 'arrow',
  'data-motion': '',
}

const METAS: Record<string, string> = {
  'page-type': 'software',
  'site-kind': 'software',
  description: 'Neighborhood Needs is a help board for your neighborhood: post a small need, like a ride or a borrowed drill, and neighbors within 2 km can offer to help.',
  'og:title': 'Neighborhood Needs: a help board for your neighborhood',
  'og:description': 'Post a ride, an errand or a tool to borrow. Neighbors within 2 km can offer to help, and your street address stays private until you accept.',
  'og:type': 'website',
  'og:image': '/icon-512.png',
  'twitter:card': 'summary_large_image',
}

const PALETTE = `:root {
  --p-bg: #f8f8f8; --p-surface: #eeeeee; --p-ink: #0a0a0a; --p-muted: #6a6a6a;
  --p-accent: #1f6b3a; --p-accent-ink: #ffffff; --p-action: #1f6b3a; --p-action-ink: #ffffff;
  --p-inv-bg: #0a0a0a; --p-inv-surface: #171717; --p-inv-ink: #f8f8f8; --p-inv-muted: #939393;
  --p-inv-accent: #1f6b3a; --p-inv-accent-ink: #ffffff; --p-inv-action: #1f6b3a; --p-inv-action-ink: #ffffff;
  --font-display: "Geist", system-ui, sans-serif;
  --font-text: "Geist", system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 500;
  --display-tracking: -0.035em;
  --display-tracking-xl: -0.045em;
}`

function addLink(href: string) {
  return new Promise<HTMLLinkElement>((resolve) => {
    const el = document.createElement('link')
    el.rel = 'stylesheet'
    el.href = href.startsWith('http') ? href : BASE + href
    el.dataset.tasteKit = ''
    el.onload = () => resolve(el)
    el.onerror = () => resolve(el)
    document.head.appendChild(el)
  })
}

/** Returns true once the kit's styles have loaded; scripts start after the page has rendered. */
export function useTasteKit(pageCss: string) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const before: Record<string, string | null> = {}
    for (const [k, v] of Object.entries(HTML_ATTRS)) { before[k] = root.getAttribute(k); root.setAttribute(k, v) }
    const theme = root.getAttribute('data-theme')
    root.removeAttribute('data-theme')
    const colorScheme = root.style.colorScheme
    root.style.colorScheme = 'light'
    const oldTitle = document.title
    document.title = 'Neighborhood Needs: a help board for your neighborhood'

    const added: Element[] = []
    for (const [name, content] of Object.entries(METAS)) {
      const attr = name.startsWith('og:') ? 'property' : 'name'
      const el = document.createElement('meta')
      el.setAttribute(attr, name)
      el.content = content
      el.dataset.tasteKit = ''
      document.head.appendChild(el)
      added.push(el)
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    const oldThemeColor = themeMeta?.getAttribute('content') ?? null
    themeMeta?.setAttribute('content', '#f8f8f8')

    let cancelled = false
    void Promise.all(STYLES.map(addLink)).then((links) => {
      added.push(...links)
      // the palette and the page's own CSS after the kit's links, as start.mjs prints them
      for (const css of [PALETTE, pageCss]) {
        const style = document.createElement('style')
        style.dataset.tasteKit = ''
        style.textContent = css
        document.head.appendChild(style)
        added.push(style)
      }
      if (cancelled) return
      root.classList.add('m-enter', 'mo-js')
      setTimeout(() => root.classList.add('m-enter-done'), 700)
      setTimeout(() => root.classList.add('mo-safe'), 2500)
      setReady(true)
    })

    return () => {
      cancelled = true
      added.forEach((el) => el.remove())
      document.querySelectorAll('[data-taste-kit]').forEach((el) => el.remove())
      for (const [k, v] of Object.entries(before)) { if (v === null) root.removeAttribute(k); else root.setAttribute(k, v) }
      if (theme) root.setAttribute('data-theme', theme)
      root.style.colorScheme = colorScheme
      root.classList.remove('m-enter', 'm-enter-done', 'mo-js', 'mo-safe')
      document.title = oldTitle
      if (themeMeta && oldThemeColor) themeMeta.setAttribute('content', oldThemeColor)
    }
  }, [pageCss])

  // the kit's scripts read the DOM once on start, so they load after the page has rendered
  useEffect(() => {
    if (!ready) return
    const stamp = Date.now()
    const scripts = SCRIPTS.map((src) => {
      const el = document.createElement('script')
      el.type = 'module'
      el.src = `${BASE}${src}?v=${stamp}`
      el.dataset.tasteKit = ''
      document.body.appendChild(el)
      return el
    })
    return () => scripts.forEach((el) => el.remove())
  }, [ready])

  return ready
}
