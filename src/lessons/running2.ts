import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, autoTerm, tryIt, type Pause } from '../ui/watch.ts'
import { bx, move, ID } from './running1.ts'


/** Put an SVG element back where it was drawn, without animating. */
function snap(el: SVGElement) {
  el.style.transition = 'none'
  el.style.transform = ''
  void el.getBoundingClientRect()
  el.style.transition = ''
}

/* ========================================================================== */
/* 5. Networks                                                                */
/* ========================================================================== */

export const networks: Lesson = {
  id: 'networks',
  title: 'Networks',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1><span class="grad-text">Networks</span></h1>
      <p class="lead">Containers on the same <strong>network</strong> can reach each other by name. But only on a
      network you create.</p>

      ${watch('lab-net', 'Can api reach db?', netSvg())}

      <p>The commands behind each step:</p>
      <div class="code"><span class="file">terminal</span><pre><span class="cm"># 1. Start two containers, on the default network</span>
docker run -d --name db -e POSTGRES_PASSWORD=example postgres
docker run -d --name api alpine sleep infinity

<span class="cm"># 2. From api, try to reach db by name</span>
docker exec api ping -c1 db
<span class="out err">ping: bad address 'db'</span>

<span class="cm"># 3. Create a network, and connect both containers to it</span>
docker network create acme
docker network connect acme db
docker network connect acme api

<span class="cm"># 4. Try again</span>
docker exec api ping -c1 db
<span class="out ok">PING db (172.18.0.3): 56 data bytes
64 bytes from 172.18.0.3: seq=0 ttl=64 time=0.091 ms</span></pre></div>

      <p>Shortcut: start containers straight on the network with <code>docker run --network acme …</code>, and
      you can skip the <code>connect</code> commands.</p>

      <h2 id="walls">Networks are walls</h2>
      <p>A network is a private space. Inside it, containers talk freely on their own ports. From another network,
      or from outside Docker, there's no way in, unless you publish a port.</p>

      ${watch('lab-walls', 'Who can reach whom?', wallsSvg())}

      ${tryIt(`
# inside acme: api reaches db on its own port, no -p needed
docker run --rm --network acme postgres pg_isready -h db -p 5432
# db:5432 - accepting connections
# another network, called shop, can't see acme
docker network create shop
docker run -d --name billing --network shop alpine sleep infinity
docker exec billing ping -c1 db
# publish a port to let the outside in
docker run -d --name web --network acme -p 8080:80 nginx
curl -I localhost:8080
`)}

      <div class="callout">
        <span class="callout-title">Two rules to remember</span>
        Between containers on the same network, use the container's own port: <code>db:5432</code>. You only need
        <code>-p</code> to let in traffic from <em>outside</em> Docker, like your browser. That's the
        <a href="#/ports">Ports</a> lesson.
      </div>

      <p>A container can also join more than one network, with <code>docker network connect</code>. That's how a
      proxy can talk to two networks that otherwise can't see each other.</p>

      <table class="simple">
        <tbody>
          <tr><td><strong>your own network</strong></td><td>Containers find each other by name. Use this one.</td></tr>
          <tr><td><code>bridge</code></td><td>The default. Containers get IPs but no names.</td></tr>
          <tr><td><code>host</code></td><td>No separate network: the container uses your machine's directly.</td></tr>
          <tr><td><code>none</code></td><td>No network at all.</td></tr>
        </tbody>
      </table>

      <p>Next: keeping data when a container is deleted.</p>
    `
    const stopA = playNet($(root, '#lab-net'))
    const stopB = playWalls($(root, '#lab-walls'))
    return () => {
      stopA()
      stopB()
    }
  },
}

function netSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 230" role="img"
      aria-label="Two containers on the default network can't find each other by name. After both join a network called acme, Docker's DNS turns the name db into its IP and the ping arrives.">
    ${GRAD}
    <rect class="zone" x="14" y="10" width="692" height="210" rx="16"/>
    <text class="t-label" x="32" y="34">default bridge network</text>
    <g class="appear" data-k="appnet">
      <rect class="zone lit" x="54" y="48" width="612" height="160" rx="14" style="fill:color-mix(in srgb, var(--harbor-blue) 6%, transparent)"/>
      <text class="t-label t-blue" x="72" y="72">network: acme</text>
      <text class="t-mid t-label" x="165" y="186">172.18.0.2</text>
      <text class="t-mid t-label" x="555" y="186">172.18.0.3</text>
    </g>
    <g class="appear" data-k="dns">${bx('dnsb', 300, 62, 120, '📖 Docker DNS', '', 32)}</g>
    ${bx('api', 90, 120, 150, 'api', 'up', 44)}
    ${bx('db', 480, 120, 150, 'db', 'up', 44)}
    <text class="t-mid t-red appear" data-k="q" x="330" y="128">db = ?</text>
    <text class="t-mid t-green appear" data-k="ok" x="360" y="118">db → 172.18.0.3</text>
    <circle class="packet" data-k="pkt" cx="246" cy="142" r="7" style="opacity:0"/>
  </svg>`
}

function playNet(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const pkt = $<SVGElement>(svg, '[data-k=pkt]')
  return autoplay(lab, async (pause: Pause) => {
    snap(pkt)
    pkt.classList.remove('err', 'ok')
    pkt.style.opacity = '0'
    show(svg, '[data-k=q], [data-k=ok], [data-k=appnet], [data-k=dns]', false)
    setState(svg, '[data-k=dnsb]', '')

    chip(lab, 'step 1 of 4')
    caption(lab, '1. Two containers start: db and api. Both land on Docker’s default network.')
    if (!(await pause(3200))) return

    chip(lab, 'step 2 of 4')
    caption(lab, '2. api tries to reach db by name…')
    pkt.style.opacity = '1'
    move(pkt, 70)
    if (!(await pause(1000))) return
    pkt.classList.add('err')
    show(svg, '[data-k=q]')
    chip(lab, 'bad address', 'red')
    caption(lab, '…but the default network has no names. “db” means nothing to api.')
    if (!(await pause(3200))) return

    snap(pkt)
    pkt.classList.remove('err')
    pkt.style.opacity = '0'
    show(svg, '[data-k=q]', false)
    chip(lab, 'step 3 of 4')
    caption(lab, '3. Create a network called acme, and connect both containers to it.')
    show(svg, '[data-k=appnet]')
    if (!(await pause(2200))) return
    show(svg, '[data-k=dns]')
    caption(lab, 'Your own networks come with Docker’s DNS: it knows every container on the network by name.')
    if (!(await pause(3400))) return

    chip(lab, 'step 4 of 4')
    caption(lab, '4. api asks for db again. This time it asks the DNS first…')
    pkt.style.opacity = '1'
    move(pkt, 114, -62)
    if (!(await pause(1000))) return
    setState(svg, '[data-k=dnsb]', 'lit')
    show(svg, '[data-k=ok]')
    caption(lab, '…which answers: db is 172.18.0.3.')
    if (!(await pause(2200))) return
    move(pkt, 234, 0)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    chip(lab, 'reached', 'green')
    caption(lab, 'The ping arrives. On your own network, containers find each other by name.')
    if (!(await pause(4500))) return
  })
}

/* Second figure: networks as walls ------------------------------------------ */

function wallsSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="On your machine, network acme holds web, api and db, and network shop holds billing. api reaches db inside acme. billing on shop is blocked. Your browser is blocked too, until web publishes port 8080.">
    ${GRAD}
    ${bx('browser', 10, 66, 112, '🌐 browser', '', 40)}
    <rect class="zone" x="150" y="10" width="556" height="282" rx="16"/>
    <text class="t-label" x="166" y="32">your machine · Docker</text>

    <rect class="zone lit" x="186" y="44" width="276" height="236" rx="14" style="fill:color-mix(in srgb, var(--harbor-blue) 6%, transparent)"/>
    <text class="t-label t-blue" x="202" y="66">network: acme</text>
    ${bx('web', 220, 76, 100, 'web', 'up', 40)}
    ${bx('api', 340, 76, 100, 'api', 'up', 40)}
    ${bx('db', 282, 200, 120, 'db :5432', 'up', 40)}

    <rect class="zone" x="490" y="44" width="200" height="236" rx="14"/>
    <text class="t-label" x="506" y="66">network: shop</text>
    ${bx('billing', 530, 200, 120, 'billing', 'up', 40)}

    <g class="appear" data-k="door">${bx('port', 150, 80, 56, ':8080', 'lit', 32)}
      <line x1="206" y1="96" x2="220" y2="96" style="stroke:var(--harbor-blue);stroke-width:3"/></g>
    <text class="t-mid t-green appear" data-k="m1" x="342" y="170">db:5432 ✓</text>
    <text class="t-mid t-red appear" data-k="m2" x="476" y="250">✕</text>
    <text class="t-mid t-red appear" data-k="m3" x="150" y="140">✕ no way in</text>
    <circle class="packet" data-k="pkt" r="7" style="opacity:0"/>
  </svg>`
}

function playWalls(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const pkt = $<SVGElement>(svg, '[data-k=pkt]')
  /** Put the packet at (x, y) instantly, then let it glide from there. */
  const from = (x: number, y: number) => {
    snap(pkt)
    pkt.classList.remove('err', 'ok')
    pkt.setAttribute('cx', String(x))
    pkt.setAttribute('cy', String(y))
    pkt.style.opacity = '1'
  }
  const hide = () => (pkt.style.opacity = '0')
  return autoplay(lab, async (pause: Pause) => {
    hide()
    show(svg, '[data-k=door], [data-k=m1], [data-k=m2], [data-k=m3]', false)
    chip(lab, 'two networks')
    caption(lab, 'Two networks on one machine: acme runs web, api and db. shop runs billing.')
    if (!(await pause(3000))) return

    // 1. Inside a network: everything is reachable, on the container's own port
    chip(lab, 'inside acme')
    caption(lab, 'Inside acme, api reaches db directly, on db’s own port 5432. No -p needed.')
    from(390, 118)
    if (!(await pause(60))) return
    move(pkt, -48, 80)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    show(svg, '[data-k=m1]')
    if (!(await pause(2600))) return
    hide()

    // 2. From another network: blocked
    chip(lab, 'shop → acme', 'red')
    caption(lab, 'billing lives on shop. It can’t see anything on acme, not even the name db.')
    from(528, 220)
    if (!(await pause(60))) return
    move(pkt, -60, 0)
    if (!(await pause(900))) return
    pkt.classList.add('err')
    show(svg, '[data-k=m2]')
    if (!(await pause(2600))) return
    hide()

    // 3. From outside Docker: blocked too
    chip(lab, 'browser → acme', 'red')
    caption(lab, 'Your browser is outside Docker. Without a published port, it can’t get in at all.')
    from(124, 86)
    if (!(await pause(60))) return
    move(pkt, 24, 0)
    if (!(await pause(900))) return
    pkt.classList.add('err')
    show(svg, '[data-k=m3]')
    if (!(await pause(2600))) return
    hide()
    show(svg, '[data-k=m3]', false)

    // 4. Publish a port: a door in the wall
    chip(lab, '-p 8080:80')
    caption(lab, 'Publish a port on web with -p 8080:80, and there’s a door in the wall, just for web.')
    show(svg, '[data-k=door]')
    if (!(await pause(2200))) return
    from(124, 86)
    if (!(await pause(60))) return
    move(pkt, 146, 10)
    if (!(await pause(1000))) return
    pkt.classList.add('ok')
    chip(lab, 'reached web', 'green')
    caption(lab, 'Now the browser reaches web through localhost:8080. api and db stay private.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* 6. Volumes & bind mounts                                                   */
/* ========================================================================== */

export const volumes: Lesson = {
  id: 'volumes',
  title: 'Volumes & bind mounts',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1><span class="grad-text">Volumes</span> &amp; bind mounts</h1>
      <p class="lead">Anything a container writes disappears with it. To keep data, put it in a
      <strong>volume</strong>: storage that lives outside the container.</p>

      ${watch('lab-vol', 'Delete the container, keep the file', volSvg(), true)}

      ${tryIt(`
docker volume create notes-storage
docker run --rm -v notes-storage:/data alpine sh -c 'echo hi > /data/notes.txt'
docker run --rm -v notes-storage:/data alpine cat /data/notes.txt
# clean up
docker volume rm notes-storage
`)}

      <p>Where the data actually lives:</p>
      ${volumeDiagram()}

      <table class="simple">
        <tbody>
          <tr><td><code>-v postgres-db-storage:/var/lib/postgresql/data</code></td><td><strong>Named volume.</strong> Docker manages it. Best for databases. Name it after what it stores.</td></tr>
          <tr><td><code>-v "$(pwd)":/app</code></td><td><strong>Bind mount.</strong> A folder from your machine. Great for live code while you develop.</td></tr>
          <tr><td><code>-v notes-storage:/data:ro</code></td><td>Read-only: the container can read but not write.</td></tr>
        </tbody>
      </table>

      <div class="callout danger">
        <span class="callout-title">No volume, no data</span>
        Running a database without a volume? <code>docker rm</code> deletes every row with it.
      </div>

      <p>Next: making an image of your own.</p>
    `
    return playVol($(root, '#lab-vol'))
  },
}

/** A still picture: what's inside a container, and where each kind of mount really lives. */
function volumeDiagram(): string {
  const ctr = (x: number, title: string, path: string) => `
    <rect class="zone-fill" x="${x}" y="14" width="310" height="134" rx="12"/>
    <text class="t-label" x="${x + 14}" y="36">${title}</text>
    <rect x="${x + 14}" y="46" width="282" height="34" rx="8" style="fill:none;stroke:var(--signal-amber);stroke-dasharray:5 4"/>
    <text class="t-mid t-amber" x="${x + 155}" y="67.5" style="font-size:12px">its own files: deleted with it</text>
    ${bx('', x + 14, 96, 282, path, 'lit', 34)}`
  return `<figure class="diagram">
    <svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="Two containers. Each has its own files, which are deleted with it. A postgres container mounts /var/lib/postgresql/data from a named volume that Docker keeps on your disk. A web container mounts /app from a folder on your machine: a bind mount.">
      ${GRAD}
      ${ctr(20, 'container: db (postgres)', '/var/lib/postgresql/data')}
      ${ctr(390, 'container: web (node)', '/app')}

      <rect class="zone" x="14" y="196" width="692" height="96" rx="14"/>
      <text class="t-label" x="32" y="216">your machine’s disk</text>
      ${bx('', 60, 230, 250, '🗄️ postgres-db-storage', 'up', 40)}
      <text class="t-mid t-label" x="185" y="286">kept by Docker</text>
      ${bx('', 430, 230, 250, '📁 ~/my-app', 'up', 40)}
      <text class="t-mid t-label" x="555" y="286">your own folder</text>

      <path d="M175 130 V226" style="stroke:var(--harbor-blue);stroke-width:3"/>
      <text x="186" y="180" class="t-blue" style="font-size:12.5px">named volume</text>
      <path d="M545 130 V226" style="stroke:var(--lagoon-cyan);stroke-width:3"/>
      <text x="556" y="180" style="font-size:12.5px;fill:var(--lagoon-cyan)">bind mount</text>
    </svg>
    <figcaption>Delete either container and its own files go with it. The data in the volume and in your folder stays.</figcaption>
  </figure>`
}

function volSvg(): string {
  const ctr = (k: string, x: number, label: string) =>
    `<g class="appear" data-k="${k}"><rect class="zone-fill" x="${x}" y="30" width="250" height="92" rx="12"/>
      <text class="t-label" x="${x + 14}" y="52">${label}</text></g>`
  return `<svg class="fig" viewBox="0 0 720 220" role="img"
      aria-label="Without a volume, a file written in a container is gone after rm. With a volume, a new container reads the same file.">
    ${GRAD}
    <text class="t-title" x="20" y="18">without a volume</text>
    <text class="t-title" x="400" y="18">with a volume</text>
    <line class="vsep" x1="360" y1="6" x2="360" y2="214" style="stroke:var(--border);stroke-dasharray:4 5"/>

    ${ctr('c1', 40, 'container a')}
    ${ctr('c2', 40, 'new container')}
    <g class="appear" data-k="f1">${bx('f1b', 100, 66, 130, 'notes.txt', 'up', 32)}</g>
    <text class="t-mid t-red appear" data-k="miss" x="165" y="88">notes.txt? gone</text>

    ${ctr('c3', 420, 'container c')}
    ${ctr('c4', 420, 'container d')}
    <line class="wire appear" data-k="mount" x1="545" y1="122" x2="545" y2="160" style="stroke:var(--harbor-blue);stroke-width:3"/>
    <text class="t-label appear" data-k="mount-l" x="555" y="146">/data</text>
    <g class="appear" data-k="vol">${bx('volb', 455, 160, 180, '🗄️ notes-storage', 'lit', 40)}</g>
    <text class="t-mid t-green appear" data-k="f3" x="545" y="216">notes.txt ✓</text>
    <text class="t-mid t-green appear" data-k="read" x="545" y="92">reads “hi” ✓</text>
  </svg>`
}

function playVol(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const all = '[data-k=c1],[data-k=c2],[data-k=f1],[data-k=miss],[data-k=c3],[data-k=c4],[data-k=mount],[data-k=mount-l],[data-k=vol],[data-k=f3],[data-k=read]'
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, all, false)
    setState(svg, '[data-k=f1b]', 'up')
    chip(lab, 'no volume')
    caption(lab, 'First, without a volume.')
    if (!(await term.type(`docker run --name a alpine sh -c 'echo hi > /notes.txt'`, pause))) return
    show(svg, '[data-k=c1], [data-k=f1]')
    caption(lab, 'Container a writes notes.txt inside itself.')
    if (!(await pause(2000))) return

    if (!(await term.type('docker rm a', pause))) return
    term.print('a')
    setState(svg, '[data-k=f1b]', 'err')
    if (!(await pause(500))) return
    show(svg, '[data-k=c1], [data-k=f1]', false)
    chip(lab, 'deleted', 'red')
    caption(lab, 'Delete the container, and the file goes with it.')
    if (!(await pause(1800))) return

    if (!(await term.type('docker run --rm alpine cat /notes.txt', pause))) return
    show(svg, '[data-k=c2], [data-k=miss]')
    term.print("cat: can't open '/notes.txt': No such file or directory", 'err')
    caption(lab, 'A new container starts fresh from the image. Nothing there.')
    if (!(await pause(2600))) return

    chip(lab, 'volume: notes-storage')
    caption(lab, 'Now with a volume.')
    if (!(await term.type('docker volume create notes-storage', pause))) return
    term.print('notes-storage')
    show(svg, '[data-k=vol]')
    if (!(await term.type(`docker run --rm -v notes-storage:/data alpine sh -c 'echo hi > /data/notes.txt'`, pause))) return
    show(svg, '[data-k=c3], [data-k=mount], [data-k=mount-l]')
    if (!(await pause(700))) return
    show(svg, '[data-k=f3]')
    caption(lab, 'The volume is mounted at /data. The file lands in the volume, not the container.')
    if (!(await pause(2200))) return
    show(svg, '[data-k=c3], [data-k=mount], [data-k=mount-l]', false)
    caption(lab, 'The container exits and is removed (--rm). The volume stays.')
    if (!(await pause(2200))) return

    if (!(await term.type('docker run --rm -v notes-storage:/data alpine cat /data/notes.txt', pause))) return
    show(svg, '[data-k=c4], [data-k=mount], [data-k=mount-l]')
    if (!(await pause(600))) return
    show(svg, '[data-k=read]')
    term.print('hi', 'ok')
    chip(lab, 'kept', 'green')
    caption(lab, 'A brand-new container mounts the same volume, and the file is still there.')
    if (!(await pause(4200))) return
  })
}

/* ========================================================================== */
/* 7. Getting inside                                                          */
/* ========================================================================== */

export const inside: Lesson = {
  id: 'getting-inside',
  title: 'Getting inside',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Troubleshooting</span>
      <h1>Getting <span class="grad-text">inside</span></h1>
      <p class="lead">Open a shell in a running container to look around. Its hostname, its files, its view of the
      world.</p>

      ${watch('lab-inside', 'exec, hostname, and the way back out', insideSvg(), true)}

      ${tryIt(`
docker run -d --name web nginx
docker exec -it web sh
# now inside the container:
ls /usr/share/nginx/html
hostname
getent hosts host.docker.internal
exit
# back outside:
docker rm -f web
`)}

      <table class="simple">
        <tbody>
          <tr><td><code>docker exec -it web sh</code></td><td>A shell inside. Slim images often have <code>sh</code> but not <code>bash</code>.</td></tr>
          <tr><td><code>--hostname box</code></td><td>Set the hostname yourself. Otherwise it's the short container ID.</td></tr>
          <tr><td><code>-e APP_ENV=prod</code></td><td>Pass an environment variable. Many at once: <code>--env-file .env</code>.</td></tr>
        </tbody>
      </table>

      <div class="callout">
        <span class="callout-title">On Linux</span>
        <code>host.docker.internal</code> works out of the box on Docker Desktop. On Linux, add
        <code>--add-host=host.docker.internal:host-gateway</code>.
      </div>

      <p>Next: what to do when a container won't stay up long enough to get in.</p>
    `
    return playInside($(root, '#lab-inside'))
  },
}

function insideSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 200" role="img"
      aria-label="You exec into the web container, its hostname is its short ID, and from inside, host.docker.internal reaches your own machine.">
    ${GRAD}
    <rect class="zone" data-k="laptop" x="14" y="14" width="692" height="172" rx="16"/>
    <text class="t-label" x="32" y="40">your laptop · hostname: laptop</text>
    ${bx('you', 40, 84, 110, '🧑‍💻 you', '', 40)}
    <rect class="zone-fill" data-k="ctr" x="220" y="56" width="280" height="110" rx="12"/>
    <text class="t-label" x="236" y="78">container: web</text>
    <text class="t-mid appear" data-k="prompt" x="360" y="100"># _</text>
    <text class="t-mid t-blue appear" data-k="ls" x="360" y="126">📄 50x.html  📄 index.html</text>
    <text class="t-mid t-blue appear" data-k="hn" x="360" y="152">hostname: 7c2f9a41d3e8</text>
    <path class="arrow appear" data-k="a-exec" d="M154 104 H214"/>
    <text class="t-mid t-label appear" data-k="a-exec-l" x="184" y="96">exec</text>
    ${bx('host', 560, 84, 126, 'the host', '', 40)}
    <path class="arrow appear" data-k="a-host" d="M504 104 H554"/>
    <text class="t-mid t-label appear" data-k="a-host-l" x="606" y="148">host.docker.internal</text>
  </svg>`
}

function playInside(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const parts = '[data-k=prompt],[data-k=ls],[data-k=hn],[data-k=a-exec],[data-k=a-exec-l],[data-k=a-host],[data-k=a-host-l]'
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    show(svg, parts, false)
    setState(svg, '[data-k=you], [data-k=host]', '')
    chip(lab, 'outside')
    caption(lab, 'An nginx container is running. Let’s step inside.')
    if (!(await term.type('docker run -d --name web nginx', pause))) return
    term.print(ID.web)
    if (!(await term.type('docker exec -it web sh', pause))) return
    show(svg, '[data-k=a-exec], [data-k=a-exec-l], [data-k=prompt]')
    setState(svg, '[data-k=you]', 'lit')
    chip(lab, 'inside web', 'green')
    caption(lab, 'exec starts a shell inside the running container. The prompt changes to #.')
    if (!(await pause(1600))) return

    if (!(await term.type('ls /usr/share/nginx/html', pause, '#'))) return
    term.print('50x.html    index.html')
    show(svg, '[data-k=ls]')
    caption(lab, 'ls lists the container’s own files. Here, the web pages nginx serves.')
    if (!(await pause(2800))) return

    if (!(await term.type('hostname', pause, '#'))) return
    term.print('7c2f9a41d3e8')
    show(svg, '[data-k=hn]')
    caption(lab, 'Its hostname isn’t “laptop”. It’s the container’s short ID.')
    if (!(await pause(2600))) return

    if (!(await term.type('getent hosts host.docker.internal', pause, '#'))) return
    show(svg, '[data-k=a-host], [data-k=a-host-l]')
    setState(svg, '[data-k=host]', 'up')
    term.print('192.168.65.254  host.docker.internal', 'ok')
    caption(lab, 'From inside, localhost means the container. To reach your machine, use host.docker.internal.')
    if (!(await pause(3200))) return

    if (!(await term.type('exit', pause, '#'))) return
    show(svg, '[data-k=prompt], [data-k=a-exec], [data-k=a-exec-l]', false)
    setState(svg, '[data-k=you]', '')
    chip(lab, 'outside')
    caption(lab, 'exit leaves the shell. The container keeps running.')
    if (!(await pause(3500))) return
  })
}

/* ========================================================================== */
/* 8. Cleaning up                                                             */
/* ========================================================================== */

export const cleanup: Lesson = {
  id: 'cleaning-up',
  title: 'Cleaning up',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced</span>
      <h1>Cleaning <span class="grad-text">up</span></h1>
      <p class="lead">Old images, stopped containers and build leftovers pile up fast. Docker tells you what's
      safe to remove.</p>

      ${watch('lab-clean', 'Reclaiming disk space', cleanSvg(), true)}

      ${tryIt(`
docker system df
# each of these lists what it will delete and asks first:
docker container prune
docker image prune
docker builder prune
`)}

      <div class="callout danger">
        <span class="callout-title">Careful with --volumes</span>
        <code>docker system prune -a --volumes</code> also deletes volumes no container is using. That can be
        your database.
      </div>

      <p>Next: deploying for real.</p>
    `
    return playClean($(root, '#lab-clean'))
  },
}

const KINDS = [
  { k: 'img', name: 'images', gb: 4.2, after: 1.1, color: '#1E88FF' },
  { k: 'ctr', name: 'containers', gb: 0.12, after: 0.01, color: '#14B8D9' },
  { k: 'vol', name: 'volumes', gb: 1.3, after: 1.3, color: '#22C55E' },
  { k: 'cache', name: 'build cache', gb: 2.6, after: 0, color: '#F5B544' },
]
const TOTAL = KINDS.reduce((s, k) => s + k.gb, 0)
const BAR_W = 680

function cleanSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 130" role="img"
      aria-label="A disk usage bar of images, containers, volumes and build cache shrinks as each is pruned. Volumes are left alone.">
    <text class="t-label" x="20" y="24">disk used by Docker</text>
    <text class="t-end t-blue" data-k="total" x="700" y="24"></text>
    <rect class="vtrack" x="20" y="36" width="${BAR_W}" height="30" rx="8" style="fill:var(--surface-2);stroke:var(--border)"/>
    ${KINDS.map((k) => `<rect class="seg" data-seg="${k.k}" y="36" height="30" fill="${k.color}"/>`).join('')}
    ${KINDS.map(
      (k, i) => `<g transform="translate(${20 + i * 172} 96)">
        <rect width="12" height="12" rx="3" fill="${k.color}"/>
        <text x="20" y="11">${k.name}</text>
        <text class="t-blue" data-size="${k.k}" x="20" y="29"></text></g>`,
    ).join('')}
  </svg>`
}

function fmt(gb: number) {
  return gb >= 1 ? `${gb.toFixed(1)}GB` : `${Math.round(gb * 1000)}MB`
}

function playClean(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const now: Record<string, number> = {}
  const draw = () => {
    let x = 20
    for (const k of KINDS) {
      const w = (now[k.k] / TOTAL) * BAR_W
      const seg = $(svg, `[data-seg=${k.k}]`)
      seg.style.x = `${x}px`
      seg.style.width = `${w}px`
      x += w
      $(svg, `[data-size=${k.k}]`).textContent = fmt(now[k.k])
    }
    $(svg, '[data-k=total]').textContent = fmt(Object.values(now).reduce((s, v) => s + v, 0))
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    KINDS.forEach((k) => (now[k.k] = k.gb))
    draw()
    chip(lab, 'disk filling up', 'amber')
    caption(lab, 'Months of docker pull and docker build later…')
    if (!(await term.type('docker system df', pause))) return
    term.print(
      'TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\n' +
        'Images          14        3         4.2GB     3.1GB (73%)\n' +
        'Containers      9         2         120MB     110MB (91%)\n' +
        'Local Volumes   5         2         1.3GB     800MB (61%)\n' +
        'Build Cache     42        0         2.6GB     2.6GB',
    )
    caption(lab, 'system df shows what’s used, and what’s safe to reclaim.')
    if (!(await pause(3000))) return

    const prune = async (cmd: string, out: string, k: string, cap: string) => {
      if (!(await term.type(cmd, pause))) return false
      term.print(out, 'dim')
      now[k] = KINDS.find((x) => x.k === k)!.after
      draw()
      caption(lab, cap)
      return pause(2600)
    }
    if (!(await prune('docker container prune -f', 'Deleted Containers:\n3f2b9c1d7e8a…\n\nTotal reclaimed space: 110MB', 'ctr', 'Stopped containers: gone.'))) return
    if (!(await prune('docker image prune -a -f', 'Deleted Images:\nuntagged: hello-world:latest\n…\n\nTotal reclaimed space: 3.1GB', 'img', 'Images no container uses: gone. You can pull them again.'))) return
    if (!(await prune('docker builder prune -f', 'Total:\t2.6GB', 'cache', 'Build cache: gone. Your next build is just slower.'))) return
    chip(lab, 'reclaimed 5.8GB', 'green')
    caption(lab, 'Volumes were left alone on purpose. That’s your data.')
    if (!(await pause(4200))) return
  })
}
