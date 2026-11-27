import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, tryIt, type Pause } from '../ui/watch.ts'
import { yamlBlock } from './compose.ts'

/* ========================================================================== */
/* 1. Limiting a container                                                    */
/* ========================================================================== */

export const resourcesContainer: Lesson = {
  id: 'resources-container',
  title: 'Limiting a container',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced</span>
      <h1>Limiting a <span class="grad-text">container</span></h1>
      <p class="lead">By default, a container can use all the memory and CPU it wants. One busy container can
      starve the others. Give each one a ceiling.</p>

      ${watch('lab-res-ctr', 'One runaway container', ctrSvg())}

      ${tryIt(`
docker run -d --name web --memory 512m --cpus 1 nginx:1.27
# live usage, and each container's limit
docker stats --no-stream
docker rm -f web
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>--memory 512m</code></td><td>The most memory it can use. Go over, and it's stopped.</td></tr>
          <tr><td><code>--cpus 1</code></td><td>At most one CPU's worth of time. <code>0.5</code> is half a CPU.</td></tr>
        </tbody>
      </table>

      <p>In Compose, the same limits go under <code>deploy.resources</code>:</p>
      ${yamlBlock(`
services:
  web:
    image: nginx:1.27
    deploy:
      resources:
        limits:
          cpus: "1.0"
          memory: 512M
`)}

      <div class="callout warn">
        <span class="callout-title">Exited (137)?</span>
        The container went over its memory limit and was stopped. Raise the limit, or find the leak.
      </div>

      <p>Next: limiting how much Docker as a whole can take from your machine.</p>
    `
    return playCtr($(root, '#lab-res-ctr'))
  },
}

const CTRS = [
  { k: 'db', name: 'db · postgres', use: 3, limit: 2 },
  { k: 'web', name: 'web · nginx', use: 1, limit: 0.5 },
  { k: 'build', name: 'build · a big compile', use: 9, limit: 4 },
]
const CTR_X = 230
const CTR_W = 420
const MAX_GB = 10
const ctrX = (gb: number) => (gb / MAX_GB) * CTR_W
const fmt = (gb: number) => (gb < 1 ? `${gb * 1000} MB` : `${gb} GB`)

function ctrSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 190" role="img"
      aria-label="Three containers without limits: a build grows to 9 GB and squeezes the others. With a memory limit on each, the build stops at 4 GB and the others keep their share.">
    ${GRAD}
    <text class="t-label" x="20" y="22">memory used by each container</text>
    <text class="t-end t-label" data-k="total" x="700" y="22"></text>
    ${CTRS.map(
      (c, i) => `<text x="20" y="${65 + i * 46}" style="font-size:13px;fill:var(--text)">${c.name}</text>
      <rect x="${CTR_X}" y="${50 + i * 46}" width="${CTR_W}" height="22" rx="6" style="fill:var(--surface-2);stroke:var(--border)"/>
      <rect class="seg" data-use="${c.k}" x="${CTR_X}" y="${50 + i * 46}" height="22" width="0" rx="6" fill="url(#figGrad)"/>
      <text class="t-label" data-val="${c.k}" x="${CTR_X + CTR_W + 8}" y="${66 + i * 46}"></text>
      <g class="appear" data-lim="${c.k}">
        <line x1="${CTR_X + ctrX(c.limit)}" y1="${44 + i * 46}" x2="${CTR_X + ctrX(c.limit)}" y2="${78 + i * 46}" style="stroke:var(--signal-amber);stroke-width:3"/>
        <text class="t-mid t-amber" x="${CTR_X + ctrX(c.limit)}" y="${40 + i * 46}" style="font-size:11px">${fmt(c.limit)}</text>
      </g>`,
    ).join('')}
  </svg>`
}

function playCtr(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const draw = (use: Record<string, number>) => {
    let total = 0
    for (const c of CTRS) {
      $(svg, `[data-use=${c.k}]`).style.width = `${ctrX(use[c.k])}px`
      $(svg, `[data-val=${c.k}]`).textContent = use[c.k] ? fmt(use[c.k]) : ''
      total += use[c.k]
    }
    $(svg, '[data-k=total]').textContent = total ? `total: ${fmt(total)}` : ''
  }
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-lim]', false)
    draw({ db: 0, web: 0, build: 0 })
    chip(lab, 'no limits')
    caption(lab, 'Three containers, no limits.')
    if (!(await pause(2000))) return
    draw({ db: 3, web: 1, build: 0 })
    caption(lab, 'A database and a web server: fine so far.')
    if (!(await pause(2200))) return
    draw({ db: 3, web: 1, build: 9 })
    chip(lab, 'runaway', 'red')
    caption(lab, 'Then a big build spikes to 9 GB. Nothing stops it, and the database starts fighting for memory.')
    if (!(await pause(3600))) return

    show(svg, '[data-lim]')
    chip(lab, '--memory', 'amber')
    caption(lab, 'Give each container a ceiling with --memory.')
    if (!(await pause(1400))) return
    draw({ db: 2, web: 0.5, build: 4 })
    chip(lab, 'each capped', 'green')
    caption(lab, 'Now the build stops at 4 GB, and the others keep their share.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 2. Limiting the Docker engine                                              */
/* ========================================================================== */

export const resourcesEngine: Lesson = {
  id: 'resources-engine',
  title: 'Limiting the Docker engine',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced</span>
      <h1>Limiting the <span class="grad-text">Docker engine</span></h1>
      <p class="lead">Container limits protect containers from each other. To protect <em>your machine</em> from
      Docker, cap how much the engine can take overall. How depends on where it runs.</p>

      ${watch('lab-res-engine', 'Leave room for your own apps', engineSvg())}

      <div class="list-group">
        <div class="card"><span class="icon">🍎</span><h4>macOS</h4><p>Docker Desktop runs a Linux VM. Cap it in
          <strong>Settings → Resources</strong>: CPUs, memory, swap and disk size.</p></div>
        <div class="card"><span class="icon">🪟</span><h4>Windows (WSL 2)</h4><p>Docker Desktop uses WSL's VM, so its
          memory sliders don't apply. Set the limits in <code>.wslconfig</code> instead, below.</p></div>
        <div class="card"><span class="icon">🐧</span><h4>Linux</h4><p>No VM: containers run right on your kernel.
          Put them all in one capped group, below.</p></div>
      </div>

      <h2 id="windows">Windows: .wslconfig</h2>
      <p>Create this file in your user folder (<code>%UserProfile%</code>), then restart WSL:</p>
      ${yamlBlock(`
[wsl2]
memory=8GB
processors=4
swap=2GB
`, '.wslconfig')}
      ${tryIt(`
# in PowerShell: stop WSL, then start Docker Desktop again
wsl --shutdown
`)}

      <h2 id="linux">Linux: one cap for all containers</h2>
      <p>Create a systemd slice with the limits, and tell Docker to put every container in it:</p>
      ${yamlBlock(`
[Slice]
MemoryMax=8G
CPUQuota=400%
`, '/etc/systemd/system/docker-limit.slice')}
      ${yamlBlock(`{
  "cgroup-parent": "docker-limit.slice"
}`, '/etc/docker/daemon.json')}
      ${tryIt(`
sudo systemctl daemon-reload
sudo systemctl restart docker
`)}
      <p><code>CPUQuota=400%</code> means four CPUs' worth. Containers that are already running need to be recreated
      to move into the slice.</p>

      <div class="callout tip">
        <span class="callout-title">Settings move around</span>
        Menus and file options change between versions. Check
        <a href="https://docs.docker.com/desktop/settings-and-maintenance/settings/" target="_blank" rel="noopener">Docker Desktop's settings</a>
        and <a href="https://learn.microsoft.com/windows/wsl/wsl-config" target="_blank" rel="noopener">Microsoft's WSL settings</a> pages.
      </div>
    `
    return playEngine($(root, '#lab-res-engine'))
  },
}

const TOTAL_GB = 16
const BAR_X = 20
const BAR_W = 680
const gbX = (gb: number) => (gb / TOTAL_GB) * BAR_W
const APPS_GB = 3
const CAP_GB = 8

function engineSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 120" role="img"
      aria-label="Your machine has 16 GB. Without a limit, Docker grows until nothing is left for your own apps. With an 8 GB limit on the engine, the rest stays free.">
    ${GRAD}
    <text class="t-label" x="${BAR_X}" y="22">your machine’s memory · ${TOTAL_GB} GB</text>
    <text class="t-end t-label" data-k="free" x="${BAR_X + BAR_W}" y="22"></text>
    <rect x="${BAR_X}" y="32" width="${BAR_W}" height="38" rx="8" style="fill:var(--surface-2);stroke:var(--border)"/>
    <rect x="${BAR_X}" y="32" height="38" width="${gbX(APPS_GB)}" rx="8" style="fill:#8fa3c4"/>
    <text x="${BAR_X + 10}" y="56" style="font-size:12px;fill:#0b1220">your apps</text>
    <rect class="seg" data-k="docker" x="${BAR_X + gbX(APPS_GB)}" y="32" height="38" width="0" fill="url(#figGrad)"/>
    <text data-k="dlabel" x="${BAR_X + gbX(APPS_GB) + 10}" y="56" style="font-size:12px;fill:#fff"></text>
    <g class="appear" data-k="cap">
      <line x1="${BAR_X + gbX(APPS_GB + CAP_GB)}" y1="26" x2="${BAR_X + gbX(APPS_GB + CAP_GB)}" y2="78" style="stroke:var(--signal-amber);stroke-width:3"/>
      <text class="t-mid t-amber" x="${BAR_X + gbX(APPS_GB + CAP_GB)}" y="96" style="font-size:12px">engine limit · ${CAP_GB} GB</text>
    </g>
  </svg>`
}

function playEngine(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const free = $(svg, '[data-k=free]')
  const draw = (gb: number) => {
    $(svg, '[data-k=docker]').style.width = `${gbX(gb)}px`
    $(svg, '[data-k=dlabel]').textContent = gb ? `Docker · ${gb} GB` : ''
    const left = TOTAL_GB - APPS_GB - gb
    free.textContent = left > 0 ? `${left} GB free` : 'nothing left'
    free.setAttribute('class', `t-end ${left > 0 ? 't-label' : 't-red'}`)
  }
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k=cap]', false)
    draw(0)
    chip(lab, 'no engine limit')
    caption(lab, 'Your machine, with your browser and editor open.')
    if (!(await pause(2200))) return
    draw(5)
    caption(lab, 'Docker starts some containers.')
    if (!(await pause(2000))) return
    draw(13)
    chip(lab, 'nothing left', 'red')
    caption(lab, 'More containers, a big build… Docker takes everything. Your browser and editor slow to a crawl.')
    if (!(await pause(3600))) return

    show(svg, '[data-k=cap]')
    chip(lab, 'engine capped', 'amber')
    caption(lab, 'Cap the engine at 8 GB: in Docker Desktop, in .wslconfig, or with a systemd slice on Linux.')
    if (!(await pause(1400))) return
    draw(CAP_GB)
    chip(lab, `${TOTAL_GB - APPS_GB - CAP_GB} GB kept free`, 'green')
    caption(lab, 'Docker now shares the 8 GB between its containers, and the rest of your machine stays yours.')
    if (!(await pause(5000))) return
  })
}
