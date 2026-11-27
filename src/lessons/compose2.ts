import type { Lesson } from './types.ts'
import { $, esc } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, autoTerm, tryIt, type Pause } from '../ui/watch.ts'
import { yamlBlock } from './compose.ts'

/** A "file card" in a figure: a title and a few lines of text. */
function card(k: string, x: number, y: number, w: number, h: number, title: string, lines: string[], keyPrefix = k): string {
  return `<g data-k="${k}" class="card-g">
    <rect class="hlbox" data-card="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" style="fill:none;stroke:var(--border)"/>
    <text class="t-label" x="${x + 12}" y="${y + 20}" style="font-weight:600;fill:var(--text)">${esc(title)}</text>
    ${lines.map((l, i) => `<text data-line="${keyPrefix}-${i}" x="${x + 12}" y="${y + 42 + i * 18}" style="font-size:12px">${esc(l)}</text>`).join('')}
  </g>`
}

function lightCards(svg: Element, keys: string[]) {
  svg.querySelectorAll<SVGElement>('[data-card]').forEach((r) => r.classList.toggle('on', keys.includes(r.dataset.card!)))
}

function dim(svg: Element, keys: string[]) {
  svg.querySelectorAll<SVGElement>('.card-g').forEach((g) => (g.style.opacity = keys.includes(g.dataset.k!) ? '0.3' : '1'))
}

function setLine(svg: Element, k: string, text: string, tone: '' | 'blue' | 'green' = '') {
  const t = $(svg, `[data-line="${k}"]`)
  t.textContent = text
  t.setAttribute('class', tone ? `t-${tone}` : '')
}

function arrows(svg: Element, on: string[]) {
  svg.querySelectorAll<SVGElement>('.arrow[data-a]').forEach((a) => a.classList.toggle('lit', on.includes(a.dataset.a!)))
}

/* ========================================================================== */
/* A. Env files & variables                                                   */
/* ========================================================================== */

const ENV_YAML = `
services:
  db:
    image: postgres:\${POSTGRES_VERSION:-17}
    env_file: db.env
    volumes:
      - postgres-db-storage:/var/lib/postgresql/data
volumes:
  postgres-db-storage:
`

export const composeEnv: Lesson = {
  id: 'compose-env',
  title: 'Env files & variables',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced Compose</span>
      <h1>Env files &amp; <span class="grad-text">variables</span></h1>
      <p class="lead">Two files look alike but do different jobs. <code>.env</code> fills in the compose file.
      <code>env_file</code> fills in the container.</p>

      ${watch('lab-env', 'Where each value goes', envSvg())}

      <p>The three files, side by side in your project folder:</p>
      ${yamlBlock(ENV_YAML)}
      ${yamlBlock('POSTGRES_VERSION=17', '.env')}
      ${yamlBlock('POSTGRES_PASSWORD=change-me\nPOSTGRES_DB=shop', 'db.env')}

      ${tryIt(`
# see the compose file with every value filled in
docker compose config
# a variable in your shell wins over .env
POSTGRES_VERSION=16 docker compose config
# use a different file instead of .env
docker compose --env-file .env.prod config
# what the container actually sees
docker compose run --rm db env
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>\${POSTGRES_VERSION}</code></td><td>The value, or empty if it isn't set.</td></tr>
          <tr><td><code>\${POSTGRES_VERSION:-17}</code></td><td>A default: 17 if it isn't set.</td></tr>
          <tr><td><code>\${POSTGRES_VERSION:?set it in .env}</code></td><td>Stop with this error if it isn't set.</td></tr>
        </tbody>
      </table>

      <div class="callout warn">
        <span class="callout-title">Don't commit your .env</span>
        Add <code>.env</code> and <code>db.env</code> to <code>.gitignore</code>. Commit a <code>.env.example</code> with
        placeholder values instead, so others know what to fill in.
      </div>

      <p>Next: splitting one setup into several files, for development and production.</p>
    `
    return playEnv($(root, '#lab-env'))
  },
}

function envSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label=".env fills in the variable in compose.yaml, which sets the image to postgres:17. db.env loads its variables into the container. A variable set in your shell overrides .env and changes the image to postgres:16.">
    ${GRAD}
    ${card('env', 14, 30, 216, 70, '.env', ['POSTGRES_VERSION=17'])}
    ${card('compose', 248, 30, 262, 92, 'compose.yaml', ['image: postgres:${POSTGRES_VERSION}', 'env_file: db.env'])}
    ${card('dbenv', 14, 168, 216, 88, 'db.env', ['POSTGRES_PASSWORD=change-me', 'POSTGRES_DB=shop'])}
    ${card('ctr', 540, 30, 168, 226, 'container: db', ['image: ?', '', 'environment:', '', ''])}
    <g class="appear" data-k="shell">${card('sh', 14, 268, 216, 28, '$ POSTGRES_VERSION=16 …', [])}</g>

    <path class="arrow" data-a="a1" d="M232 64 H242"/>
    <path class="arrow" data-a="a2" d="M512 64 H534"/>
    <path class="arrow" data-a="a3" d="M232 212 H534"/>
    <path class="arrow" data-a="a4" d="M232 282 H379 V128"/>
  </svg>`
}

function playEnv(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  return autoplay(lab, async (pause: Pause) => {
    lightCards(svg, [])
    arrows(svg, [])
    show(svg, '[data-k=shell]', false)
    setLine(svg, 'compose-0', 'image: postgres:${POSTGRES_VERSION}')
    setLine(svg, 'ctr-0', 'image: ?')
    setLine(svg, 'ctr-3', '')
    setLine(svg, 'ctr-4', '')
    chip(lab, 'two env files')
    caption(lab, '.env and db.env look alike. Watch where each one goes.')
    if (!(await pause(2600))) return

    lightCards(svg, ['env', 'compose'])
    arrows(svg, ['a1'])
    chip(lab, '.env')
    caption(lab, '.env fills in ${…} inside compose.yaml itself. Compose reads it automatically.')
    if (!(await pause(1200))) return
    setLine(svg, 'compose-0', 'image: postgres:17', 'blue')
    if (!(await pause(2600))) return

    lightCards(svg, ['compose', 'ctr'])
    arrows(svg, ['a2'])
    setLine(svg, 'ctr-0', 'image: postgres:17', 'blue')
    caption(lab, 'So the container runs postgres:17. But POSTGRES_VERSION itself never reaches the container.')
    if (!(await pause(3200))) return

    lightCards(svg, ['dbenv', 'ctr'])
    arrows(svg, ['a3'])
    chip(lab, 'env_file')
    setLine(svg, 'ctr-3', 'POSTGRES_PASSWORD=…', 'green')
    setLine(svg, 'ctr-4', 'POSTGRES_DB=shop', 'green')
    caption(lab, 'env_file: db.env is different: its variables go into the container’s environment.')
    if (!(await pause(3600))) return

    lightCards(svg, ['sh', 'compose', 'ctr'])
    arrows(svg, ['a4', 'a2'])
    show(svg, '[data-k=shell]')
    chip(lab, 'shell wins', 'amber')
    setLine(svg, 'compose-0', 'image: postgres:16', 'blue')
    setLine(svg, 'ctr-0', 'image: postgres:16', 'blue')
    caption(lab, 'A variable set in your shell beats .env. Handy for a one-off: POSTGRES_VERSION=16 docker compose up.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* B. Multiple files                                                          */
/* ========================================================================== */

const BASE_YAML = `
services:
  web:
    image: ghcr.io/acme/shop-web:1.4.0
    environment:
      APP_ENV: production
`
const OVERRIDE_YAML = `
services:
  web:
    build: ./web
    ports:
      - "8080:3000"
    environment:
      APP_ENV: development
    volumes:
      - ./web/src:/app/src
`
const PROD_YAML = `
services:
  web:
    ports:
      - "80:3000"
    restart: unless-stopped
`
const INCLUDE_YAML = `
include:
  - ./monitoring/compose.yaml
services:
  web:
    image: ghcr.io/acme/shop-web:1.4.0
`

export const composeFiles: Lesson = {
  id: 'compose-files',
  title: 'Multiple files',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced Compose</span>
      <h1>Multiple <span class="grad-text">files</span></h1>
      <p class="lead">Keep what's shared in one file, and what's different for development or production in
      others. Compose merges them.</p>

      ${watch('lab-files', 'Same app, two setups', filesSvg())}

      <p>The shared base, used everywhere:</p>
      ${yamlBlock(BASE_YAML)}
      <p>Development extras. Compose loads this file automatically, because of its name:</p>
      ${yamlBlock(OVERRIDE_YAML, 'compose.override.yaml')}
      <p>Production extras, used only when you ask for them:</p>
      ${yamlBlock(PROD_YAML, 'compose.prod.yaml')}

      ${tryIt(`
# development: compose.yaml + compose.override.yaml, automatically
docker compose up -d
# production: name the files yourself, in order
docker compose -f compose.yaml -f compose.prod.yaml up -d
# see exactly what the merge produces
docker compose -f compose.yaml -f compose.prod.yaml config
`)}

      <div class="list-group">
        <div class="card"><span class="icon">✍️</span><h4>Later files win</h4><p>A single value, like <code>APP_ENV</code>, is replaced by the last file that sets it.</p></div>
        <div class="card"><span class="icon">➕</span><h4>Lists add up</h4><p><code>ports</code> and <code>volumes</code> from each file are combined.</p></div>
        <div class="card"><span class="icon">🔍</span><h4>Check the result</h4><p><code>docker compose config</code> prints the merged file.</p></div>
      </div>

      <h2 id="include">Pulling in another project: include</h2>
      <p>For a separate piece with its own folder, like monitoring, <code>include</code> loads its compose file
      as part of yours, with paths relative to that folder:</p>
      ${yamlBlock(INCLUDE_YAML)}

      <p>That's the end of this deep dive. Back to the course: where images live.</p>
    `
    return playFiles($(root, '#lab-files'))
  },
}

function filesSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 320" role="img"
      aria-label="In development, compose.yaml and compose.override.yaml merge into one setup. In production, compose.yaml and compose.prod.yaml merge instead, and the override file is ignored.">
    ${GRAD}
    ${card('base', 14, 14, 220, 96, 'compose.yaml', ['image: shop-web:1.4.0', 'APP_ENV: production'])}
    ${card('over', 250, 14, 220, 96, 'compose.override.yaml', ['build: ./web', 'ports: 8080:3000', 'APP_ENV: development'])}
    ${card('prod', 486, 14, 220, 96, 'compose.prod.yaml', ['ports: 80:3000', 'restart: unless-stopped'])}
    <text class="t-mid t-blue" data-k="cmd" x="360" y="140" style="font-size:13px"></text>
    <path class="arrow lit" d="M360 150 V170"/>
    ${card('res', 170, 176, 380, 136, 'what runs', ['', '', '', '', ''])}
  </svg>`
}

function playFiles(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const result = (lines: [string, '' | 'blue' | 'green'][]) => {
    for (let i = 0; i < 5; i++) setLine(svg, `res-${i}`, lines[i]?.[0] ?? '', lines[i]?.[1] ?? '')
  }
  return autoplay(lab, async (pause: Pause) => {
    lightCards(svg, [])
    dim(svg, [])
    result([])
    $(svg, '[data-k=cmd]').textContent = ''
    chip(lab, 'three files')
    caption(lab, 'One shared file, plus one file per setup.')
    if (!(await pause(2600))) return

    // Development
    chip(lab, 'development')
    $(svg, '[data-k=cmd]').textContent = '$ docker compose up -d'
    lightCards(svg, ['base', 'over', 'res'])
    dim(svg, ['prod'])
    caption(lab, 'A plain docker compose up loads compose.yaml, then compose.override.yaml, automatically.')
    if (!(await pause(1400))) return
    result([
      ['image: shop-web:1.4.0', ''],
      ['build: ./web', 'blue'],
      ['ports: 8080:3000', 'blue'],
      ['APP_ENV: development   ← override wins', 'blue'],
    ])
    if (!(await pause(2200))) return
    caption(lab, 'Both set APP_ENV. The later file wins, so development it is.')
    if (!(await pause(3200))) return

    // Production
    chip(lab, 'production', 'green')
    $(svg, '[data-k=cmd]').textContent = '$ docker compose -f compose.yaml -f compose.prod.yaml up -d'
    lightCards(svg, ['base', 'prod', 'res'])
    dim(svg, ['over'])
    result([])
    caption(lab, 'With -f, Compose loads exactly the files you name. The override file is ignored.')
    if (!(await pause(1400))) return
    result([
      ['image: shop-web:1.4.0', ''],
      ['APP_ENV: production', ''],
      ['ports: 80:3000', 'green'],
      ['restart: unless-stopped', 'green'],
    ])
    if (!(await pause(2200))) return
    caption(lab, 'The released image, on port 80, restarting on failure. Same base, a different setup.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* C. Secrets                                                                 */
/* ========================================================================== */

const SECRET_YAML = `
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
    volumes:
      - postgres-db-storage:/var/lib/postgresql/data
secrets:
  db_password:
    file: ./secrets/db_password.txt
volumes:
  postgres-db-storage:
`

export const composeSecrets: Lesson = {
  id: 'compose-secrets',
  title: 'Secrets',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Docker Compose</span>
      <h1><span class="grad-text">Secrets</span></h1>
      <p class="lead">Environment variables are easy to leak. A <strong>secret</strong> arrives as a file inside
      the container instead, and only there.</p>

      ${watch('lab-secret', 'Env var vs secret', secretSvg(), true)}

      ${yamlBlock(SECRET_YAML)}

      ${tryIt(`
mkdir -p secrets
printf 'change-me' > secrets/db_password.txt
docker compose up -d
# inside: the app reads it as a file
docker compose exec db cat /run/secrets/db_password
# outside: inspect shows a path, not the password
docker inspect acme-db-1 --format '{{json .Config.Env}}'
`)}

      <div class="callout">
        <span class="callout-title">The _FILE convention</span>
        Many official images, like postgres and mysql, accept <code>…_FILE</code> variables that point to a
        secret file. For your own app, read the file at <code>/run/secrets/&lt;name&gt;</code>.
      </div>

      <div class="callout warn">
        <span class="callout-title">Keep the folder out of git</span>
        Add <code>secrets/</code> to <code>.gitignore</code>.
      </div>

      <p>That's Compose. Next: where images live, and how to share your own.</p>
      <p style="color:var(--text-muted)">Want to go deeper? The <a href="#/compose-env">Advanced Compose</a>
      lessons cover env files and splitting into multiple files.</p>
    `
    return playSecret($(root, '#lab-secret'))
  },
}

function secretSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 210" role="img"
      aria-label="With an environment variable, the password shows up in docker inspect. With a secret, the container gets a file at /run/secrets/db_password, and inspect only shows the path.">
    ${GRAD}
    <text class="t-title" x="20" y="22">environment variable</text>
    <text class="t-title" x="380" y="22">secret</text>
    <line x1="360" y1="8" x2="360" y2="204" style="stroke:var(--border);stroke-dasharray:4 5"/>

    <rect class="zone-fill" x="20" y="36" width="320" height="80" rx="12"/>
    <text class="t-label" x="34" y="58">container: db</text>
    <text x="34" y="92" style="font-size:13px">POSTGRES_PASSWORD=change-me</text>
    <text class="t-red appear" data-k="leak" x="20" y="146" style="font-size:12.5px">👁 shows up in docker inspect,</text>
    <text class="t-red appear" data-k="leak2" x="20" y="166" style="font-size:12.5px">   in logs and in child processes</text>

    <rect class="zone-fill" x="380" y="36" width="320" height="80" rx="12"/>
    <text class="t-label" x="394" y="58">container: db</text>
    <text x="394" y="92" style="font-size:13px">📄 /run/secrets/db_password</text>
    <line x1="540" y1="116" x2="540" y2="150" style="stroke:var(--harbor-blue);stroke-width:3"/>
    <rect x="430" y="150" width="220" height="34" rx="8" style="fill:var(--surface-2);stroke:var(--border)"/>
    <text class="t-mid" x="540" y="172" style="font-size:12.5px">./secrets/db_password.txt</text>
    <text class="t-green appear" data-k="safe" x="380" y="202" style="font-size:12.5px">🔒 inspect only shows the path</text>
  </svg>`
}

function playSecret(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, '[data-k=leak], [data-k=leak2], [data-k=safe]', false)
    chip(lab, 'env var')
    caption(lab, 'Left: the password as an environment variable. Anyone who can run docker inspect can read it.')
    if (!(await term.type(`docker inspect acme-db-1 --format '{{json .Config.Env}}'`, pause))) return
    term.print('["POSTGRES_PASSWORD=change-me","PATH=/usr/local/sbin:…","PG_MAJOR=17",…]', 'err')
    show(svg, '[data-k=leak], [data-k=leak2]')
    chip(lab, 'leaked', 'red')
    if (!(await pause(3400))) return

    term.clear()
    chip(lab, 'secret')
    caption(lab, 'Right: the same password as a secret. Compose mounts it as a file, at /run/secrets/db_password.')
    if (!(await term.type(`docker inspect acme-db-1 --format '{{json .Config.Env}}'`, pause))) return
    term.print('["POSTGRES_PASSWORD_FILE=/run/secrets/db_password","PATH=/usr/local/sbin:…","PG_MAJOR=17",…]', 'ok')
    show(svg, '[data-k=safe]')
    chip(lab, 'only a path', 'green')
    caption(lab, 'Now inspect shows where the password is, not what it is.')
    if (!(await pause(3000))) return

    if (!(await term.type('docker compose exec db cat /run/secrets/db_password', pause))) return
    term.print('change-me')
    caption(lab, 'Inside the container, postgres reads the file. That’s the only place the password lives.')
    if (!(await pause(4500))) return
  })
}
