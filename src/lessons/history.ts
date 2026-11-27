import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, type Pause } from '../ui/watch.ts'


/* ========================================================================== */
/* 1. Before Docker                                                           */
/* ========================================================================== */

export const beforeDocker: Lesson = {
  id: 'before-docker',
  title: 'Before Docker',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">History</span>
      <h1>Before <span class="grad-text">Docker</span></h1>
      <p class="lead">A container isn't a thing the kernel knows about. It's an ordinary process with a few fences
      around it, and those fences took decades to build.</p>

      ${watch('lab-fences', 'Fencing in a process', fencesSvg())}

      <ol class="timeline">
        <li><b>1979</b><code>chroot</code> in Unix V7: a process gets its own root folder.</li>
        <li><b>2000</b>FreeBSD <strong>Jails</strong>: isolated mini-systems on one kernel.</li>
        <li><b>2004</b>Solaris <strong>Zones</strong> bring the idea to Solaris.</li>
        <li><b>2002–13</b>Linux adds <strong>namespaces</strong>, one kind at a time.</li>
        <li><b>2008</b><strong>cgroups</strong> land in Linux, started at Google. <strong>LXC</strong> combines both.</li>
        <li class="docker"><b>2013</b>Docker makes all of it one command.</li>
      </ol>

      <p>The pieces worked, but you had to know a lot of flags, and there was no easy way to package an app and hand
      it to someone else.</p>

      <p>Next: what Docker added on top.</p>
    `
    return playFences($(root, '#lab-fences'))
  },
}

function fencesSvg(): string {
  const cx = 250
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="A process gets three fences one after another: chroot for files, namespaces for its own view of processes, network and hostname, and cgroups for CPU and memory limits. Together they make a container.">
    ${GRAD}
    <!-- Fences, outermost first so labels stay readable -->
    <g class="appear" data-f="3"><rect class="ring r3" x="40" y="14" width="420" height="276" rx="22"/>
      <text class="ring-label r3" x="58" y="38">cgroups: CPU &amp; memory limits</text>
      <text class="ring-label r3 t-mid" x="${cx}" y="278">memory ≤ 256M</text></g>
    <g class="appear" data-f="2"><rect class="ring r2" x="80" y="50" width="340" height="208" rx="18"/>
      <text class="ring-label r2" x="98" y="74">namespaces: own PIDs, net, hostname</text></g>
    <g class="appear" data-f="1"><rect class="ring r1" x="130" y="86" width="240" height="144" rx="14"/>
      <text class="ring-label r1" x="146" y="108">chroot: its own /</text></g>
    <!-- The process -->
    <circle class="proc" cx="${cx}" cy="152" r="30"/>
    <text class="proc-text" x="${cx}" y="157">app</text>
    <text class="t-mid" data-k="pid" x="${cx}" y="202">PID 4821</text>
    <text class="t-mid" data-k="host" x="${cx}" y="220">host: laptop</text>

    <!-- What you'd type -->
    <rect class="term-bg" x="482" y="14" width="228" height="276" rx="12"/>
    <text class="term-title" x="498" y="38">what you'd type</text>
    <text class="term-line" data-l="1" x="498" y="72">$ chroot ./rootfs sh</text>
    <text class="term-line" data-l="2" x="498" y="112">$ unshare --pid --net \\</text>
    <text class="term-line" data-l="2" x="498" y="130">  --uts --mount --fork</text>
    <text class="term-line" data-l="2" x="498" y="148">$ hostname box</text>
    <text class="term-line" data-l="3" x="498" y="188">$ mkdir /sys/fs/cgroup/app</text>
    <text class="term-line" data-l="3" x="498" y="206">$ echo 256M &gt; \\</text>
    <text class="term-line" data-l="3" x="498" y="224">  .../app/memory.max</text>
    <text class="term-line dim" data-l="4" x="498" y="262"># …and that's one app.</text>
  </svg>`
}

function playFences(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const fence = (n: number, on = true) => {
    show(svg, `[data-f="${n}"]`, on)
    show(svg, `[data-l="${n}"]`, on)
  }
  return autoplay(lab, async (pause: Pause) => {
    svg.classList.remove('done')
    ;[1, 2, 3, 4].forEach((n) => fence(n, false))
    $(svg, '[data-k=pid]').textContent = 'PID 4821'
    $(svg, '[data-k=host]').textContent = 'host: laptop'
    chip(lab, 'a process')
    caption(lab, 'An ordinary process. It can see every file, every other process and the whole network.')
    if (!(await pause(3000))) return

    fence(1)
    chip(lab, '1979')
    caption(lab, 'chroot gives it its own root folder. Your files are out of sight.')
    if (!(await pause(3200))) return

    fence(2)
    chip(lab, '2002–2013')
    $(svg, '[data-k=pid]').textContent = 'PID 1'
    $(svg, '[data-k=host]').textContent = 'host: box'
    caption(lab, 'Namespaces give it its own process list, network and hostname. It thinks it’s PID 1 on its own machine.')
    if (!(await pause(3800))) return

    fence(3)
    chip(lab, '2008')
    caption(lab, 'cgroups cap its CPU and memory, so it can’t starve its neighbours.')
    if (!(await pause(3200))) return

    fence(4)
    svg.classList.add('done')
    chip(lab, '= a container')
    caption(lab, 'Process + fences = a container. Powerful, but a lot of typing for just one app.')
    if (!(await pause(4500))) return
  })
}

/* ========================================================================== */
/* 2. Docker arrives                                                          */
/* ========================================================================== */

export const dockerArrives: Lesson = {
  id: 'docker-arrives',
  title: 'Docker arrives',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">History</span>
      <h1>Docker <span class="grad-text">arrives</span></h1>
      <p class="lead">In March 2013, Solomon Hykes gave a five-minute lightning talk at PyCon. The tool he showed
      came out of dotCloud, a hosting company, and it was called Docker.</p>

      ${watch('lab-arrives', 'From a page of commands to one', arrivesSvg())}

      <p>The kernel features were already there. Docker added what was missing:</p>
      <div class="list-group">
        <div class="card"><span class="icon">📦</span><h4>Images</h4><p>The app and everything it needs, in one portable package.</p></div>
        <div class="card"><span class="icon">⌨️</span><h4>One CLI</h4><p><code>docker run</code> sets up every fence for you.</p></div>
        <div class="card"><span class="icon">🌐</span><h4>A registry</h4><p>Docker Hub: push once, pull anywhere.</p></div>
        <div class="card"><span class="icon">📝</span><h4>The Dockerfile</h4><p>A short recipe anyone can read and rebuild.</p></div>
      </div>

      <p>Docker ran on LXC at first, then on its own <code>libcontainer</code> from 2014. Version 1.0 shipped in
      June 2014.</p>

      <p>Next: how a lightning talk turned into an industry standard.</p>
    `
    return playArrives($(root, '#lab-arrives'))
  },
}

const PIPE = ['Dockerfile', 'image', 'Docker Hub', 'any machine']
const PIPE_X = (i: number) => 30 + i * 172 // box left edges
const PIPE_W = 140

function arrivesSvg(): string {
  const before = [
    '$ debootstrap jammy ./rootfs',
    '$ cp -r app/ ./rootfs/app',
    '$ unshare --pid --net --fork …',
    '$ chroot ./rootfs /app/start',
    '$ echo 256M > …/memory.max',
    '$ tar czf app.tgz rootfs',
    '$ scp app.tgz server:  # …again',
  ]
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="Seven manual commands shrink to one docker run command. Then a Dockerfile becomes an image, goes to Docker Hub, and runs on any machine.">
    ${GRAD}
    <rect class="term-bg" x="20" y="10" width="330" height="178" rx="12"/>
    <text class="term-title" x="36" y="32">before: by hand</text>
    ${before.map((l, i) => `<text class="term-line" data-b="${i}" x="36" y="${56 + i * 18}">${l.replace('>', '&gt;')}</text>`).join('')}

    <rect class="term-bg" x="370" y="10" width="330" height="178" rx="12"/>
    <text class="term-title" x="386" y="32">with Docker</text>
    <text class="term-line" data-k="one" x="386" y="104" style="font-size:14px">$ docker run -p 8080:80 nginx</text>
    <text class="term-line dim" data-k="one-note" x="386" y="130">  # pulls, fences, starts. Done.</text>

    <g class="appear" data-k="pipe">
      <path class="wire" d="M${PIPE_X(0) + PIPE_W} 250 H${PIPE_X(3)}"/>
      ${PIPE.map(
        (p, i) => `<g class="bx" data-p="${i}"><rect x="${PIPE_X(i)}" y="230" width="${PIPE_W}" height="40" rx="9"/>
          <text x="${PIPE_X(i) + PIPE_W / 2}" y="255">${p}</text></g>`,
      ).join('')}
      <circle class="dot" data-k="dot" cx="${PIPE_X(0) + PIPE_W / 2}" cy="230" r="7"/>
    </g>
  </svg>`
}

function playArrives(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const before = [...svg.querySelectorAll<SVGTextElement>('[data-b]')]
  const dot = $<SVGCircleElement>(svg, '[data-k=dot]')
  const box = (i: number, cls: '' | 'lit' | 'up') => {
    const g = $(svg, `[data-p="${i}"]`)
    g.classList.remove('lit', 'up')
    if (cls) g.classList.add(cls)
  }
  return autoplay(lab, async (pause: Pause) => {
    before.forEach((t) => t.classList.remove('on', 'struck'))
    show(svg, '[data-k=one], [data-k=one-note], [data-k=pipe]', false)
    PIPE.forEach((_, i) => box(i, ''))
    dot.style.transform = 'translateX(0)'
    dot.style.opacity = '0'
    chip(lab, 'before 2013')
    caption(lab, 'Running one app in a container, by hand.')
    for (const t of before) {
      if (!(await pause(420))) return
      t.classList.add('on')
    }
    if (!(await pause(1400))) return

    chip(lab, '2013')
    caption(lab, 'With Docker, all of that became one command.')
    before.forEach((t) => t.classList.add('struck'))
    show(svg, '[data-k=one]')
    if (!(await pause(900))) return
    show(svg, '[data-k=one-note]')
    if (!(await pause(2600))) return

    caption(lab, 'And sharing became easy: write a Dockerfile…')
    show(svg, '[data-k=pipe]')
    box(0, 'lit')
    dot.style.opacity = '1'
    if (!(await pause(1800))) return
    const steps = ['…build it into an image…', '…push it to a registry…', '…and run it anywhere, exactly the same.']
    for (let i = 1; i < PIPE.length; i++) {
      dot.style.transform = `translateX(${PIPE_X(i) - PIPE_X(0)}px)`
      box(i - 1, 'up')
      box(i, 'lit')
      caption(lab, steps[i - 1])
      if (!(await pause(1800))) return
    }
    box(PIPE.length - 1, 'up')
    if (!(await pause(3000))) return
  })
}

/* ========================================================================== */
/* 3. How Docker went viral                                                   */
/* ========================================================================== */

export const dockerViral: Lesson = {
  id: 'docker-viral',
  title: 'How Docker went viral',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">History</span>
      <h1>How Docker went <span class="grad-text">viral</span></h1>
      <p class="lead">Developers loved it at first try. Within two years, every big cloud and platform company had
      built on it.</p>

      ${watch('lab-viral', 'Docker spreads', viralSvg())}

      <p>dotCloud renamed itself <strong>Docker, Inc.</strong> in October 2013. Today Docker sits near the top of
      <a href="https://survey.stackoverflow.co/" target="_blank" rel="noopener">Stack Overflow's developer survey</a>
      of most-used tools.</p>

      <h2 id="three-dockers">"Docker" means three things</h2>
      <div class="list-group">
        <div class="card"><span class="icon">🏢</span><h4>The company</h4><p>Docker, Inc. Makes Docker Desktop and runs Docker Hub.</p></div>
        <div class="card"><span class="icon">⚙️</span><h4>The tool</h4><p>The <code>docker</code> CLI and the engine that runs containers.</p></div>
        <div class="card"><span class="icon">📦</span><h4>The image format</h4><p>Now an open standard: the <strong>OCI</strong> image.</p></div>
      </div>

      <p>That's the history. Next: install Docker.</p>
    `
    return playViral($(root, '#lab-viral'))
  },
}

// Each partner, and the year it arrived. Placed on a ring around Wally.
const NODES: { name: string; year: number }[] = [
  { name: 'Red Hat', year: 2013 },
  { name: 'Google · Kubernetes', year: 2014 },
  { name: 'Microsoft', year: 2014 },
  { name: 'AWS · ECS', year: 2014 },
  { name: 'OCI standard', year: 2015 },
  { name: 'CNCF', year: 2015 },
  { name: 'Docker Desktop', year: 2016 },
  { name: 'containerd → CNCF', year: 2017 },
]
const CX = 360
const CY = 150

function nodePos(i: number) {
  const a = (i / NODES.length) * Math.PI * 2 - Math.PI / 2
  return { x: CX + Math.cos(a) * 265, y: CY + Math.sin(a) * 112 }
}

function viralSvg(): string {
  const logo = `${import.meta.env.BASE_URL}logo.svg`
  return `<svg class="fig" viewBox="0 0 720 300" role="img"
      aria-label="From 2013 to 2017, Red Hat, Google, Microsoft, AWS, the OCI, the CNCF and others connect to Docker one by one.">
    ${GRAD}
    ${NODES.map((_, i) => {
      const p = nodePos(i)
      return `<line class="spoke appear" data-n="${i}" x1="${CX}" y1="${CY}" x2="${p.x}" y2="${p.y}"/>`
    }).join('')}
    <circle class="ripple" data-k="ripple" cx="${CX}" cy="${CY}" r="150"/>
    <circle cx="${CX}" cy="${CY}" r="44" fill="var(--surface)" stroke="var(--border)"/>
    <image href="${logo}" x="${CX - 32}" y="${CY - 34}" width="64" height="64"/>
    ${NODES.map((n, i) => {
      const p = nodePos(i)
      const w = n.name.length * 7.4 + 24
      return `<g class="node appear" data-n="${i}">
        <rect x="${p.x - w / 2}" y="${p.y - 22}" width="${w}" height="44" rx="10"/>
        <text x="${p.x}" y="${p.y - 3}">${n.name}</text>
        <text class="yr" x="${p.x}" y="${p.y + 14}">${n.year}</text>
      </g>`
    }).join('')}
    <text class="t-big" data-k="year" x="20" y="44"></text>
  </svg>`
}

function playViral(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const ripple = $(svg, '[data-k=ripple]')
  const yearText = $(svg, '[data-k=year]')
  const LINES: Record<number, string> = {
    2013: 'March 2013: open-sourced at PyCon. Red Hat signs on within months.',
    2014: '2014: Docker 1.0. Google launches Kubernetes for containers, and Microsoft and AWS join in.',
    2015: '2015: the industry agrees on an open standard (OCI), and the CNCF is founded.',
    2016: '2016: Docker Desktop brings it to every Mac and Windows laptop.',
    2017: '2017: Docker’s core runtime, containerd, is donated to the CNCF. Containers are everywhere.',
  }
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-n]', false)
    yearText.textContent = ''
    chip(lab, '2013 → 2017')
    caption(lab, 'Watch who builds on Docker, year by year.')
    if (!(await pause(1800))) return

    for (const year of [2013, 2014, 2015, 2016, 2017]) {
      yearText.textContent = String(year)
      ripple.classList.remove('go')
      void ripple.getBoundingClientRect()
      ripple.classList.add('go')
      caption(lab, LINES[year])
      for (const [i, n] of NODES.entries()) {
        if (n.year !== year) continue
        show(svg, `[data-n="${i}"]`)
        if (!(await pause(450))) return
      }
      if (!(await pause(2600))) return
    }
    caption(lab, 'Four years from a lightning talk to an industry standard.')
    if (!(await pause(4000))) return
  })
}
