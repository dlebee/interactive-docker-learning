import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, autoTerm, tryIt, type Pause } from '../ui/watch.ts'

/* Shared bits for the "Running containers" figures -------------------------- */

/** A labelled box. `k` is its handle for the animation. */
export function bx(k: string, x: number, y: number, w: number, label: string, cls = '', h = 36): string {
  return `<g class="bx ${cls}" data-k="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>
    <text x="${x + w / 2}" y="${y + h / 2 + 4.5}">${label}</text></g>`
}

/** Move an SVG element by (dx, dy) from where it was drawn. */
export function move(el: Element, dx: number, dy = 0) {
  ;(el as SVGElement).style.transform = `translate(${dx}px, ${dy}px)`
}

export const ID = {
  web: '7c2f9a41d3e8b56f0a1c4e9d2b7f3a8c6e5d1b0f9a2c4e7d8b3f6a1c0e9d2b5f',
  hello: '3f2b9c1d7e8a',
}

/* ========================================================================== */
/* 1. Your first container                                                    */
/* ========================================================================== */

export const firstContainer: Lesson = {
  id: 'first-container',
  title: 'Your first container',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1>Your first <span class="grad-text">container</span></h1>
      <p class="lead">One command, and a lot happens. Watch what <code>docker run</code> actually does.</p>

      ${watch('lab-first', 'docker run hello-world', firstSvg(), true)}

      ${tryIt(`
docker run hello-world
docker ps -a
`)}

      <div class="list-group">
        <div class="card"><span class="icon">📦</span><h4>Image</h4><p>A read-only package: the app and everything it needs. Like a class.</p></div>
        <div class="card"><span class="icon">▶️</span><h4>Container</h4><p>A running (or stopped) copy of an image. Like an instance. You can make many.</p></div>
      </div>

      <p>Want a shell instead? <code>docker run -it ubuntu bash</code> drops you inside an Ubuntu container.
      Type <code>exit</code> to leave, and the container stops.</p>

      <div class="callout warn">
        <span class="callout-title">On a Mac or Windows</span>
        Docker Desktop runs your containers in a small Linux VM, because they need a Linux kernel.
      </div>

      <p>Next: what happens to a container after it stops.</p>
    `
    return playFirst($(root, '#lab-first'))
  },
}

function firstSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 190" role="img"
      aria-label="docker run looks for the image locally, pulls it from Docker Hub, creates and starts a container, which prints a message and exits.">
    ${GRAD}
    <text class="t-label" x="20" y="20">Docker Hub</text>
    <rect class="zone" data-k="z-hub" x="20" y="30" width="200" height="140" rx="14"/>
    <text class="t-label" x="260" y="20">your images</text>
    <rect class="zone" data-k="z-img" x="260" y="30" width="200" height="140" rx="14"/>
    <text class="t-label" x="500" y="20">your containers</text>
    <rect class="zone" data-k="z-ctr" x="500" y="30" width="200" height="140" rx="14"/>

    ${bx('hub', 40, 82, 160, 'hello-world')}
    <text class="t-mid appear" data-k="empty" x="360" y="105">(none yet)</text>
    <g class="appear" data-k="img">${bx('img-b', 280, 82, 160, 'hello-world', 'up')}</g>
    <g class="appear" data-k="ctr">${bx('ctr-b', 520, 82, 160, 'eager_turing')}
      <text class="t-mid" data-k="ctr-status" x="600" y="146"></text></g>

    <path class="arrow" data-k="a1" d="M204 100 H272"/>
    <path class="arrow" data-k="a2" d="M444 100 H512"/>
    <circle class="packet" data-k="pkt" cx="120" cy="100" r="7" style="opacity:0"/>
  </svg>`
}

function playFirst(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const pkt = $(svg, '[data-k=pkt]')
  const status = $(svg, '[data-k=ctr-status]')
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=img], [data-k=ctr]', false)
    show(svg, '[data-k=empty]')
    setState(svg, '[data-k=ctr-b]', '')
    svg.querySelectorAll('.zone, .arrow').forEach((e) => e.classList.remove('lit'))
    pkt.style.opacity = '0'
    move(pkt, 0)
    status.textContent = ''
    chip(lab, 'ready')
    caption(lab, 'Watch: one command.')
    if (!(await term.type('docker run hello-world', pause))) return

    $(svg, '[data-k=z-img]').classList.add('lit')
    caption(lab, 'First, Docker looks for the image on your machine. It isn’t there…')
    term.print("Unable to find image 'hello-world:latest' locally", 'dim')
    if (!(await pause(2200))) return

    $(svg, '[data-k=z-hub]').classList.add('lit')
    $(svg, '[data-k=a1]').classList.add('lit')
    chip(lab, 'pulling', 'amber')
    caption(lab, '…so it pulls it from Docker Hub.')
    term.print('latest: Pulling from library/hello-world\nc1ec31eb5944: Pull complete', 'dim')
    pkt.style.opacity = '1'
    move(pkt, 240)
    if (!(await pause(1100))) return
    pkt.style.opacity = '0'
    show(svg, '[data-k=empty]', false)
    show(svg, '[data-k=img]')
    term.print('Digest: sha256:d211f485f2dd1dee4…\nStatus: Downloaded newer image for hello-world:latest', 'dim')
    if (!(await pause(1800))) return

    $(svg, '[data-k=z-ctr]').classList.add('lit')
    $(svg, '[data-k=a2]').classList.add('lit')
    show(svg, '[data-k=ctr]')
    setState(svg, '[data-k=ctr-b]', 'up')
    status.textContent = 'Up'
    chip(lab, 'Up', 'green')
    caption(lab, 'It creates a container from the image, gives it a random name, and starts it.')
    if (!(await pause(2200))) return

    term.print('\nHello from Docker!\nThis message shows that your installation appears to be working correctly.\n')
    caption(lab, 'The program prints its message and ends. So the container stops too.')
    if (!(await pause(1600))) return
    setState(svg, '[data-k=ctr-b]', 'lit')
    status.textContent = 'Exited (0)'
    chip(lab, 'Exited (0)')
    if (!(await pause(1600))) return

    if (!(await term.type('docker ps -a', pause))) return
    term.print(
      'CONTAINER ID   IMAGE         COMMAND    CREATED          STATUS                      PORTS     NAMES\n' +
        `${ID.hello}   hello-world   "/hello"   12 seconds ago   Exited (0) 10 seconds ago             eager_turing`,
    )
    caption(lab, 'The stopped container is still there. And the image stays too, so next time there’s no download.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 2. The container lifecycle                                                 */
/* ========================================================================== */

export const lifecycle: Lesson = {
  id: 'lifecycle',
  title: 'The container lifecycle',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1>The container <span class="grad-text">lifecycle</span></h1>
      <p class="lead">A container moves through a few states. Each command moves it one step.</p>

      ${watch('lab-life', 'Created → Up → Exited', lifeSvg(), true)}

      ${tryIt(`
docker create --name web nginx
docker start web
docker ps
docker stop web
docker start web
docker stop web
docker rm web
`)}

      <p><code>docker run</code> is just <code>create</code> + <code>start</code> in one go. The flags you'll use most:</p>
      <table class="simple">
        <tbody>
          <tr><td><code>-d</code></td><td>Run in the background (detached).</td></tr>
          <tr><td><code>--name web</code></td><td>Pick the name instead of a random one.</td></tr>
          <tr><td><code>--rm</code></td><td>Delete the container as soon as it exits.</td></tr>
          <tr><td><code>--restart unless-stopped</code></td><td>Start it again if it crashes or the machine reboots.</td></tr>
        </tbody>
      </table>
      <p>And to see what it's printing: <code>docker logs -f web</code>.</p>

      <p>Next: where images come from, and what's in their names.</p>
    `
    return playLife($(root, '#lab-life'))
  },
}

function lifeSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 200" role="img"
      aria-label="A container named web goes from Created to Up with start, to Exited with stop, back to Up with start, and is deleted with rm.">
    ${GRAD}
    ${bx('s-created', 30, 72, 150, 'Created', '', 44)}
    ${bx('s-up', 285, 72, 150, 'Up', '', 44)}
    ${bx('s-exited', 540, 72, 150, 'Exited', '', 44)}
    <g class="appear" data-k="gone">${bx('s-gone', 540, 152, 150, 'deleted', 'err', 34)}</g>

    <path class="arrow" data-k="a-start" d="M184 94 H279"/>
    <text class="t-mid" x="232" y="86">start</text>
    <path class="arrow" data-k="a-stop" d="M439 94 H534"/>
    <text class="t-mid" x="487" y="86">stop</text>
    <path class="arrow" data-k="a-restart" d="M600 68 Q 487 18 375 68"/>
    <text class="t-mid" x="487" y="36">start</text>
    <path class="arrow" data-k="a-rm" d="M615 120 V146"/>
    <text x="626" y="138">rm</text>
  </svg>`
}

function playLife(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const states = ['s-created', 's-up', 's-exited']
  const at = (k: string | null, st: 'warn' | 'up' | 'lit' = 'lit') => {
    states.forEach((s) => setState(svg, `[data-k=${s}]`, s === k ? st : ''))
  }
  const arrow = (k: string | null) =>
    svg.querySelectorAll('.arrow').forEach((a) => a.classList.toggle('lit', (a as SVGElement).dataset.k === k))

  const step = async (pause: Pause, cmd: string, out: string, k: string | null, st: 'warn' | 'up' | 'lit', a: string | null, chipText: string, tone: '' | 'blue' | 'green' | 'amber', cap: string) => {
    if (!(await term.type(cmd, pause))) return false
    term.print(out)
    arrow(a)
    at(k, st)
    chip(lab, chipText, tone)
    caption(lab, cap)
    return pause(2600)
  }

  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    at(null)
    arrow(null)
    show(svg, '[data-k=gone]', false)
    chip(lab, 'no container')
    caption(lab, 'Let’s walk one container, named web, through its life.')
    if (!(await pause(1200))) return
    if (!(await step(pause, 'docker create --name web nginx', ID.web, 's-created', 'warn', null, 'Created', 'amber', 'create makes the container but doesn’t run it.'))) return
    if (!(await step(pause, 'docker start web', 'web', 's-up', 'up', 'a-start', 'Up', 'green', 'start runs it. nginx is now serving.'))) return
    if (!(await step(pause, 'docker stop web', 'web', 's-exited', 'lit', 'a-stop', 'Exited (0)', '', 'stop asks it to shut down. It still exists, with its files.'))) return
    if (!(await step(pause, 'docker start web', 'web', 's-up', 'up', 'a-restart', 'Up', 'green', 'start again: same container, same files, running again.'))) return
    if (!(await step(pause, 'docker stop web', 'web', 's-exited', 'lit', 'a-stop', 'Exited (0)', '', 'Stopped again…'))) return
    if (!(await term.type('docker rm web', pause))) return
    term.print('web')
    arrow('a-rm')
    at(null)
    show(svg, '[data-k=gone]')
    chip(lab, 'deleted', 'red')
    caption(lab, '…and rm deletes it for good, along with anything it wrote.')
    if (!(await pause(4000))) return
  })
}

/* ========================================================================== */
/* 3. Images                                                                  */
/* ========================================================================== */

export const images: Lesson = {
  id: 'images',
  title: 'Images',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1><span class="grad-text">Images</span></h1>
      <p class="lead">An image name has a <strong>tag</strong>, like <code>nginx:1.27</code>. Tags are labels,
      and labels can move.</p>

      ${watch('lab-images', 'Same name, different image', imagesSvg(), true)}

      <div class="list-group">
        <div class="card"><span class="icon">🏷️</span><h4>Tag</h4><p><code>nginx:1.27</code>. Easy to read. The image behind it can change.</p></div>
        <div class="card"><span class="icon">🔒</span><h4>Digest</h4><p><code>nginx@sha256:3b25…</code>. A fingerprint of the exact image. Never changes.</p></div>
        <div class="card"><span class="icon">🥞</span><h4>Layers</h4><p>Images are stacks of layers, shared between images to save space.</p></div>
      </div>

      <div class="callout warn">
        <span class="callout-title">latest isn't "newest"</span>
        No tag means <code>:latest</code>, which is just a tag name the publisher moves around. Pin a version so
        every machine runs the same thing.
      </div>

      <p>Ask for exactly what you want. The same goes for <code>docker run</code>:</p>
      <table class="simple">
        <tbody>
          <tr><td><code>docker pull nginx</code></td><td>Whatever <code>latest</code> points to today.</td></tr>
          <tr><td><code>docker pull nginx:1.27</code></td><td>A specific version. The usual choice.</td></tr>
          <tr><td><code>docker pull nginx:1.27-alpine</code></td><td>A variant: same version, smaller Alpine base.</td></tr>
          <tr><td><code>docker pull nginx@sha256:3b25…</code></td><td>The exact image, byte for byte. Can never change.</td></tr>
        </tbody>
      </table>
      <p>The tags an image offers are listed on its Docker Hub page, e.g.
      <a href="https://hub.docker.com/_/nginx/tags" target="_blank" rel="noopener">nginx's tags</a>.</p>

      ${watch('lab-pull', 'Pull exactly what you want', pullSvg(), true)}

      ${tryIt(`
docker pull nginx
docker pull nginx:1.27
docker pull nginx:1.27-alpine
docker images nginx
`)}

      <h2 id="multi-arch">One name, many architectures</h2>
      <p>Your laptop might have an Apple silicon (arm64) chip, and your server an Intel or AMD (amd64) one. They
      can't run the same binary. So most images are <strong>multi-architecture</strong>: one name points to an
      <strong>index</strong> with one image per platform, and <code>docker pull</code> picks yours.</p>

      ${archDiagram()}

      ${tryIt(`
# the platforms an image offers
docker buildx imagetools inspect nginx:1.27
# the one you got
docker image inspect nginx:1.27 --format '{{.Os}}/{{.Architecture}}'
# ask for another one (runs slower, under emulation)
docker run --rm --platform linux/amd64 alpine uname -m
`)}

      <div class="callout warn">
        <span class="callout-title">“no matching manifest”?</span>
        That image wasn't built for your machine's architecture. Look for another tag, or run it with
        <code>--platform linux/amd64</code> under emulation. Building multi-architecture images yourself is covered
        in Advanced.
      </div>

      <p>Clean up with <code>docker rmi nginx:1.27</code>, or <code>docker image prune</code> for unused ones.</p>

      <p>Next: reaching a container from your browser.</p>
    `
    const stopA = playImages($(root, '#lab-images'))
    const stopB = playPull($(root, '#lab-pull'))
    return () => {
      stopA()
      stopB()
    }
  },
}

/* Second figure: pulling a version, a variant, and a digest ---------------- */

const HUB_ROWS = [
  { k: 'h0', label: 'nginx:1.27 · 192MB' },
  { k: 'h1', label: 'nginx:1.27-alpine · 48MB' },
  { k: 'h2', label: 'nginx:1.28 · latest' },
]
const rowY = (i: number) => 52 + i * 50

/** A still picture: one image name, an index, one image per platform, and who gets which. */
function archDiagram(): string {
  return `<figure class="diagram">
    <svg class="fig" viewBox="0 0 720 250" role="img"
      aria-label="The name nginx:1.27 points to an index listing a linux/amd64 image and a linux/arm64 image. An Intel or AMD server pulls the amd64 one; an Apple silicon Mac pulls the arm64 one.">
      ${GRAD}
      ${bx('', 250, 12, 220, 'nginx:1.27', 'lit', 40)}
      <text class="t-label t-blue" x="480" y="37">← an index, one image</text>
      <text class="t-label t-blue" x="494" y="53">per platform</text>
      <path d="M330 56 L195 100" style="stroke:var(--harbor-blue);stroke-width:2;fill:none"/>
      <path d="M390 56 L525 100" style="stroke:var(--harbor-blue);stroke-width:2;fill:none"/>
      ${bx('', 60, 100, 270, 'linux/amd64 · sha256:7a1c…', '', 40)}
      ${bx('', 390, 100, 270, 'linux/arm64 · sha256:c4e8…', '', 40)}
      <path class="arrow lit" d="M195 196 V146"/>
      <path class="arrow lit" d="M525 196 V146"/>
      ${bx('', 60, 198, 270, '🖥️ Intel / AMD server', 'up', 40)}
      ${bx('', 390, 198, 270, '💻 Apple silicon Mac', 'up', 40)}
    </svg>
    <figcaption>Same command on both machines: <code>docker pull nginx:1.27</code>. Each gets the image built for it.</figcaption>
  </figure>`
}

function pullSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 210" role="img"
      aria-label="Three pulls: a specific version, a smaller alpine variant, and an exact digest. Each lands on your machine as exactly the image you asked for.">
    ${GRAD}
    <text class="t-label" x="20" y="22">Docker Hub · nginx</text>
    <rect class="zone" data-k="z-hub" x="20" y="32" width="300" height="164" rx="14"/>
    <text class="t-label" x="400" y="22">your machine</text>
    <rect class="zone" data-k="z-me" x="400" y="32" width="300" height="164" rx="14"/>
    ${HUB_ROWS.map((r, i) => bx(r.k, 40, rowY(i), 260, r.label)).join('')}
    <g class="appear" data-k="l0">${bx('l0b', 420, rowY(0), 260, 'nginx:1.27', 'up')}</g>
    <g class="appear" data-k="l1">${bx('l1b', 420, rowY(1), 260, 'nginx:1.27-alpine', 'up')}</g>
    <text class="t-mid t-green appear" data-k="lock" x="550" y="${rowY(2) + 23}">🔒 digest matches 1.27</text>
    <circle class="packet" data-k="pkt" cx="300" cy="${rowY(0) + 18}" r="7" style="opacity:0"/>
  </svg>`
}

function playPull(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const pkt = $<SVGElement>(svg, '[data-k=pkt]')
  const fly = async (row: number, pause: Pause) => {
    pkt.style.transition = 'none'
    move(pkt, 0, rowY(row) - rowY(0))
    pkt.style.opacity = '1'
    void pkt.getBoundingClientRect()
    pkt.style.transition = ''
    move(pkt, 120, rowY(row) - rowY(0))
    const ok = await pause(900)
    pkt.style.opacity = '0'
    return ok
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=l0], [data-k=l1], [data-k=lock]', false)
    setState(svg, '[data-k^=h]', '')
    chip(lab, 'pinning')
    caption(lab, 'Instead of latest, name the exact image you want.')
    if (!(await pause(1500))) return

    setState(svg, '[data-k=h0]', 'lit')
    if (!(await term.type('docker pull nginx:1.27', pause))) return
    term.print('1.27: Pulling from library/nginx\nDigest: sha256:3b25b682ea82b2db3…\nStatus: Downloaded newer image for nginx:1.27\ndocker.io/library/nginx:1.27', 'dim')
    if (!(await fly(0, pause))) return
    show(svg, '[data-k=l0]')
    caption(lab, 'A version tag. nginx:1.27 means 1.27, today and next year.')
    if (!(await pause(2400))) return

    setState(svg, '[data-k=h0]', '')
    setState(svg, '[data-k=h1]', 'lit')
    if (!(await term.type('docker pull nginx:1.27-alpine', pause))) return
    term.print('1.27-alpine: Pulling from library/nginx\nDigest: sha256:6f3e9b1c2d4a7e80f…\nStatus: Downloaded newer image for nginx:1.27-alpine\ndocker.io/library/nginx:1.27-alpine', 'dim')
    if (!(await fly(1, pause))) return
    show(svg, '[data-k=l1]')
    caption(lab, 'A variant: the same nginx 1.27 on a smaller Alpine base. Four times lighter.')
    if (!(await pause(2600))) return

    setState(svg, '[data-k=h1]', '')
    setState(svg, '[data-k=h0]', 'lit')
    if (!(await term.type('docker pull nginx@sha256:3b25b682ea82b2db3…', pause))) return
    term.print('docker.io/library/nginx@sha256:3b25b682ea82b2db3…: Pulling from library/nginx\nDigest: sha256:3b25b682ea82b2db3…\nStatus: Image is up to date for nginx@sha256:3b25b682ea82b2db3…', 'dim')
    show(svg, '[data-k=lock]')
    chip(lab, 'exact', 'green')
    caption(lab, 'A digest is the image’s fingerprint. It matches the 1.27 you already have, so nothing downloads.')
    if (!(await pause(3000))) return

    setState(svg, '[data-k=h0]', '')
    if (!(await term.type('docker images nginx', pause))) return
    term.print('REPOSITORY   TAG           IMAGE ID       CREATED       SIZE\nnginx        1.27          3b25b682ea82   3 weeks ago   192MB\nnginx        1.27-alpine   6f3e9b1c2d4a   3 weeks ago   47.9MB')
    caption(lab, 'Exactly what you asked for, nothing that can move under you.')
    if (!(await pause(4500))) return
  })
}

function stack(x: number, k: string, digest: string): string {
  return `<g class="appear" data-k="${k}">
    ${[0, 1, 2].map((i) => `<rect x="${x}" y="${86 + i * 20}" width="150" height="17" rx="4" fill="url(#figGrad)" opacity="${0.55 + i * 0.2}"/>`).join('')}
    <text class="t-mid t-label" x="${x + 75}" y="160">${digest}</text></g>`
}

function pill(k: string, x: number, label: string, cls = ''): string {
  return `<g class="bx ${cls} move" data-k="${k}"><rect x="${x}" y="46" width="64" height="26" rx="13"/>
    <text x="${x + 32}" y="63.5">${label}</text></g>`
}

function imagesSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 240" role="img"
      aria-label="In March, nginx latest points to version 1.27 and a laptop pulls it. Later the latest tag moves to 1.28, and a server pulling today gets a different image.">
    ${GRAD}
    ${stack(140, 'imgA', 'sha256:3b25…')}
    ${stack(430, 'imgB', 'sha256:9c1f…')}
    <g class="appear on" data-k="t127">${pill('p127', 140, '1.27')}</g>
    <g class="appear" data-k="t128">${pill('p128', 430, '1.28')}</g>
    ${pill('latest', 226, 'latest', 'lit')}

    <path class="arrow appear" data-k="lnA" d="M160 190 L195 170"/>
    <path class="arrow appear" data-k="lnB" d="M560 190 L520 170"/>
    ${bx('laptop', 40, 194, 220, 'laptop · pulled in March')}
    ${bx('server', 460, 194, 220, 'server · pulled today')}
  </svg>`
}

function playImages(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const latest = $(svg, '[data-k=latest]')
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=imgA]')
    show(svg, '[data-k=imgB], [data-k=t128], [data-k=lnA], [data-k=lnB]', false)
    move(latest, 0)
    setState(svg, '[data-k=laptop], [data-k=server]', '')
    chip(lab, 'March')
    caption(lab, 'In March, nginx 1.27 is the newest. Two tags point at it: 1.27 and latest.')
    if (!(await pause(2200))) return

    setState(svg, '[data-k=laptop]', 'lit')
    if (!(await term.type('docker pull nginx', pause, 'laptop $'))) return
    term.print('Using default tag: latest\nlatest: Pulling from library/nginx\nDigest: sha256:3b25b682ea82b2db3…\nStatus: Downloaded newer image for nginx:latest\ndocker.io/library/nginx:latest', 'dim')
    show(svg, '[data-k=lnA]')
    caption(lab, 'Your laptop pulls nginx. No tag means :latest, so it gets 1.27.')
    if (!(await pause(2800))) return

    chip(lab, 'later', 'amber')
    show(svg, '[data-k=imgB], [data-k=t128]')
    caption(lab, 'Later, nginx 1.28 comes out, and the publisher moves latest to it.')
    if (!(await pause(1200))) return
    move(latest, 290)
    if (!(await pause(2400))) return

    setState(svg, '[data-k=server]', 'lit')
    if (!(await term.type('docker pull nginx', pause, 'server $'))) return
    term.print('Using default tag: latest\nlatest: Pulling from library/nginx\nDigest: sha256:9c1f4f3a0e7d58b21…\nStatus: Downloaded newer image for nginx:latest\ndocker.io/library/nginx:latest', 'dim')
    show(svg, '[data-k=lnB]')
    setState(svg, '[data-k=laptop], [data-k=server]', 'warn')
    chip(lab, 'mismatch', 'red')
    caption(lab, 'Your server pulls the same name today and gets 1.28. Same command, different image.')
    if (!(await pause(3200))) return

    caption(lab, 'Pin a version, like nginx:1.27, and every machine gets the same image.')
    if (!(await term.type('docker images', pause, 'laptop $'))) return
    term.print('REPOSITORY   TAG       IMAGE ID       CREATED       SIZE\nnginx        latest    3b25b682ea82   3 weeks ago   192MB')
    if (!(await pause(4000))) return
  })
}

/* ========================================================================== */
/* 4. Ports                                                                   */
/* ========================================================================== */

export const ports: Lesson = {
  id: 'ports',
  title: 'Ports',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1><span class="grad-text">Ports</span></h1>
      <p class="lead">A container has its own network. To reach it from your browser, you <strong>publish</strong>
      a port: connect one on your machine to one in the container.</p>

      ${watch('lab-ports', '-p 8080:80', portsSvg(), true)}

      ${tryIt(`
docker run -d --name web -p 8080:80 nginx
curl -I localhost:8080
# or open http://localhost:8080 in your browser
docker rm -f web
`)}

      <p>The template to remember:</p>
      <div class="code template"><span class="file">template</span><pre>docker run -p HOST_PORT:CONTAINER_PORT IMAGE
<span class="cm">#             ↑ host    ↑ container</span></pre></div>

      <table class="simple">
        <tbody>
          <tr><td><code>-p 8080:80</code></td><td>Your port 8080 → the container's port 80. Host first, container second.</td></tr>
          <tr><td><code>-p 80</code></td><td>Docker picks a free host port. See it with <code>docker port web</code>.</td></tr>
          <tr><td><code>-p 127.0.0.1:8080:80</code></td><td>Only reachable from your own machine, not your network.</td></tr>
        </tbody>
      </table>

      <div class="callout warn">
        <span class="callout-title">EXPOSE doesn't publish</span>
        <code>EXPOSE 80</code> in an image only documents the port. You still need <code>-p</code>.
      </div>

      <p>Next: how containers talk to each other.</p>
    `
    return playPorts($(root, '#lab-ports'))
  },
}

function portsSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 200" role="img"
      aria-label="A request from the browser to port 8080 is refused until the container is started with -p 8080:80, which connects host port 8080 to container port 80.">
    ${GRAD}
    ${bx('browser', 14, 82, 130, '🌐 browser', '', 40)}
    <rect class="zone" x="200" y="14" width="506" height="172" rx="16"/>
    <text class="t-label" x="220" y="38">your machine</text>
    <rect class="zone-fill" x="430" y="52" width="256" height="118" rx="12"/>
    <text class="t-label" x="446" y="74">container</text>
    <line class="wire appear" data-k="tunnel" x1="264" y1="102" x2="430" y2="102" style="stroke:var(--harbor-blue);stroke-width:3"/>
    ${bx('hp', 200, 86, 64, ':8080', '', 32)}
    ${bx('cp', 430, 86, 52, ':80', '', 32)}
    ${bx('nginx', 520, 84, 140, 'nginx', 'up', 36)}
    <text class="t-mid t-red appear" data-k="x" x="232" y="146">✕ refused</text>

    <!-- The template: -p HOST:CONTAINER, each half pointing at its port -->
    <g class="appear" data-k="tpl">
      <path d="M330 136 L240 121" style="stroke:var(--harbor-blue);stroke-width:1.5;stroke-dasharray:3 4;fill:none"/>
      <path d="M392 136 L452 121" style="stroke:var(--lagoon-cyan);stroke-width:1.5;stroke-dasharray:3 4;fill:none"/>
      <text class="t-end" x="304" y="155" style="font-size:18px;fill:var(--text)">-p</text>
      <text class="t-mid" x="330" y="155" style="font-size:18px;font-weight:600;fill:var(--harbor-blue)">8080</text>
      <text class="t-mid" x="362" y="155" style="font-size:18px;fill:var(--text)">:</text>
      <text class="t-mid" x="392" y="155" style="font-size:18px;font-weight:600;fill:var(--lagoon-cyan)">80</text>
      <text class="t-mid" x="330" y="177" style="font-size:12.5px;fill:var(--harbor-blue)">HOST</text>
      <text class="t-mid" x="392" y="177" style="font-size:12.5px;fill:var(--lagoon-cyan)">CONTAINER</text>
    </g>
    <circle class="packet" data-k="pkt" cx="150" cy="102" r="7" style="opacity:0"/>
  </svg>`
}

function playPorts(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const pkt = $(svg, '[data-k=pkt]')
  const reset = () => {
    pkt.classList.remove('err', 'ok')
    pkt.style.transition = 'none'
    move(pkt, 0)
    pkt.style.opacity = '0'
    void pkt.getBoundingClientRect()
    pkt.style.transition = ''
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    reset()
    show(svg, '[data-k=tunnel], [data-k=x], [data-k=tpl]', false)
    setState(svg, '[data-k=hp], [data-k=cp]', '')
    chip(lab, 'no ports')
    caption(lab, 'nginx listens on port 80, inside the container.')
    if (!(await term.type('docker run -d --name web nginx', pause))) return
    term.print(ID.web)
    if (!(await term.type('curl localhost:8080', pause))) return

    pkt.style.opacity = '1'
    move(pkt, 46)
    if (!(await pause(900))) return
    pkt.classList.add('err')
    setState(svg, '[data-k=hp]', 'err')
    show(svg, '[data-k=x]')
    term.print("curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server", 'err')
    chip(lab, 'refused', 'red')
    caption(lab, 'Nothing on your machine is connected to it, so the request bounces.')
    if (!(await pause(2600))) return

    reset()
    show(svg, '[data-k=x]', false)
    setState(svg, '[data-k=hp]', '')
    if (!(await term.type('docker rm -f web', pause))) return
    term.print('web')
    if (!(await term.type('docker run -d --name web -p 8080:80 nginx', pause))) return
    term.print(ID.web)
    show(svg, '[data-k=tpl]')
    setState(svg, '[data-k=hp], [data-k=cp]', 'lit')
    chip(lab, '-p HOST:CONTAINER')
    caption(lab, 'Read -p as HOST:CONTAINER. Your machine’s port comes first, the container’s second.')
    if (!(await pause(3200))) return
    show(svg, '[data-k=tunnel]')
    chip(lab, '8080→80/tcp')
    caption(lab, 'So -p 8080:80 connects your port 8080 to the container’s port 80.')
    if (!(await pause(2200))) return

    if (!(await term.type('curl -I localhost:8080', pause))) return
    pkt.style.opacity = '1'
    move(pkt, 380)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    move(pkt, 0)
    term.print('HTTP/1.1 200 OK\nServer: nginx/1.27.3', 'ok')
    chip(lab, '200 OK', 'green')
    caption(lab, 'Now the request goes through, and nginx answers.')
    if (!(await pause(4000))) return
  })
}
