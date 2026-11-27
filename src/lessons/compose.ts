import type { Lesson } from './types.ts'
import { $, esc } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, autoTerm, tryIt, type Pause } from '../ui/watch.ts'
import { bx } from './running1.ts'

/* Shared: a compose.yaml shown as a copyable code block, one span per line --- */

export function yamlBlock(yaml: string, file = 'compose.yaml', extra = ''): string {
  const lines = yaml.replace(/^\n/, '').replace(/\n$/, '').split('\n')
  const body = lines
    .map((l, i) => {
      const t = l.trimStart().startsWith('#') ? `<span class="cm">${esc(l)}</span>` : esc(l)
      return `<span class="ln" data-ln="${i}">${t || ' '}</span>`
    })
    .join('\n')
  return `<div class="code ${extra}"><span class="file">${file}</span><pre>${body}</pre></div>`
}

/** Highlight lines [from, to] of a yamlBlock. */
export function highlight(block: HTMLElement, ranges: [number, number][]) {
  const pre = block.querySelector('pre')!
  pre.querySelectorAll('.ln').forEach((l) => l.classList.remove('hl'))
  for (const [a, b] of ranges)
    for (let i = a; i <= b; i++) pre.querySelector(`[data-ln="${i}"]`)?.classList.add('hl')
}

/** Scroll the code block (not the page) so line `n` is near the top. */
export function scrollToLine(block: HTMLElement, n: number) {
  const pre = block.querySelector('pre')!
  const line = pre.querySelector<HTMLElement>(`[data-ln="${n}"]`)
  if (line) pre.scrollTo({ top: Math.max(0, line.offsetTop - pre.offsetTop - 40), behavior: 'smooth' })
}

/* The first stack: a database and a web server --------------------------- */

const FIRST_YAML = `
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: example
    volumes:
      - postgres-db-storage:/var/lib/postgresql/data
  web:
    image: nginx:1.27
    ports:
      - "8080:80"
volumes:
  postgres-db-storage:
`

/* ========================================================================== */
/* 1. Why Compose?                                                            */
/* ========================================================================== */

export const whyCompose: Lesson = {
  id: 'why-compose',
  title: 'Why Compose?',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Docker Compose</span>
      <h1>Why <span class="grad-text">Compose</span>?</h1>
      <p class="lead">Real apps are several containers. Instead of typing a pile of <code>docker run</code>
      commands, you describe them once in a file, and Compose makes it so. That's <strong>declarative</strong>.</p>

      ${watch('lab-why', 'From commands to a file', whySvg())}

      <p>The same stack, both ways. By hand:</p>
      ${tryIt(`
docker network create acme
docker volume create postgres-db-storage
docker run -d --name db --network acme -e POSTGRES_PASSWORD=example -v postgres-db-storage:/var/lib/postgresql/data postgres:17
docker run -d --name web --network acme -p 8080:80 nginx:1.27
`, 'by hand')}
      <p>With Compose, save this as <code>compose.yaml</code> in a folder called <code>acme</code>, then run
      <code>docker compose up -d</code>:</p>
      ${yamlBlock(FIRST_YAML)}

      <h2 id="history">A short history</h2>
      <ol class="timeline">
        <li><b>2013</b><strong>Fig</strong>, by a small startup called Orchard, becomes a developer favourite.</li>
        <li><b>2014</b>Docker buys Orchard. Fig becomes <strong>Docker Compose</strong>, a separate tool: <code>docker-compose</code>.</li>
        <li><b>2020</b>The file format becomes an open standard: the <strong>Compose Specification</strong>.</li>
        <li class="docker"><b>2022</b>Compose V2, rewritten in Go, is built into Docker itself: <code>docker compose</code>.</li>
      </ol>

      <div class="callout warn">
        <span class="callout-title">docker-compose vs docker compose</span>
        Old tutorials use <code>docker-compose</code>, with a hyphen. That's the retired V1 tool. Today it's
        <code>docker compose</code>, with a space.
      </div>

      <p>Next: your first <code>compose.yaml</code>, up and down.</p>
    `
    return playWhy($(root, '#lab-why'))
  },
}

const CMDS = [
  ['docker network create acme'],
  ['docker volume create postgres-db-storage'],
  ['docker run -d --name db --network acme', '  -e POSTGRES_PASSWORD=example', '  -v postgres-db-storage:… postgres:17'],
  ['docker run -d --name web --network acme', '  -p 8080:80 nginx:1.27'],
]
const CMD_Y = [60, 106, 152, 228]
const YAML_LINES = FIRST_YAML.trim()
  .split('\n')
  .map((l) => l.replace('/var/lib/postgresql/data', '…/data')) // shortened in the figure only
const yY = (i: number) => 60 + i * 19
// Which yaml lines each command becomes
const MAP: [number, number][] = [
  [0, 0],
  [11, 12],
  [1, 6],
  [7, 10],
]

function whySvg(): string {
  return `<svg class="fig" viewBox="0 0 720 350" role="img"
      aria-label="Four docker commands typed by hand map, one by one, to the parts of a compose.yaml file, which then runs with a single docker compose up.">
    ${GRAD}
    <text class="t-title" x="14" y="24">typed by hand</text>
    <text class="t-title" x="376" y="24">compose.yaml</text>
    ${CMDS.map((c, i) => {
      const y = CMD_Y[i]
      return `<rect class="hlbox" data-c="${i}" x="8" y="${y - 16}" width="346" height="${c.length * 19 + 10}" rx="8"/>
        ${c.map((l, j) => `<text x="16" y="${y + j * 19}" style="font-size:13.5px">${esc(l)}</text>`).join('')}`
    }).join('')}
    ${MAP.map(([a, b], i) => `<rect class="hlbox" data-y="${i}" x="370" y="${yY(a) - 14}" width="342" height="${(b - a + 1) * 19 + 2}" rx="6"/>`).join('')}
    ${YAML_LINES.map((l, i) => `<text x="380" y="${yY(i)}" style="font-size:13.5px">${esc(l)}</text>`).join('')}
    <text class="t-label t-blue appear" data-k="netnote" x="480" y="${yY(0)}">← a network comes free</text>
    <g class="appear" data-k="up">
      <rect x="196" y="310" width="328" height="34" rx="17" fill="url(#figGrad)"/>
      <text class="t-mid" x="360" y="332" style="fill:#fff;font-weight:600">$ docker compose up -d</text>
    </g>
  </svg>`
}

function playWhy(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const lit = (i: number | null) => {
    svg.querySelectorAll<SVGElement>('[data-c]').forEach((r) => r.classList.toggle('on', r.dataset.c === String(i)))
    svg.querySelectorAll<SVGElement>('[data-y]').forEach((r) => r.classList.toggle('on', r.dataset.y === String(i)))
  }
  const steps = [
    'You don’t need to create a network: Compose makes one for your project automatically.',
    'Each named volume is listed once, at the bottom.',
    'Each docker run becomes a service: its image, its settings, its volumes.',
    'Same for web: the image and its published port.',
  ]
  return autoplay(lab, async (pause: Pause) => {
    lit(null)
    show(svg, '[data-k=netnote], [data-k=up]', false)
    chip(lab, '4 commands')
    caption(lab, 'Four commands to start a database and a web server. Now the same thing, as a file.')
    if (!(await pause(3000))) return
    for (let i = 0; i < CMDS.length; i++) {
      lit(i)
      if (i === 0) show(svg, '[data-k=netnote]')
      chip(lab, `${i + 1} of 4`)
      caption(lab, steps[i])
      if (!(await pause(3000))) return
    }
    lit(null)
    show(svg, '[data-k=up]')
    chip(lab, '1 command', 'green')
    caption(lab, 'Now one command starts it all. Commit the file, and anyone can run the same stack.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* 2. Your first compose.yaml                                                 */
/* ========================================================================== */

export const firstCompose: Lesson = {
  id: 'first-compose',
  title: 'Your first compose.yaml',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Docker Compose</span>
      <h1>Your first <span class="grad-text">compose.yaml</span></h1>
      <p class="lead">One file, three commands: <code>up</code>, <code>ps</code> and <code>down</code>.</p>

      ${watch('lab-up', 'up, ps, down', upSvg(), true)}

      <p>The file, in a folder called <code>acme</code>:</p>
      ${yamlBlock(FIRST_YAML)}

      ${tryIt(`
cd acme
docker compose up -d
docker compose ps
curl -I localhost:8080
docker compose logs web
docker compose down
`)}

      <div class="list-group">
        <div class="card"><span class="icon">📁</span><h4>The project name is the folder name</h4><p>In a folder called <code>acme</code>, everything is prefixed with <code>acme</code>.</p></div>
        <div class="card"><span class="icon">🏷️</span><h4>Containers are named for you</h4><p><code>acme-db-1</code>: project, service, number.</p></div>
        <div class="card"><span class="icon">📞</span><h4>Services find each other by name</h4><p>From web, the database is just <code>db</code>, on its own port 5432.</p></div>
      </div>

      <div class="callout danger">
        <span class="callout-title">down -v deletes your data</span>
        <code>docker compose down</code> keeps volumes. <code>docker compose down -v</code> deletes them too.
      </div>

      <p>Next: the features you'll actually use.</p>
    `
    return playUp($(root, '#lab-up'))
  },
}

function upSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 230" role="img"
      aria-label="docker compose up creates a network, a volume, and the db and web containers. docker compose down removes the containers and the network, but keeps the volume.">
    ${GRAD}
    <rect class="zone" x="14" y="10" width="692" height="212" rx="16"/>
    <text class="t-label" x="32" y="32">project: acme (the folder name)</text>
    <g class="appear" data-k="net">
      <rect class="zone lit" x="40" y="44" width="420" height="96" rx="12" style="fill:color-mix(in srgb, var(--harbor-blue) 6%, transparent)"/>
      <text class="t-label t-blue" x="56" y="64">network: acme_default</text>
    </g>
    <g class="appear" data-k="db">${bx('dbb', 64, 78, 170, 'acme-db-1', 'up', 40)}
      <line x1="149" y1="118" x2="149" y2="168" style="stroke:var(--harbor-blue);stroke-width:3"/></g>
    <g class="appear" data-k="web">${bx('webb', 264, 78, 170, 'acme-web-1', 'up', 40)}</g>
    <g class="appear" data-k="port">
      <line x1="434" y1="98" x2="520" y2="98" style="stroke:var(--harbor-blue);stroke-width:3"/>
      ${bx('portb', 520, 82, 80, ':8080', 'lit', 32)}
      <text class="t-label" x="610" y="103">your machine</text>
    </g>
    <g class="appear" data-k="vol">
      ${bx('volb', 40, 168, 300, '🗄️ acme_postgres-db-storage', 'up', 40)}
    </g>
    <text class="t-green appear" data-k="kept" x="356" y="193">kept ✓</text>
  </svg>`
}

function playUp(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const all = '[data-k=net],[data-k=db],[data-k=web],[data-k=port],[data-k=vol],[data-k=kept]'
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, all, false)
    chip(lab, 'nothing running')
    caption(lab, 'A folder called acme, with a compose.yaml inside.')
    if (!(await term.type('docker compose up -d', pause))) return
    term.print('[+] Running 4/4')
    chip(lab, 'up', 'amber')
    const steps: [string, string, string][] = [
      [' ✔ Network acme_default                  Created', 'net', 'Compose creates a network for the project…'],
      [' ✔ Volume "acme_postgres-db-storage"     Created', 'vol', '…the named volume…'],
      [' ✔ Container acme-db-1                   Started', 'db', '…then a container for each service.'],
      [' ✔ Container acme-web-1                  Started', 'web', '…then a container for each service.'],
    ]
    for (const [line, k, cap] of steps) {
      if (!(await pause(700))) return
      term.print(line, 'ok')
      show(svg, `[data-k=${k}]`)
      if (k === 'web') show(svg, '[data-k=port]')
      caption(lab, cap)
    }
    chip(lab, '2 running', 'green')
    if (!(await pause(2200))) return

    if (!(await term.type('docker compose ps', pause))) return
    term.print(
      'NAME         IMAGE         COMMAND                  SERVICE   CREATED          STATUS         PORTS\n' +
        'acme-db-1    postgres:17   "docker-entrypoint.s…"   db        12 seconds ago   Up 11 seconds  5432/tcp\n' +
        'acme-web-1   nginx:1.27    "/docker-entrypoint.…"   web       12 seconds ago   Up 11 seconds  0.0.0.0:8080->80/tcp',
    )
    caption(lab, 'ps shows just this project’s containers. Names are project-service-number.')
    if (!(await pause(3200))) return

    if (!(await term.type('docker compose down', pause))) return
    term.print('[+] Running 3/3\n ✔ Container acme-web-1   Removed\n ✔ Container acme-db-1    Removed\n ✔ Network acme_default   Removed', 'ok')
    show(svg, '[data-k=net],[data-k=db],[data-k=web],[data-k=port]', false)
    show(svg, '[data-k=kept]')
    chip(lab, 'down')
    caption(lab, 'down removes the containers and the network. The volume stays, and so does your data.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* 3. Compose features                                                        */
/* ========================================================================== */

const SHOP_YAML = `
services:
  web:
    build: ./web
    ports:
      - "8080:3000"
    env_file: .env
    environment:
      DATABASE_URL: postgres://postgres:\${POSTGRES_PASSWORD}@db:5432/shop
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped
    develop:
      watch:
        - action: sync
          path: ./web/src
          target: /app/src

  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
      POSTGRES_DB: shop
    volumes:
      - postgres-db-storage:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres"]
      interval: 5s
      retries: 5
    deploy:
      resources:
        limits:
          memory: 512M

  adminer:
    image: adminer:4
    ports:
      - "8081:8080"
    profiles: [debug]

volumes:
  postgres-db-storage:
`

// A guided tour: which lines to light up, and what to say about them
const TOUR: { r: [number, number][]; chip: string; cap: string }[] = [
  { r: [[2, 2]], chip: 'build', cap: 'build: Compose builds web from the Dockerfile in ./web, instead of pulling an image.' },
  { r: [[3, 4]], chip: 'ports', cap: 'ports: your 8080 → the container’s 3000. HOST:CONTAINER, as always.' },
  { r: [[5, 5], [21, 21]], chip: '.env', cap: '${POSTGRES_PASSWORD} comes from a .env file next to compose.yaml. Keep secrets out of the file you commit.' },
  { r: [[6, 7]], chip: 'environment', cap: 'environment: web reaches the database by its service name, db, on its own port 5432.' },
  { r: [[8, 10], [25, 28]], chip: 'depends_on', cap: 'depends_on + healthcheck: web waits until db actually answers, not just until it starts.' },
  { r: [[11, 11]], chip: 'restart', cap: 'restart: unless-stopped brings web back if it crashes, or after a reboot.' },
  { r: [[12, 16]], chip: 'watch', cap: 'develop.watch: with docker compose watch, saving a file syncs it into the running container.' },
  { r: [[23, 24], [40, 41]], chip: 'volumes', cap: 'volumes: the database files live in a named volume, declared once at the bottom.' },
  { r: [[29, 32]], chip: 'limits', cap: 'deploy.resources.limits: db can’t use more than 512 MB of memory.' },
  { r: [[34, 38]], chip: 'profiles', cap: 'profiles: adminer, a database UI, only starts with docker compose --profile debug up.' },
]

export const composeFeatures: Lesson = {
  id: 'compose-features',
  title: 'Compose features',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Docker Compose</span>
      <h1>Compose <span class="grad-text">features</span></h1>
      <p class="lead">One real file, toured feature by feature. Watch the highlight move.</p>

      ${watch('lab-tour', 'A tour of compose.yaml', yamlBlock(SHOP_YAML, 'compose.yaml', 'tour'))}

      <p>And the <code>.env</code> file next to it, which you don't commit:</p>
      ${yamlBlock('POSTGRES_PASSWORD=change-me', '.env')}

      <p>The commands you'll use with it:</p>
      <table class="simple">
        <tbody>
          <tr><td><code>docker compose up -d</code></td><td>Build what's needed, start everything in the background.</td></tr>
          <tr><td><code>docker compose watch</code></td><td>Start, then sync your code changes as you save.</td></tr>
          <tr><td><code>docker compose --profile debug up -d</code></td><td>Also start the services in the <code>debug</code> profile.</td></tr>
          <tr><td><code>docker compose logs -f web</code></td><td>Follow one service's output.</td></tr>
          <tr><td><code>docker compose exec web sh</code></td><td>A shell inside a running service.</td></tr>
          <tr><td><code>docker compose config</code></td><td>Print the final file, with <code>.env</code> values filled in. Great for debugging.</td></tr>
        </tbody>
      </table>

      <p>Next: a realistic stack, starting in the right order.</p>
    `
    return playTour($(root, '#lab-tour'))
  },
}

function playTour(lab: HTMLElement) {
  const block = $(lab, '.code')
  return autoplay(lab, async (pause: Pause) => {
    highlight(block, [])
    chip(lab, 'compose.yaml')
    caption(lab, 'A small online shop: a web app, its database, and a database UI for debugging.')
    if (!(await pause(2600))) return
    for (const step of TOUR) {
      highlight(block, step.r)
      chip(lab, step.chip)
      caption(lab, step.cap)
      // Show each highlighted part in turn, so nothing stays out of view
      for (const [a] of step.r) {
        scrollToLine(block, a)
        if (!(await pause(step.r.length > 1 ? 2600 : 4200))) return
      }
    }
    highlight(block, [])
  })
}

/* ========================================================================== */
/* 4. A realistic stack                                                       */
/* ========================================================================== */

const STACK_YAML = `
services:
  web:
    image: nginx:1.27
    ports:
      - "8080:80"
    depends_on:
      - api
    restart: unless-stopped

  api:
    build: ./api
    environment:
      DATABASE_URL: postgres://postgres:\${POSTGRES_PASSWORD}@db:5432/shop
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
      POSTGRES_DB: shop
    volumes:
      - postgres-db-storage:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres"]
      interval: 5s
      retries: 5
    restart: unless-stopped

  cache:
    image: redis:7
    volumes:
      - redis-cache-storage:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      retries: 5
    restart: unless-stopped

volumes:
  postgres-db-storage:
  redis-cache-storage:
`

export const realisticStack: Lesson = {
  id: 'realistic-stack',
  title: 'A realistic stack',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Docker Compose</span>
      <h1>A realistic <span class="grad-text">stack</span></h1>
      <p class="lead">A web front, an API, a database and a cache. Compose starts them in the right order, and
      brings them back when they fall over.</p>

      ${watch('lab-stack', 'Start order, then a crash', stackSvg())}

      <p>The file. <code>api</code> is your own code, built from <code>./api</code>:</p>
      ${yamlBlock(STACK_YAML)}

      ${tryIt(`
docker compose up -d
# watch the STATUS column: starting, then healthy
docker compose ps
# simulate a crash: stop the database's main process
docker compose exec db kill 1
# a few seconds later, it's back
docker compose ps
`)}

      <div class="callout">
        <span class="callout-title">Starting isn't ready</span>
        A plain <code>depends_on</code> only waits for a container to <em>start</em>. Add a
        <code>healthcheck</code> and <code>condition: service_healthy</code> to wait until it actually answers.
      </div>

      <p>Next: keeping passwords out of environment variables, with secrets.</p>
    `
    return playStack($(root, '#lab-stack'))
  },
}

function stackSvg(): string {
  // The status sits beside each box: left or right, wherever there's room
  const node = (k: string, x: number, y: number, label: string, side: 'left' | 'right') => `<g data-k="${k}">
      ${bx(`${k}b`, x, y, 170, label, '', 40)}
      <text class="t-label ${side === 'left' ? 't-end' : ''}" data-s="${k}" x="${side === 'left' ? x - 10 : x + 180}" y="${y + 25}"></text></g>`
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="db and cache start first and become healthy. Then api starts, then web. When db crashes, Compose restarts it and it becomes healthy again.">
    ${GRAD}
    <path class="arrow" d="M360 70 V112"/>
    <path class="arrow" d="M330 152 L220 196"/>
    <path class="arrow" d="M390 152 L500 196"/>
    ${node('web', 275, 22, '🌐 web · nginx', 'left')}
    ${node('api', 275, 112, '⚙️ api · your code', 'right')}
    ${node('db', 100, 198, '🐘 db · postgres', 'left')}
    ${node('cache', 450, 198, '⚡ cache · redis', 'right')}
    <g class="appear" data-k="port">${bx('portb', 520, 26, 80, ':8080', 'lit', 32)}
      <line x1="445" y1="42" x2="520" y2="42" style="stroke:var(--harbor-blue);stroke-width:3"/></g>
  </svg>`
}

function playStack(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  type St = '' | 'waiting' | 'starting' | 'healthy' | 'running' | 'exited (0)' | 'restarting'
  const set = (k: string, st: St) => {
    const cls = st === 'healthy' || st === 'running' ? 'up' : st === 'starting' || st === 'restarting' ? 'warn' : st.startsWith('exited') ? 'err' : ''
    setState(svg, `[data-k=${k}b]`, cls)
    $(svg, `[data-s=${k}]`).textContent = st
  }
  return autoplay(lab, async (pause: Pause) => {
    ;['web', 'api', 'db', 'cache'].forEach((k) => set(k, ''))
    show(svg, '[data-k=port]', false)
    chip(lab, 'docker compose up -d')
    caption(lab, 'docker compose up -d. Compose reads depends_on to work out the order.')
    if (!(await pause(2400))) return

    set('db', 'starting')
    set('cache', 'starting')
    set('api', 'waiting')
    set('web', 'waiting')
    chip(lab, 'starting', 'amber')
    caption(lab, 'db and cache depend on nothing, so they start first. api waits for them to be healthy.')
    if (!(await pause(3200))) return

    set('cache', 'healthy')
    if (!(await pause(900))) return
    set('db', 'healthy')
    caption(lab, 'Their healthchecks pass: pg_isready and redis-cli ping both answer.')
    if (!(await pause(2600))) return

    set('api', 'running')
    caption(lab, 'Now api starts, and can connect straight away.')
    if (!(await pause(1800))) return
    set('web', 'running')
    show(svg, '[data-k=port]')
    chip(lab, 'all up', 'green')
    caption(lab, 'Then web, the front door, on localhost:8080.')
    if (!(await pause(3000))) return

    set('db', 'exited (0)')
    chip(lab, 'db crashed', 'red')
    caption(lab, 'The database process dies.')
    if (!(await pause(2200))) return
    set('db', 'restarting')
    chip(lab, 'restarting', 'amber')
    caption(lab, 'restart: unless-stopped tells Docker to start it again, right away.')
    if (!(await pause(2400))) return
    set('db', 'healthy')
    chip(lab, 'recovered', 'green')
    caption(lab, 'Healthy again, with its data intact, thanks to the volume.')
    if (!(await pause(4500))) return
  })
}
