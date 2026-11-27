import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, tryIt, type Pause } from '../ui/watch.ts'
import { bx, move } from './running1.ts'
import { yamlBlock } from './compose.ts'

const EYEBROW = '<span class="eyebrow">Securing images</span>'

/** Set the text and tone of an SVG text element. */
function say(svg: Element, k: string, text: string, tone: '' | 'green' | 'amber' | 'red' | 'blue' = '') {
  const t = $(svg, `[data-k=${k}]`)
  t.textContent = text
  t.setAttribute('class', `t-mid ${tone ? `t-${tone}` : ''}`)
}

/* ========================================================================== */
/* 1. Pinning what you build on                                               */
/* ========================================================================== */

export const secPinning: Lesson = {
  id: 'pinning',
  title: 'Pinning what you build on',
  render(root) {
    root.innerHTML = `
      ${EYEBROW}
      <h1><span class="grad-text">Pinning</span> what you build on</h1>
      <p class="lead">Your image is mostly other people's work: a base image and a pile of dependencies. A tag like
      <code>node:22-alpine</code> can point to a different image tomorrow. A <strong>digest</strong> can't.</p>

      ${watch('lab-pin', 'The tag moves. Does your build?', pinSvg())}

      <p>Find the digest behind a tag:</p>
      ${tryIt(`
docker buildx imagetools inspect node:22-alpine --format '{{.Manifest.Digest}}'
`)}
      <p>Then put it after the tag. Keep the tag: it tells humans what the digest is.</p>
      <div class="code template"><span class="file">Dockerfile · same idea in every language</span><pre>FROM node:22-alpine@sha256:&lt;the digest you just looked up&gt;
FROM python:3.13-slim@sha256:&lt;digest&gt;
FROM golang:1.23@sha256:&lt;digest&gt;
FROM gcr.io/distroless/static-debian12@sha256:&lt;digest&gt;</pre></div>

      <h2 id="updates">Pinned doesn't mean frozen</h2>
      <p>A pin that never moves misses security patches. Let a bot propose the updates, so every change is a
      commit you can review and test. With GitHub's Dependabot:</p>
      ${yamlBlock(`
version: 2
updates:
  - package-ecosystem: docker
    directory: /
    schedule:
      interval: weekly
`, '.github/dependabot.yml')}
      <p><a href="https://docs.renovatebot.com/" target="_blank" rel="noopener">Renovate</a> does the same job and
      works outside GitHub too.</p>

      <h2 id="deps">Pin your dependencies too</h2>
      <table class="simple">
        <thead><tr><th>Language</th><th>Install exactly what the lock file says</th></tr></thead>
        <tbody>
          <tr><td>Node</td><td><code>npm ci</code>, never <code>npm install</code>. Commit <code>package-lock.json</code>.</td></tr>
          <tr><td>Python</td><td><code>pip install --require-hashes -r requirements.txt</code>, or <code>uv sync --frozen</code> / <code>poetry install</code> with a committed lock file.</td></tr>
          <tr><td>Go</td><td>Automatic: <code>go.sum</code> holds a checksum for every module. Commit it.</td></tr>
          <tr><td>Java</td><td>Fixed versions in <code>pom.xml</code>; Gradle has dependency locking.</td></tr>
          <tr><td>.NET</td><td><code>dotnet restore --locked-mode</code> with <code>packages.lock.json</code>.</td></tr>
          <tr><td>Rust</td><td><code>cargo build --locked</code>. Commit <code>Cargo.lock</code>.</td></tr>
        </tbody>
      </table>

      <div class="callout">
        <span class="callout-title">What about apt and apk packages?</span>
        Pinning each OS package version tends to break, because distributions remove old versions. Pin the base image
        by digest instead, and let the bot move it.
      </div>

      <p>Next: keeping secrets out of your images.</p>
    `
    return playPin($(root, '#lab-pin'))
  },
}

function pinSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 270" role="img"
      aria-label="The tag node:22-alpine points to image A, then the publisher moves it to image B. An unpinned build silently gets B. A build pinned by digest keeps A, until a bot opens a pull request to move the pin.">
    ${GRAD}
    <g class="bx lit move" data-k="tag"><rect x="130" y="10" width="180" height="28" rx="14"/><text x="220" y="29">node:22-alpine</text></g>
    ${bx('imgA', 110, 54, 220, 'image A · sha256:3b25…', '', 40)}
    <g class="appear" data-k="imgB">${bx('imgBb', 390, 54, 220, 'image B · sha256:9c1f…', '', 40)}</g>

    <text class="t-label" x="14" y="136">not pinned</text>
    ${bx('b1', 14, 144, 330, 'FROM node:22-alpine', '', 40)}
    <text data-k="r1" class="t-mid" x="179" y="208"></text>

    <text class="t-label" x="376" y="136">pinned by digest</text>
    ${bx('b2', 376, 144, 330, 'FROM node:22-alpine@sha256:3b25…', '', 40)}
    <text data-k="r2" class="t-mid" x="541" y="208"></text>

    <g class="appear" data-k="pr">${bx('prb', 376, 224, 330, '🤖 pull request: move pin to 9c1f…', 'lit', 36)}</g>
  </svg>`
}

function playPin(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const tag = $(svg, '[data-k=tag]')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k=imgB], [data-k=pr]', false)
    move(tag, 0)
    setState(svg, '[data-k=b1], [data-k=b2]', '')
    $(svg, '[data-k=b2] text').textContent = 'FROM node:22-alpine@sha256:3b25…'
    say(svg, 'r1', 'builds on image A', 'green')
    say(svg, 'r2', 'builds on image A', 'green')
    chip(lab, 'today')
    caption(lab, 'Today the tag points to image A. Both Dockerfiles build on it, and your tests pass.')
    if (!(await pause(3200))) return

    show(svg, '[data-k=imgB]')
    if (!(await pause(700))) return
    move(tag, 280)
    chip(lab, 'tag moved', 'amber')
    caption(lab, 'The publisher pushes image B and moves the tag. Maybe a patch. Maybe a stolen account.')
    if (!(await pause(3200))) return

    say(svg, 'r1', 'builds on image B · nobody noticed', 'amber')
    setState(svg, '[data-k=b1]', 'warn')
    caption(lab, 'Not pinned: your next build quietly uses B. No commit, no review, and yesterday’s build can’t be repeated.')
    if (!(await pause(3600))) return

    say(svg, 'r2', 'still builds on image A', 'green')
    setState(svg, '[data-k=b2]', 'up')
    chip(lab, 'pinned', 'green')
    caption(lab, 'Pinned: a digest names one exact image. The tag can move all it wants.')
    if (!(await pause(3200))) return

    show(svg, '[data-k=pr]')
    chip(lab, 'bot proposes')
    caption(lab, 'A bot notices the new image and opens a pull request. Your tests run against B before anything changes.')
    if (!(await pause(3400))) return
    $(svg, '[data-k=b2] text').textContent = 'FROM node:22-alpine@sha256:9c1f…'
    say(svg, 'r2', 'builds on image B · reviewed and tested', 'green')
    chip(lab, 'updated on your terms', 'green')
    caption(lab, 'You merge it. You got the update too, but as a change you chose, in your history.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 2. Keeping secrets out of images                                           */
/* ========================================================================== */

const IGNORE_DENY = `
.git
.env
.env.*
*.pem
*.key
node_modules
.npmrc
coverage
`
const IGNORE_ALLOW = `
# ignore everything…
*
# …then allow only what the image needs
!package.json
!package-lock.json
!server.js
!src/
`
const LEAKY = `
FROM alpine:3.20
ARG NPM_TOKEN
RUN echo "installing with $NPM_TOKEN" > /dev/null
`
const SECRET_DOCKERFILE = `
# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.js"]
`

export const secLeaks: Lesson = {
  id: 'image-secrets',
  title: 'Keeping secrets out of images',
  render(root) {
    root.innerHTML = `
      ${EYEBROW}
      <h1>Keeping <span class="grad-text">secrets</span> out of images</h1>
      <p class="lead">An image is a stack of layers, and layers are forever. Deleting a file in a later step hides
      it, but the layer that added it still ships with the image.</p>

      ${watch('lab-leak', 'Deleted isn’t gone', leakSvg())}

      <h2 id="dockerignore">.dockerignore: your first line of defence</h2>
      <p><code>COPY . .</code> sends your whole folder to the build. <code>.dockerignore</code> decides what never
      leaves your machine. The usual way lists what to keep out:</p>
      ${yamlBlock(IGNORE_DENY, '.dockerignore')}
      <p>For an image you maintain for others, flip it around: ignore everything, then allow what the image needs.
      A new secret file can't slip in by accident.</p>
      ${yamlBlock(IGNORE_ALLOW, '.dockerignore · allow-list')}

      <h2 id="build-args">Build arguments leak too</h2>
      <p>See it for yourself. Save this as <code>Dockerfile</code> in an empty folder:</p>
      ${yamlBlock(LEAKY, 'Dockerfile')}
      ${tryIt(`
docker build --build-arg NPM_TOKEN=abc123 -t leaky .
# the token is right there, for anyone who has the image
docker history --no-trunc leaky | grep NPM_TOKEN
`)}

      <h2 id="secret-mounts">The right way: secret mounts</h2>
      <p>A <strong>secret mount</strong> makes a file available to one <code>RUN</code> step only. It's never
      written to a layer and never shows in the history. Here, a private npm registry token:</p>
      ${yamlBlock(SECRET_DOCKERFILE, 'Dockerfile')}
      ${tryIt(`
docker build --secret id=npmrc,src=$HOME/.npmrc -t shop-web:1.1 .
# what actually ended up in the image
docker run --rm shop-web:1.1 ls -la /app
`)}
      <p>It works the same for any language: mount <code>pip.conf</code>, <code>settings.xml</code>,
      <code>nuget.config</code> or a <code>.netrc</code> the same way.</p>

      <div class="callout danger">
        <span class="callout-title">Already pushed a secret?</span>
        Removing it from the image isn't enough: someone may have pulled it. Revoke the secret and create a new one.
      </div>

      <p>Next: finding known vulnerabilities, with Trivy and Docker Scout.</p>
    `
    return playLeak($(root, '#lab-leak'))
  },
}

function leakSvg(): string {
  const layer = (k: string, i: number, label: string) => bx(k, 376, 176 - i * 50, 330, label, '', 40)
  return `<svg class="fig" viewBox="0 0 720 250" role="img"
      aria-label="COPY adds a layer that contains the .env file. A later RUN rm only hides it: anyone with the image can open the earlier layer and read it. With a .dockerignore, the file never enters the image.">
    ${GRAD}
    <rect class="term-bg" x="14" y="26" width="330" height="140" rx="12"/>
    <text class="term-title" x="30" y="48">Dockerfile</text>
    <text x="30" y="78" style="font-size:13px;fill:#d5e1f5">FROM node:22-alpine</text>
    <text x="30" y="106" style="font-size:13px;fill:#d5e1f5">COPY . .</text>
    <text data-k="rm" x="30" y="134" style="font-size:13px;fill:#d5e1f5">RUN rm .env</text>
    <g class="appear" data-k="ignore">${bx('ignoreb', 14, 184, 330, '📄 .dockerignore:  .env', 'up', 40)}</g>

    <text class="t-title" x="376" y="18">image layers</text>
    ${layer('l0', 0, 'node:22-alpine')}
    <g class="appear" data-k="g1">${layer('l1', 1, 'COPY . .  →  code + 🔑 .env')}</g>
    <g class="appear" data-k="g2">${layer('l2', 2, 'RUN rm .env  →  “deleted” marker')}</g>
    <text data-k="verdict" class="t-mid" x="541" y="240"></text>
  </svg>`
}

function playLeak(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const l1 = () => $(svg, '[data-k=l1] text')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k=g1], [data-k=g2], [data-k=ignore]', false)
    setState(svg, '[data-k=l1], [data-k=l2]', '')
    l1().textContent = 'COPY . .  →  code + 🔑 .env'
    $(svg, '[data-k=rm]').style.opacity = '1'
    say(svg, 'verdict', '')
    chip(lab, 'building')
    caption(lab, 'Your folder has a .env file with a password in it. COPY . . copies everything.')
    if (!(await pause(1600))) return
    show(svg, '[data-k=g1]')
    setState(svg, '[data-k=l1]', 'warn')
    if (!(await pause(2600))) return

    show(svg, '[data-k=g2]')
    caption(lab, 'You notice, and add RUN rm .env. The file is gone from the final filesystem…')
    if (!(await pause(3000))) return

    setState(svg, '[data-k=l1]', 'err')
    say(svg, 'verdict', '🔓 anyone with the image can open that layer', 'red')
    chip(lab, 'leaked', 'red')
    caption(lab, '…but the layer that added it is still in the image. docker save, unpack, and there’s your password.')
    if (!(await pause(4200))) return

    // The fix
    show(svg, '[data-k=g2]', false)
    $(svg, '[data-k=rm]').style.opacity = '0.25'
    show(svg, '[data-k=ignore]')
    l1().textContent = 'COPY . .  →  code only'
    setState(svg, '[data-k=l1]', 'up')
    say(svg, 'verdict', '🔒 the secret never entered the build', 'green')
    chip(lab, '.dockerignore', 'green')
    caption(lab, 'The fix is to never let it in. With .env in .dockerignore, COPY can’t even see the file.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 3. Scanning: Trivy & Docker Scout                                          */
/* ========================================================================== */

export const secScanning: Lesson = {
  id: 'scanning',
  title: 'Scanning: Trivy & Docker Scout',
  render(root) {
    root.innerHTML = `
      ${EYEBROW}
      <h1><span class="grad-text">Scanning</span>: Trivy &amp; Docker Scout</h1>
      <p class="lead">A scanner doesn't test your image. It makes a list of the packages inside, then looks each
      one up in databases of known vulnerabilities (CVEs). So it can only warn you about what it can find.</p>

      ${watch('lab-scan', 'What the scanner sees', scanSvg())}

      <div class="list-group">
        <div class="card"><span class="icon">🔎</span><h4>Trivy</h4><p>Open source, from Aqua Security. One
          command-line tool, no account. Scans images, source folders, and Dockerfiles for risky settings.
          Popular in CI.</p></div>
        <div class="card"><span class="icon">🐳</span><h4>Docker Scout</h4><p>From Docker, built into Docker Desktop
          and the <code>docker</code> CLI. Needs a Docker account. Also tells you which newer base image would fix
          the most.</p></div>
      </div>

      ${tryIt(`
# Trivy, without installing it (pin a version in CI)
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image shop-web:1.0
# only the serious ones, and fail the build if there are any
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image --severity HIGH,CRITICAL --exit-code 1 shop-web:1.0
`, 'try it: Trivy')}
      ${tryIt(`
docker login
docker scout quickview shop-web:1.0
docker scout cves shop-web:1.0
# which base image update would fix the most
docker scout recommendations shop-web:1.0
`, 'try it: Docker Scout')}

      <h2 id="needs">What scanners need from each language</h2>
      <p>If you remove these files to save space, the scanner goes blind for that language.</p>
      <table class="simple">
        <thead><tr><th>What</th><th>How the scanner finds your packages</th></tr></thead>
        <tbody>
          <tr><td>OS packages</td><td>The package database: <code>/lib/apk/db/installed</code> (Alpine), <code>/var/lib/dpkg/status</code> (Debian, Ubuntu), the rpm database (Red Hat). Distroless images keep one too.</td></tr>
          <tr><td>Node</td><td>The <code>package.json</code> of every package in <code>node_modules</code>. Bundle everything into one <code>.js</code> file, and they're gone.</td></tr>
          <tr><td>Python</td><td>The <code>.dist-info</code> folders that pip writes next to each package in <code>site-packages</code>.</td></tr>
          <tr><td>Go</td><td>The module list the Go compiler embeds in every binary. Nothing to keep: it's built in.</td></tr>
          <tr><td>Java</td><td>The JAR files: their names, <code>MANIFEST.MF</code> and <code>pom.properties</code> inside.</td></tr>
          <tr><td>.NET</td><td>The <code>*.deps.json</code> file published next to your app.</td></tr>
          <tr><td>Rust</td><td>Nothing by default. Build with <a href="https://github.com/rust-secure-code/cargo-auditable" target="_blank" rel="noopener">cargo auditable</a> to embed the list in the binary.</td></tr>
          <tr><td>C / C++</td><td>Nothing for code you compiled yourself. Ship an SBOM instead: next lesson.</td></tr>
        </tbody>
      </table>
      <p>Scanning a source folder instead (<code>trivy fs .</code>) reads the lock files: <code>package-lock.json</code>,
      <code>poetry.lock</code>, <code>go.mod</code>, <code>Cargo.lock</code> and so on.</p>

      <div class="callout warn">
        <span class="callout-title">“0 vulnerabilities” can mean “0 packages found”</span>
        Check how many packages the scanner detected before you trust a clean result.
      </div>

      <div class="callout">
        <span class="callout-title">Scan again later</span>
        New vulnerabilities are published every day. An image that was clean when you built it may not be clean next
        month, so scan what's running, not just what you build.
      </div>

      <p>Next: shipping the package list with the image, as an SBOM.</p>
    `
    return playScan($(root, '#lab-scan'))
  },
}

function scanSvg(): string {
  const row = (k: string, x: number, y: number, label: string) => bx(k, x, y, 300, label, '', 36)
  return `<svg class="fig" viewBox="0 0 720 270" role="img"
      aria-label="The scanner reads the Alpine package database and the package.json files in node_modules, lists 82 packages, and matches them to known vulnerabilities. For an image with a single stripped binary it finds no packages, so it reports nothing.">
    ${GRAD}
    <text class="t-title" x="14" y="22">shop-web · Node on Alpine</text>
    ${row('a2', 14, 36, 'your code')}
    ${row('a1', 14, 80, 'node_modules · package.json files')}
    ${row('a0', 14, 124, 'Alpine · package database')}
    <text data-k="fa1" class="t-mid" x="164" y="186"></text>
    <text data-k="fa2" class="t-mid" x="164" y="208"></text>
    <text data-k="va" class="t-mid" x="164" y="244" style="font-size:15px;font-weight:600"></text>

    <line x1="360" y1="8" x2="360" y2="262" style="stroke:var(--border);stroke-dasharray:4 5"/>
    <text class="t-title" x="406" y="22">legacy-tool · one stripped binary</text>
    ${row('b0', 406, 80, 'FROM scratch + /app (C++)')}
    <text data-k="fb1" class="t-mid" x="556" y="186"></text>
    <text data-k="vb" class="t-mid" x="556" y="244" style="font-size:15px;font-weight:600"></text>
    <text class="move" data-k="lens" x="326" y="148" style="font-size:22px;opacity:0">🔍</text>
  </svg>`
}

function playScan(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const lens = $<SVGElement>(svg, '[data-k=lens]')
  return autoplay(lab, async (pause: Pause) => {
    setState(svg, '.bx', '')
    for (const k of ['fa1', 'fa2', 'va', 'fb1', 'vb']) say(svg, k, '')
    lens.style.opacity = '0'
    move(lens, 0, 0)
    chip(lab, 'scanning')
    caption(lab, 'Two images go through the same scanner.')
    if (!(await pause(2200))) return

    lens.style.opacity = '1'
    setState(svg, '[data-k=a0]', 'lit')
    say(svg, 'fa1', 'OS: 14 packages', 'blue')
    caption(lab, 'First it reads the OS package database: every Alpine package, with its version.')
    if (!(await pause(2800))) return
    move(lens, 0, -44)
    setState(svg, '[data-k=a0]', '')
    setState(svg, '[data-k=a1]', 'lit')
    say(svg, 'fa2', 'npm: 68 packages', 'blue')
    caption(lab, 'Then the language packages: here, the package.json of everything in node_modules.')
    if (!(await pause(2800))) return
    setState(svg, '[data-k=a1]', '')
    say(svg, 'va', '2 high · 5 medium', 'amber')
    chip(lab, '82 packages checked', 'amber')
    caption(lab, 'It looks all 82 up in vulnerability databases, and reports the matches, with the version that fixes each.')
    if (!(await pause(3600))) return

    move(lens, 50, -44)
    setState(svg, '[data-k=b0]', 'lit')
    caption(lab, 'The second image is a single binary on an empty base. No package database, no metadata.')
    if (!(await pause(2600))) return
    say(svg, 'fb1', '0 packages found', 'red')
    if (!(await pause(1200))) return
    say(svg, 'vb', '0 vulnerabilities ?', 'red')
    chip(lab, 'blind', 'red')
    caption(lab, 'Zero findings, but only because it couldn’t see anything. A clean report isn’t proof of a clean image.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 4. SBOMs & provenance                                                      */
/* ========================================================================== */

export const secSbom: Lesson = {
  id: 'sbom-provenance',
  title: 'SBOMs & provenance',
  render(root) {
    root.innerHTML = `
      ${EYEBROW}
      <h1>SBOMs &amp; <span class="grad-text">provenance</span></h1>
      <p class="lead">Two documents you can attach to an image when you build it. An <strong>SBOM</strong> answers
      “what's inside?”. <strong>Provenance</strong> answers “where did it come from, and how was it built?”.</p>

      ${watch('lab-sbom', 'An image with its paperwork', sbomSvg())}

      <div class="list-group">
        <div class="card"><span class="icon">📋</span><h4>SBOM · software bill of materials</h4><p>The list of every
          package and version in the image, in a standard format (SPDX or CycloneDX). Scanners can read it instead
          of guessing, even for images they can't see into.</p></div>
        <div class="card"><span class="icon">🧾</span><h4>Provenance</h4><p>A record of the build: the source
          repository and commit, the Dockerfile, the base images by digest, and the builder. It follows the
          SLSA standard.</p></div>
      </div>

      <p>Both are created by the build itself, and travel with the image as <strong>attestations</strong>. They need
      a registry to live in, so build with <code>--push</code>:</p>
      ${tryIt(`
cd shop-web
# the local registry from the Registries lesson
docker buildx build --sbom=true --provenance=mode=max -t localhost:5000/acme/shop-web:1.0 --push .
# read them back from the registry
docker buildx imagetools inspect localhost:5000/acme/shop-web:1.0 --format '{{ json .SBOM }}'
docker buildx imagetools inspect localhost:5000/acme/shop-web:1.0 --format '{{ json .Provenance }}'
`)}

      <p>You can also make an SBOM from any image you already have, and scan the SBOM instead of the image:</p>
      ${tryIt(`
docker scout sbom --format spdx --output sbom.spdx.json shop-web:1.0
# or with Trivy
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v "$PWD":/out aquasec/trivy image --format spdx-json --output /out/sbom.spdx.json shop-web:1.0
docker run --rm -v "$PWD":/out aquasec/trivy sbom /out/sbom.spdx.json
`, 'try it: SBOM from an existing image')}

      <div class="callout">
        <span class="callout-title">Why maintainers care</span>
        When the next big vulnerability lands, “are we affected?” becomes a search through SBOMs instead of a week of
        digging. And provenance lets your users check that an image really came from your repository and your build.
      </div>

      <div class="callout tip">
        <span class="callout-title">One step further: signing</span>
        An attestation says what was built. A <strong>signature</strong> proves who published it.
        <a href="https://docs.sigstore.dev/cosign/signing/overview/" target="_blank" rel="noopener">cosign</a>, from the
        Sigstore project, is the common tool. It falls outside the scope of this course for now.
      </div>

      <p>Next: limiting what a container can do when it runs.</p>
    `
    return playSbom($(root, '#lab-sbom'))
  },
}

function sbomSvg(): string {
  const doc = (k: string, x: number, title: string, lines: string[]) => `<g class="appear" data-k="${k}">
    <rect x="${x}" y="128" width="250" height="${34 + lines.length * 18}" rx="10" style="fill:var(--surface-2);stroke:var(--harbor-blue)"/>
    <text x="${x + 12}" y="149" style="font-size:13px;font-weight:600;fill:var(--text)">${title}</text>
    ${lines.map((l, i) => `<text x="${x + 12}" y="${170 + i * 18}" style="font-size:12px">${l}</text>`).join('')}</g>`
  return `<svg class="fig" viewBox="0 0 720 260" role="img"
      aria-label="A build produces an image, plus an SBOM listing its packages and a provenance record of the source commit, Dockerfile and base image. All three are pushed to the registry together, where users and scanners can read them.">
    ${GRAD}
    ${bx('src', 14, 30, 150, '📁 your source', '', 44)}
    <path class="arrow lit" d="M166 52 H196"/>
    ${bx('build', 200, 30, 150, '🛠️ buildx build', 'lit', 44)}
    <path class="arrow appear" data-k="a1" d="M352 52 H382"/>
    <g class="appear" data-k="img">${bx('imgb', 386, 30, 150, '📦 shop-web:1.0', 'up', 44)}</g>
    <path class="arrow appear" data-k="a2" d="M538 52 H566"/>
    <g class="appear" data-k="reg">${bx('regb', 570, 30, 136, '🗄️ registry', '', 44)}</g>
    <path class="appear" data-k="clip" d="M461 76 V100 M325 124 V100 H584 V124" style="fill:none;stroke:var(--harbor-blue);stroke-width:1.5;stroke-dasharray:3 4"/>
    ${doc('sbom', 200, '📋 SBOM', ['alpine 3.20 · 14 packages', 'express 4.21.2', '…and 67 more npm packages'])}
    ${doc('prov', 462, '🧾 provenance', ['repo: github.com/acme/shop', 'commit: 4f9a2c1', 'base: node:22-alpine@sha256…'])}
  </svg>`
}

function playSbom(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k=a1],[data-k=img],[data-k=a2],[data-k=reg],[data-k=clip],[data-k=sbom],[data-k=prov]', false)
    chip(lab, 'building')
    caption(lab, 'A normal build: source and a Dockerfile go in…')
    if (!(await pause(2200))) return
    show(svg, '[data-k=a1], [data-k=img]')
    caption(lab, '…and an image comes out. But what’s in it, and who built it from what?')
    if (!(await pause(2800))) return
    show(svg, '[data-k=clip], [data-k=sbom]')
    chip(lab, '--sbom')
    caption(lab, 'With --sbom, the build also writes down every package it put in the image.')
    if (!(await pause(3200))) return
    show(svg, '[data-k=prov]')
    chip(lab, '--provenance')
    caption(lab, 'With --provenance, it records the source commit, the Dockerfile and the exact base image it used.')
    if (!(await pause(3400))) return
    show(svg, '[data-k=a2], [data-k=reg]')
    chip(lab, 'attached', 'green')
    caption(lab, 'Both are pushed with the image. Anyone who pulls it can read them, and scanners use the SBOM directly.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 5. Running with least privilege                                            */
/* ========================================================================== */

export const secRuntime: Lesson = {
  id: 'least-privilege',
  title: 'Running with least privilege',
  render(root) {
    root.innerHTML = `
      ${EYEBROW}
      <h1>Running with <span class="grad-text">least privilege</span></h1>
      <p class="lead">Assume that one day someone gets code running inside your container. Containers share the
      host's kernel, so what matters is how little they can do from there. Each layer of
      <strong>hardening</strong> takes something away.</p>

      ${watch('lab-harden', 'An attacker gets in. Then what?', hardSvg())}

      <h2 id="image">In the image</h2>
      <table class="simple">
        <tbody>
          <tr><td><strong>A minimal base</strong></td><td>Distroless or a <code>-slim</code> / <code>-alpine</code> variant. No shell and no package manager means nothing to run and nothing to install.</td></tr>
          <tr><td><strong>A non-root user</strong></td><td><code>USER node</code> in a Node image, <code>USER nonroot:nonroot</code> on distroless, or create one: <code>RUN adduser -D app</code> then <code>USER app</code>.</td></tr>
        </tbody>
      </table>

      <h2 id="run">When it runs</h2>
      ${tryIt(`
# the shop-api image from Multi-stage builds, with every protection on
docker run -d --name shop-api -p 8080:8080 --read-only --cap-drop ALL --security-opt no-new-privileges shop-api:1.0
curl localhost:8080
docker rm -f shop-api
`)}
      <table class="simple">
        <tbody>
          <tr><td><code>--read-only</code></td><td>The container's filesystem can't be written to. Need a scratch folder? Add <code>--tmpfs /tmp</code>.</td></tr>
          <tr><td><code>--cap-drop ALL</code></td><td>Removes the extra kernel powers containers get by default. Add back only what you need, like <code>--cap-add NET_BIND_SERVICE</code>.</td></tr>
          <tr><td><code>--security-opt no-new-privileges</code></td><td>Processes inside can never gain more rights than they started with.</td></tr>
        </tbody>
      </table>

      <p>The same, in Compose:</p>
      ${yamlBlock(`
services:
  api:
    image: shop-api:1.0
    ports:
      - "8080:8080"
    read_only: true
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
`)}

      <div class="callout danger">
        <span class="callout-title">Two things to never do casually</span>
        <code>--privileged</code> turns all of this off and gives the container nearly full control of the host.
        Mounting <code>/var/run/docker.sock</code> into a container does the same: whoever controls that container
        controls Docker.
      </div>

      <p>That's the security tour: pin it, keep secrets out, scan it, document it, and run it with as little as
      possible.</p>
    `
    return playHard($(root, '#lab-harden'))
  },
}

const RINGS = [
  { k: 'base', label: 'minimal base', note: 'No shell, no package manager to use.' },
  { k: 'user', label: 'non-root USER', note: 'Not root: can’t touch system files.' },
  { k: 'ro', label: '--read-only', note: 'Nowhere to write, so nowhere to drop a tool.' },
  { k: 'caps', label: '--cap-drop ALL', note: 'No extra kernel powers to abuse.' },
]

function hardSvg(): string {
  const cx = 170
  const cy = 130
  return `<svg class="fig" viewBox="0 0 720 260" role="img"
      aria-label="An attacker gets into the app through a bug. A minimal base, a non-root user, a read-only filesystem and dropped capabilities each take something away from them.">
    ${GRAD}
    ${RINGS.map((r, i) => {
      const pad = 22 + i * 22
      return `<g class="appear" data-ring="${r.k}">
        <rect x="${cx - 46 - pad}" y="${cy - 30 - pad}" width="${92 + pad * 2}" height="${60 + pad * 2}" rx="${14 + i * 4}"
          style="fill:none;stroke:var(--up-green);stroke-width:2;stroke-dasharray:6 5"/></g>`
    }).join('')}
    <rect x="${cx - 46}" y="${cy - 22}" width="92" height="44" rx="10" fill="url(#figGrad)"/>
    <text class="t-mid" x="${cx}" y="${cy + 5}" style="fill:#fff;font-weight:600">app</text>
    <circle class="packet err move" data-k="bug" cx="${cx + 30}" cy="${cy}" r="8" style="opacity:0"/>

    <text class="t-title" x="360" y="30" data-k="title"></text>
    ${RINGS.map(
      (r, i) => `<g class="appear" data-note="${r.k}">
        <text class="t-green" x="360" y="${62 + i * 48}" style="font-size:13px;font-weight:600">✕ ${r.label}</text>
        <text x="378" y="${80 + i * 48}" style="font-size:12.5px">${r.note}</text></g>`,
    ).join('')}
  </svg>`
}

function playHard(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const bug = $(svg, '[data-k=bug]')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-ring], [data-note]', false)
    $(svg, '[data-k=title]').textContent = ''
    bug.style.opacity = '0'
    move(bug, 0)
    chip(lab, 'unprotected', 'red')
    caption(lab, 'An attacker finds a bug in your app and gets code running inside the container.')
    if (!(await pause(1000))) return
    bug.style.opacity = '1'
    move(bug, 120)
    $(svg, '[data-k=title]').textContent = 'What the attacker can’t do:'
    if (!(await pause(2400))) return
    move(bug, 0)
    for (const r of RINGS) {
      show(svg, `[data-ring=${r.k}]`)
      show(svg, `[data-note=${r.k}]`)
      chip(lab, r.label, 'green')
      caption(lab, r.note)
      if (!(await pause(700))) return
      move(bug, 40)
      if (!(await pause(450))) return
      move(bug, 0)
      if (!(await pause(2200))) return
    }
    chip(lab, 'hardened', 'green')
    caption(lab, 'Still inside, but with almost nothing to work with. That’s the point.')
    if (!(await pause(4500))) return
  })
}
