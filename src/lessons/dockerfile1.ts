import type { Lesson } from './types.ts'
import { $, esc } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, tryIt, type Pause } from '../ui/watch.ts'
import { yamlBlock } from './compose.ts'

/* The example app used in this section: a tiny Node web server ------------- */

export const SERVER_JS = `
const express = require('express')
const app = express()
app.get('/', (req, res) => res.send('Hello from acme shop!'))
app.listen(3000, () => console.log('listening on 3000'))
`

export const NODE_DOCKERFILE = `
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
`

export const DOCKERIGNORE = `
node_modules
.git
*.log
.env
`

/** Draw a Dockerfile in an SVG, one line per row, with a highlight bar that moves. */
export function dockerfileSvgLines(lines: string[], x: number, y0: number, step: number, w: number): string {
  return `<rect class="term-bg" x="${x}" y="${y0 - 34}" width="${w}" height="${lines.length * step + 46}" rx="12"/>
    <text class="term-title" x="${x + 16}" y="${y0 - 14}">Dockerfile</text>
    <rect class="cur-line" data-k="cur" x="${x + 6}" y="${y0 - 2}" width="${w - 12}" height="${step - 4}" rx="5" style="opacity:0"/>
    ${lines.map((l, i) => `<text x="${x + 16}" y="${y0 + i * step + step / 2 + 2}" style="font-size:12.5px;fill:#d5e1f5">${esc(l)}</text>`).join('')}`
}

/** Move the highlight bar to line `i` (or hide it with -1). */
export function curLine(svg: Element, i: number, step: number) {
  const r = $<SVGElement>(svg, '[data-k=cur]')
  r.style.opacity = i < 0 ? '0' : '1'
  if (i >= 0) r.style.transform = `translateY(${i * step}px)`
}

/* ========================================================================== */
/* 1. Your first Dockerfile                                                   */
/* ========================================================================== */

export const firstDockerfile: Lesson = {
  id: 'dockerfile',
  title: 'Your first Dockerfile',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Creating images</span>
      <h1>Your first <span class="grad-text">Dockerfile</span></h1>
      <p class="lead">A <strong>Dockerfile</strong> is the recipe for an image. Each line is one step, and most
      steps add a <strong>layer</strong>: a slice of files on top of the last one.</p>

      ${watch('lab-df', 'Building an image, line by line', dfSvg())}

      <p>The app: a tiny web server, <code>server.js</code>, in a folder called <code>shop-web</code>.</p>
      ${yamlBlock(SERVER_JS, 'server.js')}
      ${yamlBlock(NODE_DOCKERFILE, 'Dockerfile')}
      ${yamlBlock(DOCKERIGNORE, '.dockerignore')}

      ${tryIt(`
cd shop-web
# create package.json and package-lock.json, using Node in a container
docker run --rm -v "$PWD":/app -w /app node:22-alpine npm install express
docker build -t shop-web:1.0 .
docker run -d --name shop-web -p 8080:3000 shop-web:1.0
curl localhost:8080
docker rm -f shop-web
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>FROM</code></td><td>The image to start from. Here, Node on a small Alpine Linux.</td></tr>
          <tr><td><code>WORKDIR</code></td><td>The folder the next steps run in. Created if it doesn't exist.</td></tr>
          <tr><td><code>COPY</code></td><td>Files from your folder into the image.</td></tr>
          <tr><td><code>RUN</code></td><td>A command run while building, like installing dependencies.</td></tr>
          <tr><td><code>CMD</code></td><td>What the container runs when it starts.</td></tr>
        </tbody>
      </table>

      <div class="callout warn">
        <span class="callout-title">Always add a .dockerignore</span>
        <code>COPY . .</code> copies everything in the folder. Without <code>.dockerignore</code>, that includes your
        local <code>node_modules</code>, <code>.git</code>, and <code>.env</code> with its secrets.
      </div>

      <p>Next: why the order of these lines makes builds fast or slow.</p>
    `
    return playDf($(root, '#lab-df'))
  },
}

const DF_LINES = NODE_DOCKERFILE.trim().split('\n')
const DF_STEP = 30
const DF_Y0 = 56
// What each line adds to the image: a layer (with a size), or a setting
const DF_ADDS: ({ layer: string } | { setting: string })[] = [
  { layer: 'node:22-alpine · ~155 MB' },
  { layer: 'WORKDIR /app' },
  { layer: 'package*.json · 30 kB' },
  { layer: 'node_modules · 2 MB' },
  { layer: 'your code · 3 kB' },
  { setting: 'port 3000' },
  { setting: 'starts: node server.js' },
]
const DF_CAPS = [
  'FROM: start from an existing image. Its layers become the bottom of yours.',
  'WORKDIR: make /app and work in it from now on.',
  'COPY the dependency list first. A tiny layer.',
  'RUN npm ci: install dependencies while building. A new layer with node_modules.',
  'COPY . . : now your code, on top.',
  'EXPOSE: a note saying the app listens on 3000. It adds no files, just a setting.',
  'CMD: what to run when a container starts. Also just a setting.',
]
const LAYER_W = 280
const LAYER_X = 420
const layerY = (n: number) => 262 - n * 34

function dfSvg(): string {
  let layer = 0
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="Each line of the Dockerfile runs in turn. FROM, WORKDIR, COPY, RUN and COPY each add a layer to the image stack. EXPOSE and CMD only add settings.">
    ${GRAD}
    ${dockerfileSvgLines(DF_LINES, 14, DF_Y0, DF_STEP, 370)}
    <text class="t-title" x="${LAYER_X}" y="24">image: shop-web:1.0</text>
    <g class="appear" data-k="settings">
      <text class="t-label t-blue" data-k="set0" x="${LAYER_X}" y="46"></text>
      <text class="t-label t-blue" data-k="set1" x="${LAYER_X}" y="64"></text>
    </g>
    ${DF_ADDS.map((a, i) => {
      if (!('layer' in a)) return ''
      const y = layerY(layer++)
      return `<g class="appear" data-add="${i}">
        <rect x="${LAYER_X}" y="${y}" width="${LAYER_W}" height="30" rx="6" fill="url(#figGrad)" opacity="${i === 0 ? 0.55 : 0.85}"/>
        <text class="t-mid" x="${LAYER_X + LAYER_W / 2}" y="${y + 20}" style="font-size:12.5px;fill:#fff">${esc(a.layer)}</text></g>`
    }).join('')}
  </svg>`
}

function playDf(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-add], [data-k=settings]', false)
    $(svg, '[data-k=set0]').textContent = ''
    $(svg, '[data-k=set1]').textContent = ''
    curLine(svg, -1, DF_STEP)
    chip(lab, 'docker build')
    caption(lab, 'docker build reads the Dockerfile from top to bottom.')
    if (!(await pause(2200))) return
    let settings = 0
    for (let i = 0; i < DF_LINES.length; i++) {
      curLine(svg, i, DF_STEP)
      chip(lab, `step ${i + 1} of ${DF_LINES.length}`)
      caption(lab, DF_CAPS[i])
      if (!(await pause(900))) return
      const add = DF_ADDS[i]
      if ('layer' in add) show(svg, `[data-add="${i}"]`)
      else {
        show(svg, '[data-k=settings]')
        $(svg, `[data-k=set${settings++}]`).textContent = `⚙ ${add.setting}`
      }
      if (!(await pause(2300))) return
    }
    curLine(svg, -1, DF_STEP)
    chip(lab, 'built', 'green')
    caption(lab, 'Done: a stack of layers, plus a few settings. That’s an image.')
    if (!(await pause(4000))) return
  })
}

/* ========================================================================== */
/* 2. Layers & the build cache                                                */
/* ========================================================================== */

export const buildCache: Lesson = {
  id: 'build-cache',
  title: 'Layers & the build cache',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Creating images</span>
      <h1>Layers &amp; the <span class="grad-text">build cache</span></h1>
      <p class="lead">Docker remembers each step. If nothing a step depends on has changed, it reuses the old
      layer: <strong>CACHED</strong>. But once one step changes, every step after it runs again.</p>

      ${watch('lab-cache', 'You change one line of code', cacheSvg())}

      <div class="callout">
        <span class="callout-title">The rule</span>
        Put what changes least at the top, and what changes most at the bottom. Dependencies change rarely; your code
        changes all the time.
      </div>

      ${tryIt(`
cd shop-web
docker build -t shop-web:1.0 .
# change your code, then build again: watch for CACHED
echo "// a change" >> server.js
docker build -t shop-web:1.1 .
# every layer of the image, newest first
docker history shop-web:1.1
`)}

      <h2 id="cache-mount">Keep the download cache too</h2>
      <p>When a dependency does change, <code>npm ci</code> downloads everything again. A <strong>cache mount</strong>
      keeps npm's download folder between builds, so only the new package is fetched:</p>
      ${yamlBlock(`
# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
`, 'Dockerfile')}

      <p>Next: the instructions that trip people up.</p>
    `
    return playCache($(root, '#lab-cache'))
  },
}

const BAD = ['FROM node:22-alpine', 'WORKDIR /app', 'COPY . .', 'RUN npm ci --omit=dev']
const GOOD = ['FROM node:22-alpine', 'WORKDIR /app', 'COPY package*.json ./', 'RUN npm ci --omit=dev', 'COPY . .']

function cacheCol(k: string, x: number, title: string, lines: string[]): string {
  return `<text class="t-title" x="${x}" y="24">${title}</text>
    ${lines
      .map(
        (l, i) => `<rect x="${x}" y="${40 + i * 36}" width="330" height="30" rx="6" style="fill:var(--surface-2);stroke:var(--border)"/>
      <text x="${x + 10}" y="${60 + i * 36}" style="font-size:12.5px">${esc(l)}</text>
      <text class="t-end" data-st="${k}-${i}" x="${x + 322}" y="${60 + i * 36}" style="font-size:12px"></text>`,
      )
      .join('')}
    <text class="t-title" data-total="${k}" x="${x}" y="246"></text>`
}

function cacheSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 260" role="img"
      aria-label="After a one-line code change, the Dockerfile that copies everything first reruns npm ci and takes about 40 seconds. The one that copies package.json first reuses the npm ci layer and takes about one second.">
    ${GRAD}
    ${cacheCol('bad', 14, '❌ copy everything first', BAD)}
    ${cacheCol('good', 376, '✅ dependencies first', GOOD)}
  </svg>`
}

function playCache(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const st = (k: string, i: number, kind: 'cached' | 'run' | 'slow' | '') => {
    const t = $(svg, `[data-st="${k}-${i}"]`)
    t.textContent = kind === 'cached' ? 'CACHED' : kind === 'run' ? 'rebuilt · 0.1s' : kind === 'slow' ? 'rebuilt · 38s' : ''
    t.setAttribute('class', `t-end ${kind === 'cached' ? 't-green' : kind ? 't-amber' : ''}`)
  }
  const total = (k: string, text: string) => ($(svg, `[data-total=${k}]`).textContent = text)
  return autoplay(lab, async (pause: Pause) => {
    BAD.forEach((_, i) => st('bad', i, ''))
    GOOD.forEach((_, i) => st('good', i, ''))
    total('bad', '')
    total('good', '')
    chip(lab, 'edit server.js')
    caption(lab, 'Two Dockerfiles for the same app. You change one line in server.js, and rebuild both.')
    if (!(await pause(2800))) return

    for (const i of [0, 1]) {
      st('bad', i, 'cached')
      st('good', i, 'cached')
      if (!(await pause(500))) return
    }
    caption(lab, 'FROM and WORKDIR haven’t changed: cached on both sides.')
    if (!(await pause(1800))) return

    st('bad', 2, 'run')
    st('good', 2, 'cached')
    caption(lab, 'Left: COPY . . includes server.js, which changed. Right: package.json didn’t change, so it’s cached.')
    if (!(await pause(2800))) return

    st('bad', 3, 'slow')
    st('good', 3, 'cached')
    chip(lab, 'npm ci', 'amber')
    caption(lab, 'Left: everything after a change reruns, so npm ci downloads every dependency again. Right: still cached.')
    if (!(await pause(3000))) return

    st('good', 4, 'run')
    total('bad', '≈ 40 s')
    total('good', '≈ 1 s')
    chip(lab, '40× faster', 'green')
    caption(lab, 'Right: only your code is copied again. Same app, same change: about 1 second instead of 40.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 3. Instructions that trip people up                                        */
/* ========================================================================== */

const PINGER = `
FROM alpine:3.20
ENTRYPOINT ["ping", "-c", "3"]
CMD ["localhost"]
`

export const gotchas: Lesson = {
  id: 'dockerfile-gotchas',
  title: 'Instructions that trip people up',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Creating images</span>
      <h1>Instructions that <span class="grad-text">trip people up</span></h1>
      <p class="lead">The classic one: <code>ENTRYPOINT</code> vs <code>CMD</code>. <code>ENTRYPOINT</code> is the
      program. <code>CMD</code> is its default arguments, and anything after the image name in
      <code>docker run</code> replaces it.</p>

      ${watch('lab-ep', 'ENTRYPOINT + CMD = what runs', epSvg())}

      ${yamlBlock(PINGER, 'Dockerfile')}
      ${tryIt(`
docker build -t pinger .
docker run --rm pinger
docker run --rm pinger example.com
docker run --rm --entrypoint echo pinger hello
`)}

      <h2 id="more">More that trip people up</h2>
      <table class="simple">
        <tbody>
          <tr><td><code>CMD ["node", "server.js"]</code><br/>vs <code>CMD node server.js</code></td><td>Use the first, <strong>exec form</strong>. The second runs your app through a shell, which may not pass on <code>docker stop</code>'s signal. Then stopping takes 10 seconds and ends in a kill.</td></tr>
          <tr><td><code>ARG</code> vs <code>ENV</code></td><td><code>ARG</code> exists only while building. <code>ENV</code> is also set in the running container. Neither is the place for secrets: both show up in <code>docker history</code>.</td></tr>
          <tr><td><code>USER</code></td><td>Containers run as root unless you say otherwise. Add a non-root user, like <code>USER node</code>.</td></tr>
          <tr><td><code>EXPOSE</code></td><td>Only documents a port. You still need <code>-p</code> to publish it.</td></tr>
          <tr><td><code>RUN cd /app</code></td><td>Does nothing for the next line: each <code>RUN</code> starts fresh. Use <code>WORKDIR</code>.</td></tr>
          <tr><td><code>HEALTHCHECK</code></td><td>A command Docker runs regularly to know if your app actually works, not just whether it's running.</td></tr>
        </tbody>
      </table>

      <p>Next: build in a big image, ship a tiny one.</p>
    `
    return playEp($(root, '#lab-ep'))
  },
}

function epSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 210" role="img"
      aria-label="The image has ENTRYPOINT ping -c 3 and CMD localhost. docker run pinger runs ping -c 3 localhost. Adding example.com replaces CMD. --entrypoint replaces the program.">
    ${GRAD}
    <rect class="zone-fill" x="14" y="14" width="300" height="92" rx="12"/>
    <text class="t-label" x="30" y="38">image: pinger</text>
    <text x="30" y="64" style="font-size:13.5px"><tspan class="t-blue">ENTRYPOINT</tspan> ping -c 3</text>
    <text x="30" y="88" style="font-size:13.5px"><tspan style="fill:var(--lagoon-cyan)">CMD</tspan> <tspan data-k="cmdv">localhost</tspan></text>

    <text data-k="run" x="340" y="44" style="font-size:14px;fill:var(--text)"></text>
    <path class="arrow lit" d="M164 110 V138"/>
    <rect x="14" y="142" width="692" height="52" rx="12" style="fill:var(--code-bg)"/>
    <text x="34" y="174" style="font-size:16px"><tspan style="fill:#d5e1f5">runs: </tspan><tspan data-k="ep" style="fill:#5fb4ff;font-weight:600"></tspan> <tspan data-k="args" style="fill:#4fd1e8;font-weight:600"></tspan></text>
  </svg>`
}

function playEp(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const set = (k: string, t: string) => ($(svg, `[data-k=${k}]`).textContent = t)
  const step = async (pause: Pause, run: string, ep: string, args: string, cap: string, ch: string) => {
    set('run', run)
    set('ep', '')
    set('args', '')
    chip(lab, ch)
    caption(lab, cap)
    if (!(await pause(1200))) return false
    set('ep', ep)
    if (!(await pause(700))) return false
    set('args', args)
    return pause(3400)
  }
  return autoplay(lab, async (pause: Pause) => {
    set('cmdv', 'localhost')
    if (!(await step(pause, '$ docker run pinger', 'ping -c 3', 'localhost', 'Nothing after the image name: ENTRYPOINT + the default CMD.', 'default'))) return
    if (!(await step(pause, '$ docker run pinger example.com', 'ping -c 3', 'example.com', 'Something after the image name replaces CMD. The program stays.', 'CMD replaced'))) return
    if (!(await step(pause, '$ docker run --entrypoint echo pinger hello', 'echo', 'hello', '--entrypoint swaps the program itself, and hello replaces CMD.', 'both replaced'))) return
  })
}
