import type { Lesson } from './types.ts'
import { $, esc } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, autoTerm, tryIt, type Pause } from '../ui/watch.ts'
import { bx } from './running1.ts'
import { yamlBlock, highlight, scrollToLine } from './compose.ts'

const DB_ID = '4b7e19c2a6d03f58e1b9c7a2d4f60e3b8a1c5d7f9e2b4a6c8d0e1f3a5b7c9d2e'
const DBG_ID = 'a81f3c5e7b9d2046c8e0a2b4d6f81c3e5a7b9d1f3c5e7a9b0d2f4c6e8a1b3d5f'

/* ========================================================================== */
/* Troubleshooting 1: Logs & exit codes                                       */
/* ========================================================================== */

export const logsLesson: Lesson = {
  id: 'logs',
  title: 'Logs & exit codes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Troubleshooting</span>
      <h1><span class="grad-text">Logs</span> &amp; exit codes</h1>
      <p class="lead">You start a container, and it's just… gone. Two commands answer almost every “why?”:
      <code>docker ps -a</code> shows how it ended, and <code>docker logs</code> shows what it said.</p>

      ${watch('lab-crash', 'It started. Where did it go?', crashSvg(), true)}

      ${tryIt(`
docker run -d --name db postgres:17
docker ps
docker ps -a
docker logs db
# fix it: remove the dead one, start again with what it asked for
docker rm db
docker run -d --name db -e POSTGRES_PASSWORD=example postgres:17
`)}

      <h2 id="logs">Reading logs</h2>
      <p>Logs are whatever the program prints. Docker keeps them, even after the container stops.</p>
      ${tryIt(`
# follow new lines as they come (Ctrl+C to stop following)
docker logs -f db
# just the last 20 lines
docker logs --tail 20 db
# only the last 10 minutes, with timestamps
docker logs --since 10m -t db
docker rm -f db
`, 'try it: more ways to read logs')}

      <h2 id="exit-codes">Reading exit codes</h2>
      <table class="simple">
        <tbody>
          <tr><td><code>Exited (0)</code></td><td>The program finished normally. Not a crash: it just had nothing left to do.</td></tr>
          <tr><td><code>Exited (1)</code></td><td>The program hit an error. Read <code>docker logs</code>.</td></tr>
          <tr><td><code>Exited (127)</code></td><td>Command not found: a typo in the command, or it isn't in the image.</td></tr>
          <tr><td><code>Exited (137)</code></td><td>Killed. Often out of memory, or a <code>docker stop</code> that had to force it.</td></tr>
          <tr><td><code>Exited (143)</code></td><td>Stopped politely by <code>docker stop</code>.</td></tr>
        </tbody>
      </table>
      ${tryIt(`
# exit code, and whether it ran out of memory
docker inspect db --format '{{.State.ExitCode}} OOM={{.State.OOMKilled}}'
# watch what Docker is doing, live
docker events
`, 'more tools')}

      <table class="simple">
        <thead><tr><th>Symptom</th><th>Usual cause</th></tr></thead>
        <tbody>
          <tr><td>“port is already allocated”</td><td>Something else uses that host port. Pick another: <code>-p 8081:80</code>.</td></tr>
          <tr><td>“name is already in use”</td><td>An old container has that name. <code>docker rm</code> it first.</td></tr>
          <tr><td>The browser can't connect</td><td>No <code>-p</code>, or the app listens on another port inside. See <a href="#/ports">Ports</a>.</td></tr>
          <tr><td>“bad address” between containers</td><td>They aren't on the same network. See <a href="#/networks">Networks</a>.</td></tr>
          <tr><td>Data gone after a restart</td><td>No volume. See <a href="#/volumes">Volumes</a>.</td></tr>
        </tbody>
      </table>

      <p>Next: asking Docker what it knows about a container.</p>
    `
    return playCrash($(root, '#lab-crash'))
  },
}

/* ========================================================================== */
/* Troubleshooting 3: Keeping a crashed container up                          */
/* ========================================================================== */

export const keepAlive: Lesson = {
  id: 'keep-alive',
  title: 'Keeping a crashed container up',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Troubleshooting</span>
      <h1>Keeping a crashed container <span class="grad-text">up</span></h1>
      <p class="lead"><code>docker exec</code> only works on a running container. So what if it crashes before you
      can look inside? Start the same image with a different <strong>entrypoint</strong>: one that does nothing,
      forever.</p>

      ${watch('lab-keep', 'Keep it alive, then look around', keepSvg(), true)}

      ${tryIt(`
# same image, but run "tail -f /dev/null" instead of the real program
docker run -d --name db-debug --entrypoint tail postgres:17 -f /dev/null
docker exec -it db-debug bash
# now inside: check files, settings, versions
ls /docker-entrypoint-initdb.d
env
exit
docker rm -f db-debug
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>--entrypoint tail</code></td><td>Replace the image's program with <code>tail</code>. It goes <em>before</em> the image name.</td></tr>
          <tr><td><code>-f /dev/null</code></td><td>The arguments for <code>tail</code>. They go <em>after</em> the image name.</td></tr>
        </tbody>
      </table>

      <div class="callout tip">
        <span class="callout-title">Why tail -f /dev/null?</span>
        It waits for new lines in an empty file, which never come. <code>--entrypoint sleep … infinity</code> works
        too. Either way the container has something harmless to run.
      </div>

      <div class="callout">
        <span class="callout-title">Same settings, or it's a different problem</span>
        Give the debug container the same <code>-e</code> variables, <code>-v</code> volumes and
        <code>--network</code> as the one that crashed. Then run the real program by hand inside, and watch it fail
        in front of you.
      </div>

      <p>In Compose, the same trick is one line: <code>docker compose run --rm --entrypoint sh db</code>.</p>

      <p>That's troubleshooting. Next: describing all of this in one file, with Docker Compose.</p>
    `
    return playKeep($(root, '#lab-keep'))
  },
}

function crashSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 120" role="img"
      aria-label="A postgres container starts, then exits with code 1. docker logs shows it needs a password. Started again with POSTGRES_PASSWORD, it stays up.">
    ${GRAD}
    ${bx('ctr', 30, 36, 200, '🐘 db · postgres', '', 48)}
    <text data-k="st" class="t-mid" x="130" y="108"></text>
    <g class="appear" data-k="note">
      <path d="M236 60 H276" style="stroke:var(--exit-red);stroke-width:2;stroke-dasharray:3 4"/>
      <rect x="280" y="28" width="420" height="64" rx="10" style="fill:var(--surface-2);stroke:var(--exit-red)"/>
      <text x="296" y="54" style="font-size:12.5px;fill:var(--text)">docker logs says:</text>
      <text x="296" y="76" class="t-red" style="font-size:12.5px">superuser password is not specified</text>
    </g>
  </svg>`
}

function playCrash(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const st = (text: string, tone: string) => {
    const t = $(svg, '[data-k=st]')
    t.textContent = text
    t.setAttribute('class', `t-mid t-${tone}`)
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=note]', false)
    setState(svg, '[data-k=ctr]', '')
    st('', 'label')
    chip(lab, 'starting')
    caption(lab, 'Start a database. Docker prints an ID, so it started…')
    if (!(await term.type('docker run -d --name db postgres:17', pause))) return
    term.print(DB_ID)
    setState(svg, '[data-k=ctr]', 'up')
    st('Up', 'green')
    if (!(await pause(1200))) return
    setState(svg, '[data-k=ctr]', 'err')
    st('Exited (1)', 'red')

    if (!(await term.type('docker ps', pause))) return
    term.print('CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES')
    chip(lab, 'gone?', 'amber')
    caption(lab, '…but docker ps shows nothing. It only lists running containers.')
    if (!(await pause(2600))) return

    if (!(await term.type('docker ps -a', pause))) return
    term.print(
      'CONTAINER ID   IMAGE         COMMAND                  CREATED         STATUS                     PORTS     NAMES\n' +
        '4b7e19c2a6d0   postgres:17   "docker-entrypoint.s…"   8 seconds ago   Exited (1) 7 seconds ago             db',
    )
    chip(lab, 'Exited (1)', 'red')
    caption(lab, 'docker ps -a shows stopped ones too. There it is: Exited (1), an error.')
    if (!(await pause(3000))) return

    if (!(await term.type('docker logs db', pause))) return
    term.print('Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the\n       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".', 'err')
    show(svg, '[data-k=note]')
    caption(lab, 'docker logs shows what it printed before dying. It even tells you the fix.')
    if (!(await pause(3800))) return

    if (!(await term.type('docker rm db', pause))) return
    term.print('db')
    if (!(await term.type('docker run -d --name db -e POSTGRES_PASSWORD=example postgres:17', pause))) return
    term.print(DB_ID.split('').reverse().join(''))
    show(svg, '[data-k=note]', false)
    setState(svg, '[data-k=ctr]', 'up')
    st('Up', 'green')
    chip(lab, 'fixed', 'green')
    caption(lab, 'Remove the dead container, start again with the password, and it stays up.')
    if (!(await pause(4500))) return
  })
}

function keepSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 130" role="img"
      aria-label="With its normal entrypoint the container crashes, so you can't exec into it. Started with tail -f /dev/null as the entrypoint, it stays up and you can open a shell inside.">
    ${GRAD}
    <rect class="zone-fill" x="14" y="14" width="430" height="100" rx="12"/>
    <text class="t-label" x="30" y="38">container from postgres:17</text>
    <text x="30" y="66" style="font-size:13px"><tspan class="t-blue">runs: </tspan><tspan data-k="ep" style="fill:var(--text)"></tspan></text>
    <text data-k="st" x="30" y="94" style="font-size:13px"></text>
    <path class="arrow appear" data-k="a" d="M560 64 H452"/>
    <g class="appear" data-k="you">${bx('youb', 564, 42, 142, '🧑‍💻 exec … bash', 'lit', 44)}</g>
    <text class="t-mid t-red appear" data-k="no" x="582" y="70">✕ can’t exec: not running</text>
  </svg>`
}

function playKeep(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const set = (ep: string, st: string, tone: string) => {
    $(svg, '[data-k=ep]').textContent = ep
    const t = $(svg, '[data-k=st]')
    t.textContent = st
    t.setAttribute('class', `t-${tone}`)
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=a], [data-k=you], [data-k=no]', false)
    set('docker-entrypoint.sh postgres', 'Exited (1)', 'red')
    chip(lab, 'crashed', 'red')
    caption(lab, 'The container is dead, and you want to look at its files.')
    if (!(await term.type('docker exec -it db bash', pause))) return
    term.print(`Error response from daemon: container ${DB_ID} is not running`, 'err')
    show(svg, '[data-k=no]')
    caption(lab, 'exec needs a running container. This one dies before you can get in.')
    if (!(await pause(3200))) return

    show(svg, '[data-k=no]', false)
    if (!(await term.type('docker run -d --name db-debug --entrypoint tail postgres:17 -f /dev/null', pause))) return
    term.print(DBG_ID)
    set('tail -f /dev/null', 'Up', 'green')
    chip(lab, 'kept alive', 'green')
    caption(lab, 'Same image, different entrypoint: instead of the database, it runs a command that just waits.')
    if (!(await pause(3400))) return

    if (!(await term.type('docker exec -it db-debug bash', pause))) return
    show(svg, '[data-k=a], [data-k=you]')
    if (!(await term.type('ls /docker-entrypoint-initdb.d', pause, 'root@a81f3c5e7b9d:/#'))) return
    if (!(await term.type('env | grep PG', pause, 'root@a81f3c5e7b9d:/#'))) return
    term.print('PG_MAJOR=17\nPGDATA=/var/lib/postgresql/data')
    chip(lab, 'inside')
    caption(lab, 'Now you’re in. Check the files, the settings, even run the real program by hand to watch it fail.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* Build your own image (main path)                                           */
/* ========================================================================== */

const INDEX_HTML = `
<!doctype html>
<title>acme shop</title>
<h1>Hello from acme shop!</h1>
`
const SITE_DOCKERFILE = `
FROM nginx:1.27
COPY index.html /usr/share/nginx/html/index.html
`

export const buildYourOwn: Lesson = {
  id: 'build-image',
  title: 'Build your own image',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1>Build your <span class="grad-text">own image</span></h1>
      <p class="lead">So far you've run other people's images. Making your own takes a recipe, called a
      <strong>Dockerfile</strong>, and one command: <code>docker build</code>.</p>

      ${watch('lab-build', 'From a folder to a running container', buildSvg(), true)}

      <p>Two files, in a folder called <code>shop-site</code>:</p>
      ${yamlBlock(INDEX_HTML, 'index.html')}
      ${yamlBlock(SITE_DOCKERFILE, 'Dockerfile')}

      ${tryIt(`
cd shop-site
docker build -t shop-site:1.0 .
docker run -d --name shop-site -p 8080:80 shop-site:1.0
curl localhost:8080
docker rm -f shop-site
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>FROM nginx:1.27</code></td><td>Start from an existing image. You add to it.</td></tr>
          <tr><td><code>COPY index.html …</code></td><td>Put your file inside, where nginx serves pages from.</td></tr>
          <tr><td><code>-t shop-site:1.0</code></td><td>The name and tag for your new image.</td></tr>
          <tr><td><code>.</code></td><td>Where to find the Dockerfile and your files: this folder.</td></tr>
        </tbody>
      </table>

      <p>That's enough to follow the rest of the course. When you want to go deeper (faster builds, smaller images,
      safer images), the Advanced section has <a href="#/dockerfile">Creating images</a> and
      <a href="#/pinning">Securing images</a>.</p>

      <p>That's the CLI. Next: what to do when things go wrong.</p>
    `
    return playBuild($(root, '#lab-build'))
  },
}

function buildSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 110" role="img"
      aria-label="A folder with index.html and a Dockerfile goes through docker build and becomes the image shop-site:1.0, which docker run turns into a container serving your page.">
    ${GRAD}
    ${bx('folder', 14, 30, 190, '📁 index.html + Dockerfile', 'lit', 48)}
    <path class="arrow appear" data-k="a1" d="M208 54 H258"/>
    <text class="t-mid t-label appear" data-k="l1" x="233" y="44">build</text>
    <g class="appear" data-k="img">${bx('imgb', 262, 30, 190, '📦 shop-site:1.0', 'up', 48)}</g>
    <path class="arrow appear" data-k="a2" d="M456 54 H506"/>
    <text class="t-mid t-label appear" data-k="l2" x="481" y="44">run</text>
    <g class="appear" data-k="ctr">${bx('ctrb', 510, 30, 196, '▶️ container · :8080', 'up', 48)}</g>
  </svg>`
}

function playBuild(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=a1],[data-k=l1],[data-k=img],[data-k=a2],[data-k=l2],[data-k=ctr]', false)
    chip(lab, 'a folder')
    caption(lab, 'A folder with your web page and a two-line Dockerfile.')
    if (!(await term.type('docker build -t shop-site:1.0 .', pause))) return
    term.print('[+] Building 1.2s (7/7) FINISHED\n => [1/2] FROM docker.io/library/nginx:1.27\n => [2/2] COPY index.html /usr/share/nginx/html/index.html\n => => naming to docker.io/library/shop-site:1.0', 'dim')
    show(svg, '[data-k=a1], [data-k=l1], [data-k=img]')
    chip(lab, 'built', 'green')
    caption(lab, 'docker build follows the recipe: start from nginx, copy your page in. Out comes your image.')
    if (!(await pause(3200))) return

    if (!(await term.type('docker run -d --name shop-site -p 8080:80 shop-site:1.0', pause))) return
    term.print('c93e1a7b5d2f4068a1c3e5b7d9f02a4c6e8b0d1f3a5c7e9b2d4f6a8c0e1b3d5f')
    show(svg, '[data-k=a2], [data-k=l2], [data-k=ctr]')
    if (!(await term.type('curl localhost:8080', pause))) return
    term.print('<!doctype html>\n<title>acme shop</title>\n<h1>Hello from acme shop!</h1>', 'ok')
    chip(lab, 'serving', 'green')
    caption(lab, 'Run it like any other image. It’s nginx, with your page baked in.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* Debugging a build (Advanced · Creating images)                             */
/* ========================================================================== */

const BROKEN = ['FROM node:22-alpine AS base', 'WORKDIR /app', 'COPY package*.json ./', '', 'FROM base AS app', 'RUN npm ci --omit=dev', 'COPY . .', 'CMD ["node", "server.js"]']
const BROKEN_DOCKERFILE = '\n' + BROKEN.join('\n') + '\n'

export const buildDebug: Lesson = {
  id: 'build-debugging',
  title: 'Debugging a build',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Creating images</span>
      <h1><span class="grad-text">Debugging</span> a build</h1>
      <p class="lead">A build step fails, and all you get is an error from inside a container you can't see. The
      trick: build up to the last step that worked, open a shell there, and run the failing command by hand.</p>

      ${watch('lab-bdebug', 'Stop before the step that fails', bdebugSvg(), true)}

      <p>Naming a stage for the part that works lets you stop there with <code>--target</code>:</p>
      ${yamlBlock(BROKEN_DOCKERFILE, 'Dockerfile')}
      ${tryIt(`
# the whole output, nothing folded away, nothing from the cache
docker build --progress=plain --no-cache -t shop-web:debug .
# build only up to the last good stage, then look around in it
docker build --target base -t shop-web:base .
docker run --rm -it shop-web:base sh
# inside: what did COPY actually bring in?
ls -la
npm ci --omit=dev
exit
`)}

      <h2 id="lint">Let Docker check the Dockerfile first</h2>
      ${tryIt(`
# warns about common mistakes, without building anything
docker build --check .
`)}

      <h2 id="runs-wrong">It builds, but the image doesn't run</h2>
      <p>Look at what you actually built: the files, and the settings.</p>
      ${tryIt(`
# a shell instead of your program (if the image has one)
docker run --rm -it --entrypoint sh shop-web:1.0
# what the image will run, as which user, with which variables
docker image inspect shop-web:1.0 --format '{{json .Config}}'
# which step added what, and how big
docker history shop-web:1.0
`)}

      <h3>No shell in the image?</h3>
      <p>Distroless and <code>scratch</code> images have no <code>sh</code>. You can still list every file:</p>
      ${tryIt(`
docker create --name peek shop-api:1.0
docker export peek | tar -t
docker rm peek
`)}
      <p>Or debug in the build stage, which does have a shell:
      <code>docker build --target build -t shop-api:debug .</code></p>

      <div class="list-group">
        <div class="card"><span class="icon">🔍</span><h4>dive</h4><p><a href="https://github.com/wagoodman/dive" target="_blank" rel="noopener">dive</a> lets you browse an image layer by layer, to see what each step added.</p></div>
        <div class="card"><span class="icon">🧰</span><h4>docker debug</h4><p>Docker Desktop's <code>docker debug</code> attaches a toolbox shell to any container or image, even one with no shell. Check that your plan includes it.</p></div>
      </div>

      <p>Next: one image for Intel and ARM machines.</p>
    `
    return playBdebug($(root, '#lab-bdebug'))
  },
}

function bdebugSvg(): string {
  const shown = BROKEN.filter((l) => l)
  return `<svg class="fig" viewBox="0 0 720 ${shown.length * 30 + 20}" role="img"
      aria-label="The build passes the first three lines and fails at npm ci. Building only the base stage and opening a shell there shows that package-lock.json is missing.">
    ${GRAD}
    ${shown
      .map(
        (l, i) => `<rect data-row="${i}" x="14" y="${10 + i * 30}" width="692" height="25" rx="6" style="fill:var(--surface-2);stroke:var(--border)"/>
      <text x="26" y="${27 + i * 30}" style="font-size:12.5px">${esc(l)}</text>
      <text class="t-end" data-m="${i}" x="696" y="${27 + i * 30}" style="font-size:12px"></text>`,
      )
      .join('')}
  </svg>`
}

function playBdebug(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const n = BROKEN.filter((l) => l).length
  const mark = (i: number, text: string, tone: string) => {
    const t = $(svg, `[data-m="${i}"]`)
    t.textContent = text
    t.setAttribute('class', `t-end t-${tone}`)
  }
  const dim = (from: number, on: boolean) => {
    for (let i = 0; i < n; i++) $<SVGElement>(svg, `[data-row="${i}"]`).style.opacity = on && i >= from ? '0.3' : '1'
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    for (let i = 0; i < n; i++) mark(i, '', 'label')
    dim(0, false)
    chip(lab, 'building')
    caption(lab, 'A build that fails.')
    if (!(await term.type('docker build -t shop-web:1.0 .', pause))) return
    for (const i of [0, 1, 2, 3]) {
      mark(i, '✓', 'green')
      if (!(await pause(350))) return
    }
    mark(4, '✕ failed', 'red')
    term.print(' > [app 1/2] RUN npm ci --omit=dev:\nnpm error The `npm ci` command can only install with an existing package-lock.json\nERROR: failed to solve: process "/bin/sh -c npm ci --omit=dev" did not complete successfully: exit code: 1', 'err')
    chip(lab, 'step failed', 'red')
    caption(lab, 'npm ci fails inside the build. What did that step actually see?')
    if (!(await pause(3800))) return

    if (!(await term.type('docker build --target base -t shop-web:base .', pause))) return
    dim(3, true)
    chip(lab, '--target base')
    caption(lab, 'Build only the base stage: everything before the failing step. That part works.')
    if (!(await pause(2800))) return

    if (!(await term.type('docker run --rm -it shop-web:base sh', pause))) return
    if (!(await term.type('ls', pause, '/app #'))) return
    term.print('package.json')
    chip(lab, 'found it', 'green')
    caption(lab, 'Open a shell there and look: only package.json. The lock file was never committed, so COPY had nothing to copy.')
    if (!(await pause(5500))) return
  })
}

/* ========================================================================== */
/* Troubleshooting: Inspecting a container                                    */
/* ========================================================================== */

const WEB_ID = '7c2f9a41d3e8b56f0a1c4e9d2b7f3a8c6e5d1b0f9a2c4e7d8b3f6a1c0e9d2b5f'

export const inspectLesson: Lesson = {
  id: 'inspect',
  title: 'Inspecting a container',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Troubleshooting</span>
      <h1><span class="grad-text">Inspecting</span> a container</h1>
      <p class="lead"><code>docker inspect</code> prints everything Docker knows about a container: its state, ports,
      volumes, network and settings, as one big JSON document. It's a lot, so ask for just the part you need with
      <code>--format</code>.</p>

      ${watch('lab-inspect', 'Four questions, four answers', inspectSvg(), true)}

      <h2 id="json">Reading the whole thing</h2>
      <p>Here's what plain <code>docker inspect web</code> prints, trimmed down to the parts you'll actually use.
      Watch each one light up.</p>
      ${watch('lab-json', 'docker inspect, part by part', yamlBlock(INSPECT_JSON, 'docker inspect web', 'tour template'))}

      ${tryIt(`
docker run -d --name web -p 8080:80 -v notes-storage:/data -e APP_ENV=prod nginx:1.27
# everything, as JSON
docker inspect web
# too long? page through it
docker inspect web | less
# is it running, and how did it last end?
docker inspect web --format '{{.State.Status}} (exit {{.State.ExitCode}})'
# which ports are published?
docker port web
# where does its data live?
docker inspect web --format '{{json .Mounts}}'
# which settings did it get?
docker inspect web --format '{{json .Config.Env}}'
# its address on the network
docker inspect web --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}'
docker rm -f web
`)}

      <div class="callout tip">
        <span class="callout-title">Not just containers</span>
        The same works for the other things Docker manages: <code>docker image inspect nginx:1.27</code>,
        <code>docker volume inspect notes-storage</code>, <code>docker network inspect acme</code>. The network one
        lists every container connected to it.
      </div>

      <div class="callout warn">
        <span class="callout-title">Inspect shows secrets too</span>
        Environment variables appear in plain text. That's one reason passwords belong in
        <a href="#/compose-secrets">secrets</a>, not in <code>-e</code>.
      </div>

      <p>Next: getting inside a running container.</p>
    `
    const a = playInspect($(root, '#lab-inspect'))
    const b = playJson($(root, '#lab-json'))
    return () => {
      a()
      b()
    }
  },
}

/* The JSON tour --------------------------------------------------------------- */

const INSPECT_JSON = `
[
  {
    "Id": "7c2f9a41d3e8b56f0a1c4e9d2b7f…",
    "Created": "2026-11-27T15:04:12.381Z",
    "Path": "/docker-entrypoint.sh",
    "Args": ["nginx", "-g", "daemon off;"],
    "State": {
      "Status": "running",
      "Running": true,
      "OOMKilled": false,
      "Pid": 4821,
      "ExitCode": 0,
      "StartedAt": "2026-11-27T15:04:12.902Z"
    },
    "Image": "sha256:3b25b682ea82b2db3…",
    "Name": "/web",
    "RestartCount": 0,
    "HostConfig": {
      "PortBindings": {
        "80/tcp": [{ "HostIp": "", "HostPort": "8080" }]
      },
      "RestartPolicy": { "Name": "no" },
      "Memory": 0
    },
    "Mounts": [
      {
        "Type": "volume",
        "Name": "notes-storage",
        "Source": "/var/lib/docker/volumes/notes-storage/_data",
        "Destination": "/data",
        "RW": true
      }
    ],
    "Config": {
      "Hostname": "7c2f9a41d3e8",
      "Env": ["APP_ENV=prod", "PATH=/usr/local/sbin:…", "NGINX_VERSION=1.27.3"],
      "Cmd": ["nginx", "-g", "daemon off;"],
      "Image": "nginx:1.27",
      "Entrypoint": ["/docker-entrypoint.sh"],
      "ExposedPorts": { "80/tcp": {} }
    },
    "NetworkSettings": {
      "Ports": { "80/tcp": [{ "HostIp": "0.0.0.0", "HostPort": "8080" }] },
      "Networks": {
        "bridge": { "IPAddress": "172.17.0.2", "Gateway": "172.17.0.1" }
      }
    }
  }
]
`
const JSON_LINES = INSPECT_JSON.replace(/^\n/, '').replace(/\n$/, '').split('\n')

/** The line range of a key: one line, or a whole { } / [ ] block. */
function keyRange(key: string, nth = 0): [number, number] {
  let start = -1
  for (let i = 0, seen = 0; i < JSON_LINES.length; i++) {
    if (JSON_LINES[i].trimStart().startsWith(`"${key}":`)) {
      if (seen++ === nth) {
        start = i
        break
      }
    }
  }
  if (start < 0) return [0, 0]
  const line = JSON_LINES[start]
  if (!/[{[]$/.test(line.trimEnd())) return [start, start]
  const indent = line.length - line.trimStart().length
  for (let j = start + 1; j < JSON_LINES.length; j++) {
    const l = JSON_LINES[j]
    if (l.length - l.trimStart().length === indent && /^[}\]]/.test(l.trimStart())) return [start, j]
  }
  return [start, start]
}

const JSON_TOUR: { r: [number, number][]; chip: string; cap: string }[] = [
  { r: [keyRange('Id'), keyRange('Created'), keyRange('Name')], chip: 'identity', cap: 'Who it is: its full ID, when it was created, and its name. The name starts with a slash, for historical reasons.' },
  { r: [keyRange('Path'), keyRange('Args')], chip: 'Path + Args', cap: 'What it runs: the program and its arguments. They come from the image’s ENTRYPOINT and CMD.' },
  { r: [keyRange('State')], chip: 'State', cap: 'State: is it running, its process ID on your machine, the exit code, and OOMKilled: did it run out of memory?' },
  { r: [keyRange('Image')], chip: 'Image', cap: 'Image: the exact image it was made from, by ID. Even if the tag moves later, this is what’s really running.' },
  { r: [keyRange('RestartCount')], chip: 'RestartCount', cap: 'RestartCount: how many times Docker restarted it. A number that keeps climbing means a crash loop.' },
  { r: [keyRange('HostConfig')], chip: 'HostConfig', cap: 'HostConfig: how you asked Docker to run it. Published ports, the restart policy, limits. Memory 0 means no limit.' },
  { r: [keyRange('Mounts')], chip: 'Mounts', cap: 'Mounts: each volume or folder attached. Source is where it really lives on your machine, Destination is where it shows up inside.' },
  { r: [keyRange('Config')], chip: 'Config', cap: 'Config: the image’s settings plus your -e flags. Hostname, environment, the command, exposed ports.' },
  { r: [keyRange('NetworkSettings')], chip: 'NetworkSettings', cap: 'NetworkSettings: the ports actually published, and each network it’s on, with its IP address there.' },
]

function playJson(lab: HTMLElement) {
  const block = $(lab, '.code')
  return autoplay(lab, async (pause: Pause) => {
    highlight(block, [])
    scrollToLine(block, 0)
    chip(lab, 'docker inspect web')
    caption(lab, 'One container, as JSON. It looks like a lot, but it’s just a few groups.')
    if (!(await pause(2800))) return
    for (const step of JSON_TOUR) {
      highlight(block, step.r)
      scrollToLine(block, step.r[0][0])
      chip(lab, step.chip)
      caption(lab, step.cap)
      if (!(await pause(4600))) return
    }
    highlight(block, [])
    chip(lab, 'that’s all of it', 'green')
    caption(lab, 'Anything here, you can ask for directly: --format \'{{.State.ExitCode}}\', {{.Mounts}}, {{.NetworkSettings.Networks}}…')
    if (!(await pause(4500))) return
  })
}

const FACTS = [
  { k: 'state', q: 'Is it running?', title: 'State', value: 'running · exit 0' },
  { k: 'ports', q: 'Which ports?', title: 'Ports', value: '8080 → 80/tcp' },
  { k: 'mounts', q: 'Where’s its data?', title: 'Mounts', value: 'notes-storage → /data' },
  { k: 'env', q: 'Which settings?', title: 'Env', value: 'APP_ENV=prod' },
]

function inspectSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 150" role="img"
      aria-label="The container web, shown as four cards: State, Ports, Mounts and Env. Each docker inspect command lights up one card with its answer.">
    ${GRAD}
    <text class="t-label" x="14" y="20">container: web</text>
    <text class="t-end t-blue" data-k="q" x="706" y="20" style="font-size:13px"></text>
    ${FACTS.map((f, i) => {
      const x = 14 + i * 176
      return `<g class="bx" data-k="${f.k}"><rect x="${x}" y="34" width="164" height="100" rx="10"/>
        <text x="${x + 82}" y="62" style="font-weight:600">${f.title}</text></g>
        <text class="t-mid appear" data-v="${f.k}" x="${x + 82}" y="100" style="font-size:12px;fill:var(--text)">${f.value}</text>`
    }).join('')}
  </svg>`
}

function playInspect(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const steps: { k: string; cmd: string; out: string; cap: string }[] = [
    { k: 'state', cmd: `docker inspect web --format '{{.State.Status}} (exit {{.State.ExitCode}})'`, out: 'running (exit 0)', cap: 'State: is it running, and how did it last end?' },
    { k: 'ports', cmd: 'docker port web', out: '80/tcp -> 0.0.0.0:8080', cap: 'Ports: your machine’s 8080 goes to the container’s 80.' },
    { k: 'mounts', cmd: `docker inspect web --format '{{range .Mounts}}{{.Name}} -> {{.Destination}}{{end}}'`, out: 'notes-storage -> /data', cap: 'Mounts: which volume or folder is attached, and where.' },
    { k: 'env', cmd: `docker inspect web --format '{{json .Config.Env}}'`, out: '["APP_ENV=prod","PATH=/usr/local/sbin:/usr/local/bin:…","NGINX_VERSION=1.27.3"]', cap: 'Env: the settings it was started with, plus the image’s own.' },
  ]
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-v]', false)
    setState(svg, '.bx', '')
    $(svg, '[data-k=q]').textContent = ''
    chip(lab, 'docker inspect')
    caption(lab, 'A container is running. What does Docker know about it?')
    if (!(await term.type('docker run -d --name web -p 8080:80 -v notes-storage:/data -e APP_ENV=prod nginx:1.27', pause))) return
    term.print(WEB_ID)
    if (!(await pause(1200))) return

    // First: everything, with no --format
    if (!(await term.type('docker inspect web', pause))) return
    term.print(
      '[\n    {\n        "Id": "7c2f9a41d3e8b56f…",\n        "Created": "2026-11-27T15:04:12.381Z",\n        "Path": "/docker-entrypoint.sh",\n        "State": {\n            "Status": "running",\n            "Running": true,\n            "ExitCode": 0,\n            …\n        },\n        "Mounts": [ … ],\n        "Config": { … },\n        "NetworkSettings": { … }\n        … about 250 lines in all\n    }\n]',
      'dim',
    )
    chip(lab, 'everything')
    caption(lab, 'With no --format, inspect prints everything as JSON: about 250 lines. It’s all there, but hard to read.')
    if (!(await pause(4200))) return
    caption(lab, 'So ask for just the part you need.')
    if (!(await pause(1600))) return

    for (const [i, s] of steps.entries()) {
      setState(svg, '.bx', '')
      setState(svg, `[data-k=${s.k}]`, 'lit')
      $(svg, '[data-k=q]').textContent = FACTS[i].q
      chip(lab, FACTS[i].title)
      if (!(await term.type(s.cmd, pause))) return
      term.print(s.out, 'ok')
      show(svg, `[data-v=${s.k}]`)
      caption(lab, s.cap)
      if (!(await pause(2800))) return
    }
    setState(svg, '.bx', 'up')
    $(svg, '[data-k=q]').textContent = ''
    chip(lab, 'all answered', 'green')
    caption(lab, 'Four questions, four answers, without opening a shell.')
    if (!(await pause(4000))) return
  })
}

/* ========================================================================== */
/* Troubleshooting: Copying files in and out                                  */
/* ========================================================================== */

export const cpLesson: Lesson = {
  id: 'copy-files',
  title: 'Copying files in and out',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced</span>
      <h1>Copying files <span class="grad-text">in and out</span></h1>
      <p class="lead"><code>docker cp</code> copies files between your machine and a container. Pull a config out
      to read it in your editor, push a fix in to try it. It works even when the container is stopped.</p>

      ${watch('lab-cp', 'Out, edit, back in', cpSvg(), true)}

      ${tryIt(`
docker run -d --name web -p 8080:80 nginx:1.27
# out: container → your folder
docker cp web:/etc/nginx/conf.d/default.conf .
# edit default.conf in your editor, then put it back
docker cp default.conf web:/etc/nginx/conf.d/default.conf
docker exec web nginx -s reload
docker rm -f web
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>docker cp web:/path/file .</code></td><td>Out of the container. The container's name, a colon, then the path.</td></tr>
          <tr><td><code>docker cp file web:/path/</code></td><td>Into the container.</td></tr>
          <tr><td><code>docker cp web:/var/log/nginx ./logs</code></td><td>Folders work too, with everything inside.</td></tr>
        </tbody>
      </table>

      <div class="callout tip">
        <span class="callout-title">Works on a stopped container</span>
        The container crashed? Its files are still there until you <code>docker rm</code> it. Copy out the log or the
        config that broke it, without needing a shell.
      </div>

      <div class="callout warn">
        <span class="callout-title">For trying a fix, not for keeping it</span>
        A file you copy in lives only in that one container. Remove the container and it's gone. Once the fix works,
        put it in your image or in a volume.
      </div>

    `
    return playCp($(root, '#lab-cp'))
  },
}

function cpSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 130" role="img"
      aria-label="A config file is copied out of the web container to your machine, edited, and copied back in.">
    ${GRAD}
    <rect class="zone" x="14" y="14" width="300" height="102" rx="14"/>
    <text class="t-label" x="30" y="38">your machine</text>
    <g class="appear" data-k="local">${bx('localb', 60, 54, 210, '📄 default.conf', '', 40)}</g>
    <rect class="zone-fill" x="406" y="14" width="300" height="102" rx="12"/>
    <text class="t-label" x="422" y="38">container: web</text>
    ${bx('remote', 452, 54, 210, '📄 default.conf', 'up', 40)}
    <path class="arrow appear" data-k="out" d="M446 66 H276"/>
    <path class="arrow appear" data-k="in" d="M276 84 H446"/>
    <text class="t-mid t-label" data-k="dir" x="360" y="46"></text>
  </svg>`
}

function playCp(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const dir = (t: string) => ($(svg, '[data-k=dir]').textContent = t)
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=local], [data-k=out], [data-k=in]', false)
    setState(svg, '[data-k=localb]', '')
    setState(svg, '[data-k=remote]', 'up')
    dir('')
    chip(lab, 'docker cp')
    caption(lab, 'nginx’s config lives inside the container. You want to read it properly, and change it.')
    if (!(await pause(2400))) return

    if (!(await term.type('docker cp web:/etc/nginx/conf.d/default.conf .', pause))) return
    term.print('Successfully copied 3.07kB to /home/you/shop/.', 'dim')
    show(svg, '[data-k=out], [data-k=local]')
    dir('copy out')
    chip(lab, 'out')
    caption(lab, 'Copy it out: container name, colon, path. Now it’s a normal file on your machine.')
    if (!(await pause(3200))) return

    show(svg, '[data-k=out]', false)
    setState(svg, '[data-k=localb]', 'warn')
    dir('')
    chip(lab, 'editing', 'amber')
    caption(lab, 'Open it in your editor and make your change.')
    if (!(await pause(2600))) return

    if (!(await term.type('docker cp default.conf web:/etc/nginx/conf.d/default.conf', pause))) return
    term.print('Successfully copied 3.07kB to web:/etc/nginx/conf.d/default.conf', 'dim')
    show(svg, '[data-k=in]')
    setState(svg, '[data-k=localb]', '')
    setState(svg, '[data-k=remote]', 'warn')
    dir('copy in')
    chip(lab, 'in')
    caption(lab, 'Copy it back in, over the old one.')
    if (!(await pause(2400))) return

    if (!(await term.type('docker exec web nginx -s reload', pause))) return
    term.print('[notice] 42#42: signal process started', 'dim')
    setState(svg, '[data-k=remote]', 'up')
    chip(lab, 'applied', 'green')
    caption(lab, 'Tell nginx to reload, and your change is live. Good for testing a fix quickly.')
    if (!(await pause(4500))) return
  })
}
