import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, type Pause } from '../ui/watch.ts'
import { bx } from './running1.ts'
import { AUTHOR, AUTHOR_URL, REPO_URL, GITHUB_ICON, K8S_COURSE_URL } from '../config.ts'

export const oneHost: Lesson = {
  id: 'one-host',
  title: 'One host isn’t enough',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Deploying for real</span>
      <h1>One host isn’t <span class="grad-text">enough</span></h1>
      <p class="lead">Docker and Compose run containers on <em>one</em> machine. In production you want several,
      so one can fail without taking your app down. Something has to decide what runs where.</p>

      ${watch('lab-orch', 'A server dies at 3 AM', orchSvg())}

      <p>That something is an <strong>orchestrator</strong>. You tell it what you want running, like
      “three copies of web”, and it keeps it that way across all your machines: placing containers, replacing
      them when a machine dies, rolling out new versions, and scaling up and down.</p>

      <h2 id="which">Which orchestrator?</h2>
      <div class="list-group">
        <div class="card"><span class="icon">🐝</span><h4>Docker Swarm</h4><p>Built into Docker since 2016, and
          simple to start with. But the ecosystem and the jobs moved elsewhere, so it's not what we'd recommend
          learning today.</p></div>
        <div class="card"><span class="icon">🧭</span><h4>HashiCorp Nomad</h4><p>The one serious alternative. It's a
          single program, simpler to run than Kubernetes, and it works well. What it lacks is cloud adoption: no
          major cloud offers it as a managed service, and far fewer tools are built for it.</p></div>
        <div class="card"><span class="icon">☁️</span><h4>A cloud's own service</h4><p>Services like AWS ECS run your
          containers without an orchestrator to manage. They work, but what you learn and build stays tied to
          that one cloud.</p></div>
        <div class="card"><span class="icon">☸️</span><h4>Kubernetes</h4><p>The industry standard. Every major cloud
          offers it as a managed service, so the same skills and files work everywhere. Everything you learned
          here carries over.</p></div>
      </div>

      <table class="simple">
        <thead><tr><th>In Docker and Compose</th><th>In Kubernetes</th></tr></thead>
        <tbody>
          <tr><td>a container</td><td>a container, inside a <strong>Pod</strong></td></tr>
          <tr><td>a service with several copies</td><td>a <strong>Deployment</strong></td></tr>
          <tr><td><code>ports:</code></td><td>a <strong>Service</strong></td></tr>
          <tr><td><code>environment:</code> / <code>env_file:</code></td><td>a <strong>ConfigMap</strong> / a <strong>Secret</strong></td></tr>
          <tr><td>a named volume</td><td>a <strong>PersistentVolumeClaim</strong></td></tr>
          <tr><td><code>docker login</code></td><td>an <strong>imagePullSecret</strong></td></tr>
          <tr><td><code>healthcheck:</code></td><td>liveness and readiness <strong>probes</strong></td></tr>
          <tr><td><code>restart: unless-stopped</code></td><td>the default: Kubernetes always restarts</td></tr>
        </tbody>
      </table>

      <a class="cta" href="${K8S_COURSE_URL}" target="_blank" rel="noopener">
        <img src="${K8S_COURSE_URL}logo.svg" alt="" referrerpolicy="no-referrer" />
        <div><strong>Continue with Interactive Kubernetes Learning ↗</strong><span>The same short pages and
        animations, for Pods, Deployments, Services, Helm, Argo CD and more.</span></div>
      </a>

      <h2 id="done">You made it</h2>
      <p>You know why containers exist and where they came from, how to run them, wire them together with Compose,
      share them through registries, and, if you took the Advanced detours, build your own.</p>
      <ul>
        <li><a href="https://docs.docker.com/" target="_blank" rel="noopener">Docker's documentation</a></li>
        <li><a href="https://compose-spec.io/" target="_blank" rel="noopener">The Compose Specification</a></li>
        <li><a href="https://opencontainers.org/" target="_blank" rel="noopener">The Open Container Initiative</a></li>
      </ul>
      <p style="color:var(--text-muted)">Made by <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a>.
      Found a mistake, or want to add a lesson? It's <a href="${REPO_URL}" target="_blank" rel="noopener">${GITHUB_ICON} open source on GitHub</a>.</p>
    `
    return playOrch($(root, '#lab-orch'))
  },
}

/* The figure: three hosts; host 2 dies, with and without an orchestrator ---- */

const HOST_X = [14, 250, 486]
const HOST_W = 220
// Containers: where they start, and where an orchestrator moves them if host 2 dies
const CTRS = [
  { k: 'web1', label: 'web', host: 0, slot: 0 },
  { k: 'api1', label: 'api', host: 0, slot: 1 },
  { k: 'web2', label: 'web', host: 1, slot: 0, to: { host: 0, slot: 2 } },
  { k: 'db', label: 'db', host: 1, slot: 1, to: { host: 2, slot: 1 } },
  { k: 'api2', label: 'api', host: 2, slot: 0 },
]
const slotX = (host: number, slot: number) => HOST_X[host] + 16 + slot * 66
const SLOT_Y = 104

function orchSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 210" role="img"
      aria-label="Three hosts run web, api and db containers. Host 2 dies. With Docker alone, its containers stay down. With an orchestrator, they are restarted on host 1 and host 3.">
    ${GRAD}
    <g class="appear" data-k="orch">
      <rect x="14" y="8" width="692" height="30" rx="10" fill="url(#figGrad)"/>
      <text class="t-mid" x="360" y="28" style="fill:#fff;font-weight:600">orchestrator: “keep 2 web, 2 api and 1 db running”</text>
    </g>
    ${HOST_X.map(
      (x, i) => `<g data-k="host${i}">
        <rect class="zone" data-k="hz${i}" x="${x}" y="54" width="${HOST_W}" height="140" rx="14"/>
        <text class="t-label" x="${x + 16}" y="78">host ${i + 1}</text>
        <text class="t-red appear" data-k="dead${i}" x="${x + HOST_W - 16}" y="78" style="text-anchor:end;font-size:12.5px">✕ down</text></g>`,
    ).join('')}
    ${CTRS.map(
      (c) => `<g class="move" data-c="${c.k}">${bx(`${c.k}b`, slotX(c.host, c.slot), SLOT_Y, 58, c.label, 'up', 40)}</g>`,
    ).join('')}
  </svg>`
}

function playOrch(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const ctr = (k: string) => $<SVGElement>(svg, `[data-c=${k}]`)
  const reset = () => {
    show(svg, '[data-k=orch], [data-k^=dead]', false)
    $(svg, '[data-k=hz1]').classList.remove('lit')
    $<SVGElement>(svg, '[data-k=host1]').style.opacity = '1'
    for (const c of CTRS) {
      const g = ctr(c.k)
      g.style.transition = 'none'
      g.style.transform = ''
      g.style.opacity = '1'
      void g.getBoundingClientRect()
      g.style.transition = ''
      setState(svg, `[data-k=${c.k}b]`, 'up')
    }
  }
  const kill = () => {
    show(svg, '[data-k=dead1]')
    $<SVGElement>(svg, '[data-k=host1]').style.opacity = '0.45'
    for (const c of CTRS) if (c.host === 1) setState(svg, `[data-k=${c.k}b]`, 'err')
  }
  return autoplay(lab, async (pause: Pause) => {
    // Just Docker
    reset()
    chip(lab, 'just Docker')
    caption(lab, 'Three servers, each running containers with plain Docker.')
    if (!(await pause(2800))) return
    kill()
    chip(lab, 'host 2 down', 'red')
    caption(lab, 'Host 2 dies. Its web and db go down with it, and nothing brings them back.')
    if (!(await pause(2800))) return
    caption(lab, 'Half your app is down until someone wakes up and moves them by hand.')
    if (!(await pause(2800))) return

    // With an orchestrator
    reset()
    show(svg, '[data-k=orch]')
    chip(lab, 'orchestrator')
    caption(lab, 'Same servers, with an orchestrator watching over them.')
    if (!(await pause(2800))) return
    kill()
    chip(lab, 'host 2 down', 'red')
    caption(lab, 'Host 2 dies again…')
    if (!(await pause(1600))) return
    for (const c of CTRS) {
      if (!c.to) continue
      const g = ctr(c.k)
      g.style.transform = `translate(${slotX(c.to.host, c.to.slot) - slotX(c.host, c.slot)}px, 0px)`
      setState(svg, `[data-k=${c.k}b]`, 'warn')
    }
    caption(lab, '…and the orchestrator starts its containers on the healthy servers.')
    if (!(await pause(1400))) return
    for (const c of CTRS) if (c.to) setState(svg, `[data-k=${c.k}b]`, 'up')
    chip(lab, 'recovered', 'green')
    caption(lab, 'Back to 2 web, 2 api and 1 db, in seconds, with nobody awake.')
    if (!(await pause(4500))) return
  })
}
