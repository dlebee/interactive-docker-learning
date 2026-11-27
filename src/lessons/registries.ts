import type { Lesson } from './types.ts'
import { $, esc } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, autoTerm, tryIt, type Pause } from '../ui/watch.ts'
import { bx, move } from './running1.ts'

/* ========================================================================== */
/* 1. What a registry is                                                      */
/* ========================================================================== */

export const whatRegistry: Lesson = {
  id: 'registry',
  title: 'What a registry is',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Registries</span>
      <h1>What a <span class="grad-text">registry</span> is</h1>
      <p class="lead">A <strong>registry</strong> is a server that stores images. Every <code>docker pull</code>
      downloads from one, and <code>docker push</code> uploads to one. The image's full name says which.</p>

      ${watch('lab-name', 'Reading an image name', nameSvg())}

      <p>Pushing your own image is two steps: <strong>tag</strong> it with the registry's address, then
      <strong>push</strong>. Try it with a registry running on your own machine:</p>
      ${tryIt(`
# a private registry, on your machine, on port 5000
docker run -d --name registry -p 5000:5000 registry:2
# give an image a name that points at it, then push
docker pull nginx:1.27
docker tag nginx:1.27 localhost:5000/acme/shop-web:1.4.0
docker push localhost:5000/acme/shop-web:1.4.0
# pull it back by its full name
docker pull localhost:5000/acme/shop-web:1.4.0
`)}

      <div class="callout">
        <span class="callout-title">docker tag doesn't copy anything</span>
        It adds a second name to the same image. <code>docker images</code> shows both names with the same IMAGE ID.
      </div>

      <p>Next: who's allowed to pull. Public and private registries.</p>
    `
    return playName($(root, '#lab-name'))
  },
}

const CH = 13.2 // character width of 22px JetBrains Mono, in SVG units

type Seg = { text: string; label?: string; implied?: boolean }

/** An image name drawn as segments, with a bracket and a label under each labelled one. */
function nameRow(k: string, segs: Seg[], y: number): string {
  const total = segs.reduce((n, s) => n + s.text.length, 0)
  let x = (720 - total * CH) / 2
  let out = `<g data-k="${k}" class="appear">`
  segs.forEach((s, i) => {
    const w = s.text.length * CH
    const cls = s.implied ? 'appear implied' : ''
    out += `<text class="${cls}" data-seg="${k}-${i}" x="${x}" y="${y}" style="font-size:22px;${s.implied ? 'fill:var(--up-green)' : 'fill:var(--text)'}">${esc(s.text)}</text>`
    if (s.label) {
      out += `<g class="appear seg-label" data-lab="${k}-${i}">
        <path d="M${x + 2} ${y + 10} v6 H${x + w - 2} v-6" style="fill:none;stroke:var(--harbor-blue);stroke-width:1.5"/>
        <text class="t-mid t-blue" x="${x + w / 2}" y="${y + 36}" style="font-size:14px">${esc(s.label)}</text></g>`
    }
    x += w
  })
  return out + '</g>'
}

const SHORT: Seg[] = [
  { text: 'docker.io', label: 'registry', implied: true },
  { text: '/', implied: true },
  { text: 'library', label: 'namespace', implied: true },
  { text: '/', implied: true },
  { text: 'nginx', label: 'repository' },
  { text: ':', implied: true },
  { text: 'latest', label: 'tag', implied: true },
]
const FULL: Seg[] = [
  { text: 'ghcr.io', label: 'registry' },
  { text: '/' },
  { text: 'acme', label: 'namespace' },
  { text: '/' },
  { text: 'shop-web', label: 'repository' },
  { text: ':' },
  { text: '1.4.0', label: 'tag' },
]
const DIGEST: Seg[] = [...FULL, { text: '@sha256:3b25…', label: 'digest' }]

function nameSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 150" role="img"
      aria-label="nginx is short for docker.io/library/nginx:latest. A full name like ghcr.io/acme/shop-web:1.4.0 has a registry, a namespace, a repository and a tag, and can end with a digest.">
    ${GRAD}
    ${nameRow('short', SHORT, 70)}
    ${nameRow('full', FULL, 70)}
    ${nameRow('digest', DIGEST, 70)}
  </svg>`
}

function playName(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const labels = (k: string, on: boolean) => show(svg, `[data-lab^="${k}-"]`, on)
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k], .implied, .seg-label', false)
    show(svg, '[data-k=short]')
    chip(lab, 'docker pull nginx')
    caption(lab, 'You type docker pull nginx. That’s a nickname.')
    if (!(await pause(2600))) return

    show(svg, '[data-k=short] .implied')
    chip(lab, 'filled in', 'green')
    caption(lab, 'Docker fills in the rest: Docker Hub (docker.io), the official images (library), and the latest tag.')
    if (!(await pause(3600))) return
    labels('short', true)
    caption(lab, 'Every image name has the same parts.')
    if (!(await pause(3200))) return

    show(svg, '[data-k=short]', false)
    show(svg, '[data-k=full]')
    chip(lab, 'your own image')
    caption(lab, 'Your own images spell it out: GitHub’s registry, your organization, the repository, the version.')
    if (!(await pause(1400))) return
    labels('full', true)
    if (!(await pause(3600))) return

    show(svg, '[data-k=full]', false)
    show(svg, '[data-k=digest]')
    labels('digest', true)
    chip(lab, 'pinned', 'green')
    caption(lab, 'Add a digest to pin the exact image, byte for byte.')
    if (!(await pause(4200))) return
  })
}

/* ========================================================================== */
/* 2. Public vs private                                                       */
/* ========================================================================== */

export const publicPrivate: Lesson = {
  id: 'public-private',
  title: 'Public vs private',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Registries</span>
      <h1>Public vs <span class="grad-text">private</span></h1>
      <p class="lead">Anyone can pull from a <strong>public</strong> repository. A <strong>private</strong> one
      only lets in people and machines that log in.</p>

      ${watch('lab-pubpriv', 'Who gets in?', pubSvg())}

      <table class="simple">
        <thead><tr><th>Registry</th><th>Good for</th></tr></thead>
        <tbody>
          <tr><td><strong>Docker Hub</strong> · <code>docker.io</code></td><td>Official images, open source. Public and private repositories.</td></tr>
          <tr><td><strong>GitHub</strong> · <code>ghcr.io</code></td><td>Code already on GitHub. Access follows your repository permissions.</td></tr>
          <tr><td><strong>Quay</strong> · <code>quay.io</code></td><td>Red Hat's public and private registry.</td></tr>
          <tr><td><strong>Your cloud</strong></td><td>AWS ECR, Azure ACR, Google Artifact Registry: private, next to your servers.</td></tr>
          <tr><td><strong>Self-hosted</strong></td><td><a href="https://goharbor.io/" target="_blank" rel="noopener">Harbor</a>, or the plain <code>registry:2</code> image.</td></tr>
        </tbody>
      </table>

      <div class="callout warn">
        <span class="callout-title">Docker Hub has pull limits</span>
        Anonymous and free accounts can only pull so many images per hour. Logging in raises the limit. The numbers
        change, so check <a href="https://docs.docker.com/docker-hub/usage/" target="_blank" rel="noopener">Docker's usage page</a>.
      </div>

      <p>Next: logging in, so you can pull private images.</p>
    `
    return playPub($(root, '#lab-pubpriv'))
  },
}

function pubSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 250" role="img"
      aria-label="Anyone can pull nginx from the public Docker Hub. A stranger is denied by the private acme registry. A logged-in teammate gets in.">
    ${GRAD}
    ${bx('pub', 40, 24, 280, '🌍 public · docker.io/library/nginx', '', 48)}
    ${bx('priv', 400, 24, 280, '🔒 private · ghcr.io/acme/shop-web', '', 48)}
    ${bx('anyone', 110, 190, 150, '🙋 anyone', '', 40)}
    ${bx('mate', 440, 190, 200, '🧑‍💻 teammate · logged in', '', 40)}
    <text class="t-mid t-red appear" data-k="denied" x="482" y="150">✕ denied</text>
    <circle class="packet" data-k="pkt" cx="185" cy="186" r="7" style="opacity:0"/>
  </svg>`
}

function playPub(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const pkt = $<SVGElement>(svg, '[data-k=pkt]')
  const from = (x: number, y: number) => {
    pkt.style.transition = 'none'
    pkt.style.transform = ''
    pkt.setAttribute('cx', String(x))
    pkt.setAttribute('cy', String(y))
    pkt.classList.remove('ok', 'err')
    pkt.style.opacity = '1'
    void pkt.getBoundingClientRect()
    pkt.style.transition = ''
  }
  return autoplay(lab, async (pause: Pause) => {
    pkt.style.opacity = '0'
    show(svg, '[data-k=denied]', false)
    setState(svg, '[data-k=pub], [data-k=priv], [data-k=anyone], [data-k=mate]', '')
    chip(lab, 'two registries')
    caption(lab, 'A public repository on Docker Hub, and acme’s private one on GitHub.')
    if (!(await pause(2600))) return

    setState(svg, '[data-k=anyone]', 'lit')
    from(185, 186)
    if (!(await pause(60))) return
    move(pkt, -5, -110)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    setState(svg, '[data-k=pub]', 'up')
    chip(lab, 'public', 'green')
    caption(lab, 'Anyone can pull from a public repository. No account needed.')
    if (!(await pause(2800))) return

    setState(svg, '[data-k=pub]', '')
    from(260, 196)
    if (!(await pause(60))) return
    move(pkt, 160, -60)
    if (!(await pause(1000))) return
    pkt.classList.add('err')
    setState(svg, '[data-k=priv]', 'err')
    show(svg, '[data-k=denied]')
    chip(lab, 'denied', 'red')
    caption(lab, 'The same person, trying acme’s private repository: denied.')
    if (!(await pause(2800))) return

    setState(svg, '[data-k=anyone], [data-k=priv]', '')
    show(svg, '[data-k=denied]', false)
    setState(svg, '[data-k=mate]', 'lit')
    from(540, 186)
    if (!(await pause(60))) return
    move(pkt, 0, -110)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    setState(svg, '[data-k=priv]', 'up')
    chip(lab, 'logged in', 'green')
    caption(lab, 'A teammate who logged in gets through. Next lesson: how that login works.')
    if (!(await pause(4200))) return
  })
}

/* ========================================================================== */
/* 3. Pulling private images                                                  */
/* ========================================================================== */

export const privatePull: Lesson = {
  id: 'private-pull',
  title: 'Pulling private images',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Registries</span>
      <h1>Pulling <span class="grad-text">private</span> images</h1>
      <p class="lead">Log in once with <code>docker login</code>. After that, every pull and push to that registry
      just works, from the CLI and from Compose.</p>

      ${watch('lab-login', 'Denied, log in, pulled', loginSvg(), true)}

      ${tryIt(`
# use a token, not your password, and pass it on stdin so it's not in your shell history
echo "$GITHUB_TOKEN" | docker login ghcr.io -u acme-bot --password-stdin
docker pull ghcr.io/acme/shop-web:1.4.0
# done with it
docker logout ghcr.io
`)}

      <div class="list-group">
        <div class="card"><span class="icon">🔑</span><h4>Use a token</h4><p>Create a token with read access only (GitHub: a personal access token with <code>read:packages</code>). Easy to revoke.</p></div>
        <div class="card"><span class="icon">🗄️</span><h4>Where the login is kept</h4><p>In your system's keychain through a <strong>credential helper</strong>, or in <code>~/.docker/config.json</code>.</p></div>
        <div class="card"><span class="icon">🧩</span><h4>Compose uses it too</h4><p><code>image: ghcr.io/acme/shop-web:1.4.0</code> just works once you're logged in.</p></div>
        <div class="card"><span class="icon">🤖</span><h4>In CI</h4><p>Log in at the start of the job with a short-lived token your CI provides.</p></div>
      </div>

      <div class="callout warn">
        <span class="callout-title">config.json isn't a safe</span>
        Without a credential helper, the login sits in <code>~/.docker/config.json</code> as base64, which is not
        encryption. Docker Desktop sets up a helper for you. On Linux servers, install one or protect that file.
      </div>

      <p>Next: when one machine isn't enough.</p>
    `
    return playLogin($(root, '#lab-login'))
  },
}

function loginSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 150" role="img"
      aria-label="Your laptop tries to pull from the private registry and is denied. After docker login, a key is stored, and the pull goes through.">
    ${GRAD}
    ${bx('laptop', 30, 50, 200, '💻 your laptop', '', 48)}
    <g class="appear" data-k="key">
      <text class="t-mid t-green" x="130" y="128" style="font-size:12.5px">🔑 login saved</text></g>
    ${bx('reg', 470, 50, 220, '🔒 ghcr.io/acme', '', 48)}
    <path class="arrow" d="M234 74 H464"/>
    <text class="t-mid t-red appear" data-k="denied" x="350" y="58">✕ unauthorized</text>
    <circle class="packet" data-k="pkt" cx="236" cy="74" r="7" style="opacity:0"/>
  </svg>`
}

function playLogin(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const pkt = $<SVGElement>(svg, '[data-k=pkt]')
  const reset = () => {
    pkt.style.transition = 'none'
    pkt.style.transform = ''
    pkt.classList.remove('ok', 'err')
    pkt.style.opacity = '0'
    void pkt.getBoundingClientRect()
    pkt.style.transition = ''
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    reset()
    show(svg, '[data-k=key], [data-k=denied]', false)
    setState(svg, '[data-k=laptop], [data-k=reg]', '')
    chip(lab, 'not logged in')
    caption(lab, 'Pull a private image, without logging in first.')
    if (!(await term.type('docker pull ghcr.io/acme/shop-web:1.4.0', pause))) return
    pkt.style.opacity = '1'
    move(pkt, 110)
    if (!(await pause(800))) return
    pkt.classList.add('err')
    show(svg, '[data-k=denied]')
    setState(svg, '[data-k=reg]', 'err')
    term.print('Error response from daemon: Head "https://ghcr.io/v2/acme/shop-web/manifests/1.4.0": unauthorized', 'err')
    chip(lab, 'unauthorized', 'red')
    caption(lab, 'The registry doesn’t know who you are, so it says no.')
    if (!(await pause(2800))) return

    reset()
    show(svg, '[data-k=denied]', false)
    setState(svg, '[data-k=reg]', '')
    if (!(await term.type('echo "$GITHUB_TOKEN" | docker login ghcr.io -u acme-bot --password-stdin', pause))) return
    term.print('Login Succeeded', 'ok')
    show(svg, '[data-k=key]')
    setState(svg, '[data-k=laptop]', 'lit')
    chip(lab, 'logged in', 'green')
    caption(lab, 'docker login checks your token with the registry and saves the login on your machine.')
    if (!(await pause(2800))) return

    if (!(await term.type('docker pull ghcr.io/acme/shop-web:1.4.0', pause))) return
    pkt.style.opacity = '1'
    move(pkt, 232)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    setState(svg, '[data-k=reg]', 'up')
    term.print('1.4.0: Pulling from acme/shop-web\nDigest: sha256:9c1f4f3a0e7d58b21…\nStatus: Downloaded newer image for ghcr.io/acme/shop-web:1.4.0\nghcr.io/acme/shop-web:1.4.0', 'dim')
    caption(lab, 'Same command, and this time Docker sends your login along. Pulled.')
    if (!(await pause(4500))) return
  })
}
