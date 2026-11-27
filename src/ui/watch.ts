import { $, esc } from './dom.ts'

/** Resolves false once the animation was stopped (page left). See autoplay() in anim.ts. */
export type Pause = (ms: number) => Promise<boolean>

/** The blue→cyan gradient, for SVG fills. Put it once in each figure. */
export const GRAD = `<defs><linearGradient id="figGrad" x1="0" y1="0" x2="1" y2="1">
  <stop stop-color="#1E88FF"/><stop offset="1" stop-color="#14B8D9"/></linearGradient>
  <marker id="figArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0 0 10 5 0 10Z" fill="var(--text-muted)"/></marker>
  <marker id="figArrowLit" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0 0 10 5 0 10Z" fill="var(--harbor-blue)"/></marker></defs>`

/** A watch-only panel: optional terminal on top, a figure below, then a caption. */
export function watch(id: string, title: string, figure: string, withTerm = false): string {
  return `<section class="lab" id="${id}">
    <div class="lab-head"><span class="badge">WATCH</span><strong>${title}</strong>
      <span style="margin-left:auto"><span class="chip" data-k="status"></span></span></div>
    <div class="lab-body">
      ${withTerm ? '<div class="term autoterm" data-k="term" aria-live="off"></div>' : ''}
      ${figure}
      <div class="viz-caption" data-k="caption"></div>
    </div>
  </section>`
}

/** Toggle `.on` on everything matching `sel`. */
export function show(root: ParentNode, sel: string, on = true) {
  root.querySelectorAll(sel).forEach((e) => e.classList.toggle('on', on))
}

/** Set the chip in the panel header. */
export function chip(lab: HTMLElement, text: string, tone: '' | 'blue' | 'green' | 'amber' | 'red' = 'blue') {
  const c = $(lab, '[data-k=status]')
  c.textContent = text
  c.className = `chip ${tone}`
}

/** Set a figure box's state class. */
export function setState(root: ParentNode, sel: string, state: '' | 'lit' | 'up' | 'warn' | 'err' | 'gone') {
  root.querySelectorAll(sel).forEach((g) => {
    g.classList.remove('lit', 'up', 'warn', 'err', 'gone')
    if (state) g.classList.add(state)
  })
}

/** A terminal that types commands by itself and prints their output. */
export function autoTerm(lab: HTMLElement) {
  const el = $(lab, '[data-k=term]')
  const scroll = () => (el.scrollTop = el.scrollHeight)
  return {
    clear() {
      el.innerHTML = ''
    },
    /** Type a command at the prompt, one character at a time. */
    async type(cmd: string, pause: Pause, prompt = '$'): Promise<boolean> {
      const line = document.createElement('div')
      line.className = 'cmdline'
      line.innerHTML = `<span class="ps">${esc(prompt)}</span> <span class="cmd"></span><span class="cursor"></span>`
      el.append(line)
      scroll()
      const out = line.querySelector('.cmd')!
      for (const ch of cmd) {
        out.textContent += ch
        if (!(await pause(ch === ' ' ? 45 : 28))) return false
      }
      line.querySelector('.cursor')!.remove()
      return pause(350)
    },
    /** Print output lines. `kind` colors them: ok (green), err (red), dim (grey). */
    print(text: string, kind: '' | 'ok' | 'err' | 'dim' = '') {
      for (const l of text.split('\n')) {
        const line = document.createElement('div')
        if (kind) line.className = kind
        line.textContent = l || ' '
        el.append(line)
      }
      scroll()
    },
  }
}

/**
 * A copy-paste block of commands to run yourself, shown under an animation.
 * Lines starting with # are comments; they're shown but not copied.
 */
export function tryIt(commands: string, label = 'try it yourself'): string {
  const body = commands
    .trim()
    .split('\n')
    .map((l) => (l.trimStart().startsWith('#') ? `<span class="cm">${esc(l)}</span>` : esc(l)))
    .join('\n')
  return `<div class="code try"><span class="file">${esc(label)}</span><pre>${body}</pre></div>`
}

/** Give every code block a Copy button. Comments (.cm) and output (.out) are left out of the copy. */
export function addCopyButtons(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('.code').forEach((block) => {
    if (block.querySelector('.copy-btn') || block.classList.contains('template')) return
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'copy-btn'
    btn.textContent = 'Copy'
    btn.addEventListener('click', async () => {
      const pre = block.querySelector('pre')!.cloneNode(true) as HTMLElement
      pre.querySelectorAll('.cm, .out').forEach((e) => e.remove())
      const text = pre.textContent!
        .split('\n')
        .map((l) => l.trimEnd())
        .filter((l) => l)
        .join('\n')
      try {
        await navigator.clipboard.writeText(text)
        btn.textContent = 'Copied'
      } catch {
        btn.textContent = 'Select & copy'
      }
      setTimeout(() => (btn.textContent = 'Copy'), 1500)
    })
    block.append(btn)
  })
}
