import { GRAD } from '../ui/watch.ts'

/**
 * "The big picture": one diagram on the Introduction that explains why the whole course exists.
 * Every panel links to the lesson that covers it.
 */

const BASE = import.meta.env.BASE_URL

/** A clickable panel with a title and subtitle. */
function panel(href: string, x: number, y: number, w: number, h: number, title: string, sub: string, inner: string): string {
  return `<a class="bp-panel" href="#/${href}">
    <rect class="bp-card" x="${x}" y="${y}" width="${w}" height="${h}" rx="18"/>
    <text class="bp-title" x="${x + 22}" y="${y + 34}">${title}</text>
    <text class="bp-sub" x="${x + 22}" y="${y + 56}">${sub}</text>
    ${inner}
  </a>`
}

/** A small rounded box with a centered label. */
function chipBox(x: number, y: number, w: number, h: number, label: string, cls = ''): string {
  return `<rect class="bp-box ${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>
    <text class="bp-mid" x="${x + w / 2}" y="${y + h / 2 + 5}">${label}</text>`
}

/** One of the four core ideas, as its own link. */
function idea(href: string, n: number, x: number, y: number, icon: string, name: string, what: string): string {
  return `<a class="bp-idea" href="#/${href}">
    <rect class="bp-box" x="${x}" y="${y}" width="128" height="112" rx="14"/>
    <circle class="bp-num" cx="${x + 20}" cy="${y + 20}" r="12"/>
    <text class="bp-numt" x="${x + 20}" y="${y + 25}">${n}</text>
    <text class="bp-icon" x="${x + 64}" y="${y + 58}">${icon}</text>
    <text class="bp-name" x="${x + 64}" y="${y + 84}">${name}</text>
    <text class="bp-what" x="${x + 64}" y="${y + 102}">${what}</text>
  </a>`
}

/** A line in the "Going further" list. */
function further(href: string, y: number, icon: string, name: string, what: string): string {
  return `<a class="bp-row" href="#/${href}">
    <rect class="bp-rowbg" x="696" y="${y}" width="268" height="52" rx="10"/>
    <text x="712" y="${y + 33}" style="font-size:20px">${icon}</text>
    <text class="bp-name" x="746" y="${y + 23}" style="text-anchor:start">${name}</text>
    <text class="bp-what" x="746" y="${y + 41}" style="text-anchor:start">${what}</text>
  </a>`
}

export function bigPicture(): string {
  return `<figure class="bigpicture">
  <svg class="fig bp" viewBox="0 0 1000 640" role="img"
    aria-label="The big picture. The problem: an app works on your laptop but breaks on the server, because the two have different versions of everything. The fix: an image carries the app and everything it needs, so it runs the same everywhere. Four core ideas: a Dockerfile is the recipe, docker build makes an image, docker push puts it in a registry, and docker run starts a container; containers share the host's kernel. Compose runs several containers as one system, on one network, with volumes for data. Going further: troubleshooting, better images, secure images, and many machines.">
    ${GRAD}

    <!-- 1. The problem -->
    ${panel('containers-vs-vms', 16, 16, 300, 270, 'The problem', '“It works on my machine.”', `
      ${chipBox(40, 92, 252, 58, '', 'ok')}
      <text x="56" y="116" style="font-size:15px;fill:var(--text)">💻 your laptop</text>
      <text x="56" y="138" class="bp-small">Node 22 · Postgres 17</text>
      <text x="280" y="128" class="t-green" style="font-size:22px;text-anchor:end">✓</text>
      <path class="arrow" d="M166 154 V182"/>
      <text class="bp-small" x="178" y="173">deploy</text>
      ${chipBox(40, 186, 252, 58, '', 'bad')}
      <text x="56" y="210" style="font-size:15px;fill:var(--text)">🖥️ the server</text>
      <text x="56" y="232" class="bp-small">Node 18 · Postgres 14</text>
      <text x="280" y="222" class="t-red" style="font-size:22px;text-anchor:end">✕</text>
      <text class="bp-small t-red" x="166" y="268" style="text-anchor:middle">broken in production</text>`)}

    <path class="bp-flow" d="M322 150 H352" marker-end="url(#figArrowLit)"/>

    <!-- 2. The fix -->
    ${panel('docker-arrives', 358, 16, 300, 270, 'The fix: ship the whole box', 'Your app + everything it needs.', `
      <image href="${BASE}logo.svg" x="458" y="78" width="100" height="100"/>
      <text class="bp-body" x="508" y="198" style="text-anchor:middle">An <tspan class="t-blue" font-weight="600">image</tspan> runs the same</text>
      <text class="bp-body" x="508" y="218" style="text-anchor:middle">on every machine.</text>
      ${chipBox(382, 236, 78, 32, '💻 ✓', 'ok')}
      ${chipBox(469, 236, 78, 32, '🖥️ ✓', 'ok')}
      ${chipBox(556, 236, 78, 32, '☁️ ✓', 'ok')}`)}

    <!-- 3. Compose -->
    ${panel('why-compose', 684, 16, 300, 270, 'Compose: a whole system', 'Several containers, one file.', `
      <rect class="bp-file" x="704" y="76" width="96" height="112" rx="8"/>
      <text class="bp-code" x="714" y="98">compose.yaml</text>
      <text class="bp-code" x="714" y="120">services:</text>
      <text class="bp-code" x="722" y="138">web</text>
      <text class="bp-code" x="722" y="156">api</text>
      <text class="bp-code" x="722" y="174">db</text>
      <path class="arrow lit" d="M804 132 H818"/>
      <rect class="bp-net" x="822" y="76" width="144" height="150" rx="12"/>
      <text class="bp-small t-blue" x="834" y="94">one network</text>
      ${chipBox(838, 102, 112, 28, '🌐 web', 'ok')}
      ${chipBox(838, 138, 112, 28, '⚙️ api', 'ok')}
      ${chipBox(838, 174, 112, 28, '🐘 db', 'ok')}
      <path d="M894 202 V236" style="stroke:var(--harbor-blue);stroke-width:2.5"/>
      ${chipBox(838, 236, 112, 30, '🗄️ volume', 'vol')}
      <text class="bp-small" x="704" y="226">services find</text>
      <text class="bp-small" x="704" y="242">each other</text>
      <text class="bp-small" x="704" y="258">by name</text>`)}

    <!-- 4. The four core ideas -->
    <rect class="bp-card" x="16" y="306" width="642" height="318" rx="18"/>
    <text class="bp-title" x="38" y="340">The four core ideas</text>
    <text class="bp-sub" x="38" y="362">From a recipe to a running app.</text>
    ${idea('build-image', 1, 34, 384, '📝', 'Dockerfile', 'the recipe')}
    ${idea('images', 2, 190, 384, '📦', 'Image', 'the package')}
    ${idea('registry', 3, 346, 384, '🌍', 'Registry', 'where it’s shared')}
    ${idea('first-container', 4, 502, 384, '▶️', 'Container', 'it, running')}
    <path class="bp-flow" d="M164 440 H186" marker-end="url(#figArrowLit)"/>
    <text class="bp-cmd" x="176" y="426">build</text>
    <path class="bp-flow" d="M320 440 H342" marker-end="url(#figArrowLit)"/>
    <text class="bp-cmd" x="332" y="426">push</text>
    <path class="bp-flow" d="M476 440 H498" marker-end="url(#figArrowLit)"/>
    <text class="bp-cmd" x="488" y="426">run</text>

    <!-- containers sharing one kernel -->
    ${chipBox(282, 520, 104, 34, '🌐 web', 'ok')}
    ${chipBox(394, 520, 104, 34, '🐘 db', 'ok')}
    ${chipBox(506, 520, 136, 34, '⚡ cache', 'ok')}
    <path d="M566 500 V516" style="stroke:var(--harbor-blue);stroke-width:2;stroke-dasharray:3 4"/>
    <rect x="282" y="562" width="360" height="40" rx="10" fill="url(#figGrad)"/>
    <text class="bp-mid" x="462" y="587" style="fill:#fff;font-weight:600">one shared host kernel</text>
    <text class="bp-body" x="38" y="540">Containers are just</text>
    <text class="bp-body" x="38" y="560">processes, fenced off,</text>
    <text class="bp-body" x="38" y="580">sharing one kernel:</text>
    <text class="bp-body" x="38" y="600">light and fast to start.</text>

    <!-- 5. Going further -->
    <rect class="bp-card" x="684" y="306" width="300" height="318" rx="18"/>
    <text class="bp-title" x="706" y="340">Going further</text>
    <text class="bp-sub" x="706" y="362">When you need it.</text>
    ${further('logs', 380, '🩺', 'Troubleshooting', 'logs, inspect, getting inside')}
    ${further('build-cache', 440, '⚡', 'Better images', 'build cache, multi-stage')}
    ${further('pinning', 500, '🔒', 'Secure images', 'pinning, scanning, SBOMs')}
    ${further('one-host', 560, '🌐', 'Many machines', 'why you need an orchestrator')}
  </svg>
  <figcaption>Click any part to jump to its lesson.<span class="bp-swipe"> Swipe sideways to see it all.</span></figcaption>
</figure>`
}
