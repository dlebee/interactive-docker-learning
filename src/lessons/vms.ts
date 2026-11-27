import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

export const vms: Lesson = {
  id: 'containers-vs-vms',
  title: 'Containers vs VMs',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting started</span>
      <h1>Containers vs <span class="grad-text">virtual machines</span></h1>
      <p class="lead">Two ways to run several apps on one machine. The difference: does each app get its own
      <strong>kernel</strong>, the core of the operating system?</p>

      <ul>
        <li>🖥️ A <strong>virtual machine</strong> boots a whole OS, with its own kernel.</li>
        <li>📦 A <strong>container</strong> is just a process. It borrows the host's kernel.</li>
      </ul>

      <section class="lab" id="lab-vm">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Start them, then break them</strong>
          <span style="margin-left:auto"><span class="chip" data-k="status">Stopped</span></span>
        </div>
        <div class="lab-body">
          ${figure()}
          <div class="viz-caption" data-k="caption"></div>
        </div>
      </section>

      <h2 id="vm-tradeoff">The trade-off</h2>
      <div class="versus">
        <div class="stack">
          <h4>📦 Containers</h4>
          <ul class="proscons">
            <li class="pro">Start in milliseconds</li>
            <li class="pro">Small: megabytes, not gigabytes</li>
            <li class="con">One kernel bug can reach them all</li>
          </ul>
        </div>
        <div class="stack">
          <h4>🖥️ Virtual machines</h4>
          <ul class="proscons">
            <li class="pro">Strong walls between guests</li>
            <li class="pro">Any OS, any kernel</li>
            <li class="con">Slow to boot, heavy to run</li>
          </ul>
        </div>
      </div>

      <div class="callout tip">
        <span class="callout-title">Still the lighter choice</span>
        A shared kernel is a real risk, but you can shrink it: <strong>harden</strong> your images with a minimal base,
        a non-root user, a read-only filesystem and fewer kernel permissions. You'll do that in
        <em>Securing images</em>, in Advanced. For shipping software as immutable images and orchestrating lots of it, containers
        are still far lighter than VMs.
      </div>

      <p>You often get both: clouds run your containers inside VMs.</p>

      <p>Next: Docker didn't invent containers. Let's see where they came from.</p>
    `

    return play($(root, '#lab-vm'))
  },
}

/* -------------------------------------------------------------------------- */
/* The figure: VMs on the left, containers on the right, same hardware below. */

const W = 340 // panel width
const BOX = 100 // app column width
const GAP = 10
const col = (x0: number, i: number) => x0 + 10 + i * (BOX + GAP)

function box(id: string, x: number, y: number, w: number, label: string, extra = '') {
  return `<g class="vb ${extra}" data-id="${id}">
    <rect x="${x}" y="${y}" width="${w}" height="26" rx="6"/>
    <text x="${x + w / 2}" y="${y + 17.5}">${label}</text>
  </g>`
}

function panel(prefix: 'vm' | 'ct', x0: number, title: string): string {
  const full = W - 20
  const apps = [0, 1, 2].map((i) => box(`${prefix}-app-${i}`, col(x0, i), prefix === 'vm' ? 44 : 108, BOX, `app ${i + 1}`, 'app'))
  const middle =
    prefix === 'vm'
      ? [0, 1, 2].map((i) => box(`vm-os-${i}`, col(x0, i), 76, BOX, 'guest OS', 'guest')).join('') +
        [0, 1, 2].map((i) => box(`vm-k-${i}`, col(x0, i), 108, BOX, 'kernel', 'guest')).join('') +
        box('vm-hyp', x0 + 10, 140, full, 'hypervisor')
      : box('ct-rt', x0 + 10, 140, full, 'container runtime')
  const kernel = prefix === 'ct' ? box('ct-k', x0 + 10, 172, full, 'one shared host kernel', 'kern') : box('vm-host', x0 + 10, 172, full, 'host')
  return `
    <text class="vt" x="${x0 + 10}" y="24">${title}</text>
    <text class="vtime" data-id="${prefix}-time" x="${x0 + W - 10}" y="24" text-anchor="end"></text>
    ${apps.join('')}${middle}${kernel}
    ${box(`${prefix}-hw`, x0 + 10, 204, full, 'hardware')}
    <text class="vlabel" x="${x0 + 10}" y="258">memory</text>
    <rect class="vtrack" x="${x0 + 70}" y="249" width="${full - 130}" height="10" rx="5"/>
    <rect class="vbar" data-id="${prefix}-mem" x="${x0 + 70}" y="249" width="${full - 130}" height="10" rx="5"/>
    <text class="vlabel" data-id="${prefix}-memv" x="${x0 + W - 10}" y="258" text-anchor="end"></text>
    <g class="vbug" data-id="${prefix}-bug">
      <circle cx="${col(x0, 0) + BOX - 4}" cy="${prefix === 'vm' ? 44 : 108}" r="10"/>
      <text x="${col(x0, 0) + BOX - 4}" y="${(prefix === 'vm' ? 44 : 108) + 5}">!</text>
    </g>`
}

function figure(): string {
  return `<svg class="vmfig" viewBox="0 0 720 272" role="img"
      aria-label="Three apps in virtual machines on the left, and in containers on the right. Containers start at once; VMs boot an OS each. A kernel bug takes down one VM, but every container.">
    <defs>
      <linearGradient id="vmKern" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#1E88FF"/><stop offset="1" stop-color="#14B8D9"/>
      </linearGradient>
    </defs>
    ${panel('vm', 10, '🖥️ Virtual machines')}
    <line class="vsep" x1="360" y1="12" x2="360" y2="262"/>
    ${panel('ct', 370, '📦 Containers')}
  </svg>`
}

/* -------------------------------------------------------------------------- */
/* The loop: start both, then send a kernel bug into app 1 on each side.      */

const VM_GB = 3.7 // 3 × (1 GB OS + 0.2 GB app), rough
const CT_GB = 0.6 // 3 × 0.2 GB app, rough

function play(lab: HTMLElement): () => void {
  const svg = $(lab, 'svg')
  const el = (id: string) => $<SVGElement>(svg, `[data-id="${id}"]`)
  const state = (ids: string[], s: '' | 'boot' | 'up' | 'hit') =>
    ids.forEach((id) => {
      const g = el(id)
      g.classList.remove('boot', 'up', 'hit')
      if (s) g.classList.add(s)
    })
  const text = (id: string, t: string) => (el(id).textContent = t)
  const bar = (id: string, f: number) => (el(id).style.transform = `scaleX(${f})`)
  const vmCol = (i: number) => [`vm-app-${i}`, `vm-os-${i}`, `vm-k-${i}`]
  const ctApps = [0, 1, 2].map((i) => `ct-app-${i}`)
  const all = [0, 1, 2].flatMap(vmCol).concat(ctApps, ['ct-k'])

  function reset() {
    state(all, '')
    ;['vm-time', 'ct-time', 'vm-memv', 'ct-memv'].forEach((id) => text(id, ''))
    bar('vm-mem', 0)
    bar('ct-mem', 0)
    svg.querySelectorAll('.vbug').forEach((b) => b.classList.remove('drop'))
    const chip = $(lab, '[data-k=status]')
    chip.textContent = 'Stopped'
    chip.className = 'chip'
  }

  return autoplay(lab, async (pause) => {
    reset()
    caption(lab, 'Same three apps, same hardware. Left: a VM each. Right: a container each.')
    if (!(await pause(2600))) return

    // Start: containers are up almost at once, VMs boot an OS each
    caption(lab, 'Start! The containers are just processes, so they’re up almost at once…')
    status(lab, 'Starting', 'amber')
    state([0, 1, 2].flatMap(vmCol), 'boot')
    state(ctApps, 'boot')
    text('vm-time', '0 s')
    for (let i = 0; i < 3; i++) {
      if (!(await pause(120))) return
      state([ctApps[i]], 'up')
    }
    text('ct-time', 'up in < 1 s')
    bar('ct-mem', CT_GB / VM_GB)
    text('ct-memv', `${CT_GB} GB`)
    if (!(await pause(1200))) return

    caption(lab, '…while every VM boots a whole operating system first.')
    for (let t = 2; t <= 40; t += 2) {
      if (!(await pause(140))) return
      text('vm-time', `${t} s`)
      const done = { 14: 0, 28: 1, 40: 2 }[t] // the VMs finish booting one after another
      if (done !== undefined) state(vmCol(done), 'up')
    }
    text('vm-time', 'up in ~40 s')
    bar('vm-mem', 1)
    text('vm-memv', `${VM_GB} GB`)
    status(lab, 'All up', 'green')
    caption(lab, 'All up. Most of the VMs’ memory is three copies of an OS.')
    if (!(await pause(3200))) return

    // Break: a kernel bug lands in app 1 on both sides
    caption(lab, 'Now a kernel bug hits app 1 on both sides.')
    svg.querySelectorAll('.vbug').forEach((b) => b.classList.add('drop'))
    if (!(await pause(1000))) return
    state(vmCol(0), 'hit')
    state([ctApps[0]], 'hit')
    if (!(await pause(500))) return
    state(['ct-k'], 'hit')
    if (!(await pause(450))) return
    state(ctApps, 'hit')
    status(lab, 'Kernel bug', 'red')
    caption(lab, 'VM: only one guest falls, its own kernel keeps the damage in. Containers: the shared kernel falls, and every app with it.')
    if (!(await pause(5000))) return
  })
}
