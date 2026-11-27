import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, autoTerm, type Pause } from '../ui/watch.ts'
import { bx } from './running1.ts'

export const install: Lesson = {
  id: 'install',
  title: 'Install Docker',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Running containers</span>
      <h1>Install <span class="grad-text">Docker</span></h1>
      <p class="lead">Time to run things for real. What you install depends on your operating system, because
      containers need a Linux kernel.</p>

      ${watch('lab-install', 'What gets installed where', installSvg(), true)}

      <div class="callout tip">
        <span class="callout-title">Always up to date</span>
        Install steps change over time, so this page may fall behind. Docker's own
        <a href="https://docs.docker.com/get-started/get-docker/" target="_blank" rel="noopener">Get Docker</a>
        page is the source of truth: follow it if anything here doesn't match.
      </div>

      <div class="list-group">
        <div class="card"><span class="icon">🍎</span><h4>macOS</h4><p>Install
          <a href="https://docs.docker.com/desktop/setup/install/mac-install/" target="_blank" rel="noopener">Docker Desktop</a>.
          Pick the Apple silicon or Intel download. With Homebrew: <code>brew install --cask docker</code>.</p></div>
        <div class="card"><span class="icon">🪟</span><h4>Windows</h4><p>Install
          <a href="https://docs.docker.com/desktop/setup/install/windows-install/" target="_blank" rel="noopener">Docker Desktop</a>
          and keep the WSL 2 option on.</p></div>
        <div class="card"><span class="icon">🐧</span><h4>Linux</h4><p>Install
          <a href="https://docs.docker.com/engine/install/" target="_blank" rel="noopener">Docker Engine</a>
          from Docker's packages for your distro. No VM needed.</p></div>
      </div>

      <p>Then check it works. You should see both a <strong>Client</strong> and a <strong>Server</strong>:</p>
      <div class="code"><span class="file">terminal</span><pre>docker version</pre></div>

      <div class="callout warn">
        <span class="callout-title">Linux: sudo every time?</span>
        Add yourself to the docker group with <code>sudo usermod -aG docker $USER</code>, then log out and back in.
        Know that this group is as powerful as root.
      </div>

      <div class="callout">
        <span class="callout-title">Docker Desktop's license</span>
        It's free for personal use, education, open source and small businesses. Larger companies need a paid plan.
        Check the <a href="https://www.docker.com/pricing/" target="_blank" rel="noopener">current terms</a>.
      </div>

      <p>Next: your first container.</p>
    `
    return playInstall($(root, '#lab-install'))
  },
}

const COLS = [
  { k: 'mac', title: '🍎 macOS', layers: ['docker CLI', 'Docker Desktop', 'Linux VM', 'macOS'] },
  { k: 'win', title: '🪟 Windows', layers: ['docker CLI', 'Docker Desktop', 'WSL 2 (Linux)', 'Windows'] },
  { k: 'lin', title: '🐧 Linux', layers: ['docker CLI', 'Docker Engine', 'Linux'] },
]
const COL_X = (i: number) => 20 + i * 236
const COL_W = 208
// Bottom-up: the OS sits at the bottom of each stack
const layerY = (n: number, j: number) => 210 - (n - j) * 42

function installSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 220" role="img"
      aria-label="On macOS and Windows, Docker Desktop runs the engine in a small Linux VM. On Linux, Docker Engine runs directly on your kernel.">
    ${GRAD}
    ${COLS.map((c, i) => {
      const x = COL_X(i)
      return `<text class="t-title" x="${x}" y="22">${c.title}</text>
        <rect class="zone" data-k="z-${c.k}" x="${x - 6}" y="32" width="${COL_W + 12}" height="184" rx="12"/>
        ${c.layers
          .map((l, j) => {
            const os = j === c.layers.length - 1
            return `<g class="appear ${os ? 'on' : ''}" data-l="${c.k}-${j}">${bx(`${c.k}-${j}`, x, layerY(c.layers.length, j), COL_W, l, '', 34)}</g>`
          })
          .join('')}`
    }).join('')}
  </svg>`
}

function playInstall(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const term = autoTerm(lab)
  const build = async (i: number, pause: Pause) => {
    const c = COLS[i]
    $(svg, `[data-k=z-${c.k}]`).classList.add('lit')
    for (let j = c.layers.length - 2; j >= 0; j--) {
      if (!(await pause(500))) return false
      show(svg, `[data-l=${c.k}-${j}]`)
    }
    return true
  }
  return autoplay(lab, async (pause: Pause) => {
    term.clear()
    svg.querySelectorAll('.zone').forEach((z) => z.classList.remove('lit'))
    COLS.forEach((c) => c.layers.forEach((_, j) => j < c.layers.length - 1 && show(svg, `[data-l=${c.k}-${j}]`, false)))
    setState(svg, '.bx', '')
    chip(lab, 'pick your OS')
    caption(lab, 'Containers need a Linux kernel. Here’s how each system gets one.')
    if (!(await pause(2000))) return

    caption(lab, 'macOS: Docker Desktop brings a small Linux VM, and the engine runs inside it.')
    if (!(await build(0, pause))) return
    if (!(await pause(2200))) return
    caption(lab, 'Windows: the same idea, using WSL 2 as the Linux part.')
    if (!(await build(1, pause))) return
    if (!(await pause(2200))) return
    caption(lab, 'Linux: you already have the kernel. Docker Engine runs right on it.')
    if (!(await build(2, pause))) return
    if (!(await pause(2400))) return

    // Check it works, on a Mac
    chip(lab, 'on a Mac')
    caption(lab, 'Check your install. On a Mac, look closely at the two OS/Arch lines.')
    if (!(await term.type('docker version', pause))) return
    term.print('Client:\n Version:           27.3.1\n API version:       1.47\n OS/Arch:           darwin/arm64')
    setState(svg, '[data-k=mac-0]', 'lit')
    if (!(await pause(1400))) return
    term.print('\nServer: Docker Desktop 4.35.1 (173168)\n Engine:\n  Version:          27.3.1\n  OS/Arch:          linux/arm64')
    setState(svg, '[data-k=mac-1], [data-k=mac-2]', 'up')
    chip(lab, 'Client + Server', 'green')
    caption(lab, 'The client runs on macOS (darwin). The server, the engine, runs on Linux: that’s the VM.')
    if (!(await pause(5000))) return
  })
}
