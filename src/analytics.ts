import { GA_ID } from './config.ts'

/**
 * Google Analytics 4, with Consent Mode.
 * In the US, visits are counted by default and there's no banner (the "Cookie preferences" link still lets
 * anyone opt out). Everywhere else, nothing is stored on the visitor's device until they accept.
 * There's no server, so "in the US" is a guess from the browser's time zone.
 * Hash routes (#/pod) are sent as their own pages (/pod), since GA ignores the part after "#".
 * Only runs in production builds, so local development isn't counted.
 */
type Gtag = (...args: unknown[]) => void
const KEY = 'idl-analytics-consent'
const enabled = import.meta.env.PROD && !!GA_ID
let gtag: Gtag = () => {}

// US time zones (IANA names). Anything else, or an unknown zone, is treated as outside the US.
const US_ZONES = /^(America\/(New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Yakutat|Nome|Metlakatla|Adak|Boise|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu|US\/.+)$/

function inUS(): boolean {
  try {
    return US_ZONES.test(Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return false
  }
}

function readChoice(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function saveChoice(choice: 'granted' | 'denied') {
  try {
    localStorage.setItem(KEY, choice)
  } catch {
    /* private mode: ask again next visit */
  }
  gtag('consent', 'update', { analytics_storage: choice })
}

export function initAnalytics() {
  if (!enabled) return
  const w = window as unknown as { dataLayer: unknown[]; gtag: Gtag }
  w.dataLayer = w.dataLayer || []
  w.gtag = function () {
    // gtag needs the real `arguments` object
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments)
  }
  gtag = w.gtag
  const choice = readChoice()
  const us = inUS()
  // A saved choice always wins. Without one: counted in the US, asked first everywhere else.
  const granted = choice ? choice === 'granted' : us
  gtag('consent', 'default', {
    analytics_storage: granted ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  gtag('js', new Date())
  gtag('config', GA_ID, { send_page_view: false })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.append(s)
  if (!choice && !us) showBanner()
}

/** One page view per lesson. */
export function trackPage(id: string, title: string) {
  if (!enabled) return
  const base = `${location.origin}${location.pathname}`
  gtag('event', 'page_view', {
    page_title: title,
    page_location: id === 'home' ? base : `${base}${id}`,
  })
}

/** Show the banner again, from the "Cookie preferences" link. */
export function showBanner() {
  if (!enabled || document.querySelector('.consent')) return
  const el = document.createElement('div')
  el.className = 'consent'
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', 'Analytics cookies')
  el.innerHTML = `
    <p>Can we count your visit with Google Analytics? It uses cookies, and only tells us which lessons people read.</p>
    <div class="consent-actions">
      <button type="button" class="btn ghost" data-c="denied">No thanks</button>
      <button type="button" class="btn primary" data-c="granted">Accept</button>
    </div>`
  el.addEventListener('click', (e) => {
    const c = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-c]')?.dataset.c
    if (c !== 'granted' && c !== 'denied') return
    saveChoice(c)
    el.remove()
  })
  document.body.append(el)
}

export const analyticsEnabled = enabled
