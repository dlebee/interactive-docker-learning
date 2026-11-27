import type { Lesson, NavItem } from './types.ts'
import { SITE_NAME, AUTHOR, AUTHOR_URL, REPO_URL, GITHUB_ICON } from '../config.ts'
import { nav } from './index.ts'
import { bigPicture } from './bigpicture.ts'

export const home: Lesson = {
  id: 'home',
  title: 'Introduction',
  render(root) {
    root.innerHTML = `
      <h1>${SITE_NAME}</h1>
      <p class="lead">Learn containers and Docker through short explanations and hands-on labs, right in your
      browser.</p>

      <p>Containers feel like magic until you see what they really are: ordinary processes with a few fences around
      them. This course starts there, with <em>why</em> containers exist and where they came from. Then it gets
      practical: running containers, wiring them together with Compose, sharing images through registries, and
      writing your own Dockerfiles.</p>

      <h2 id="big-picture">The big picture</h2>
      ${bigPicture()}

      <div class="list-group">
        <div class="card"><span class="icon">⏱️</span><h4>Short pages</h4><p>About five minutes each. One idea at a time.</p></div>
        <div class="card"><span class="icon">🎬</span><h4>Watch it happen</h4><p>Every page has an animation that plays by itself: real commands, real output, and what Docker does with them.</p></div>
        <div class="card"><span class="icon">🧩</span><h4>Nothing to install</h4><p>Everything is simulated in your browser.</p></div>
      </div>

      <p><strong>Who it's for:</strong> developers who are comfortable in a terminal. You don't need to know anything
      about containers yet.</p>

      <p>Start with <a href="#/containers-vs-vms">Containers vs VMs</a>, or jump to any topic below.</p>

      <h2 id="outline">What you'll learn</h2>
      <div class="outline">${nav
        .filter((sec) => sec.title !== 'Getting started')
        .map((sec) => `<section><h3>${sec.title}</h3><ul>${outlineItems(sec.items)}</ul></section>`)
        .join('')}</div>

      <p style="color:var(--text-muted);font-size:.9rem;margin-top:1rem">By <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a> ·
      <a href="${REPO_URL}" target="_blank" rel="noopener">${GITHUB_ICON} open source on GitHub</a>, contributions welcome</p>
    `
  },
}

/** Every lesson as a plain link, so the whole course is visible from the first page. */
function outlineItems(items: NavItem[]): string {
  return items
    .map((i) => {
      const kids = i.children ? `<ul>${outlineItems(i.children)}</ul>` : ''
      const title = i.lesson ? `<a href="#/${i.lesson.id}">${i.title}</a>` : i.title
      return `<li>${title}${i.blurb ? `<span>${i.blurb}</span>` : ''}${kids}</li>`
    })
    .join('')
}
