import type { Lesson } from './types.ts'

const BASE = import.meta.env.BASE_URL

const COLORS = [
  { name: 'Harbor blue', hex: '#1E88FF', v: '--harbor-blue', use: 'Primary: links, active nav, primary buttons' },
  { name: 'Lagoon cyan', hex: '#14B8D9', v: '--lagoon-cyan', use: 'Gradient partner: the icon, one title word' },
  { name: 'Up green', hex: '#22C55E', v: '--up-green', use: '<code>Up</code>, healthy, success' },
  { name: 'Signal amber', hex: '#F5B544', v: '--signal-amber', use: '<code>Created</code>, <code>Restarting</code>, warnings' },
  { name: 'Exit red', hex: '#FF5D6C', v: '--exit-red', use: '<code>Exited (1)</code>, errors, deleted' },
  { name: 'Deep water', hex: '#0B1220', v: '--bg', use: 'Dark background, code blocks, terminal' },
]

export const styleGuide: Lesson = {
  id: 'style-guide',
  title: 'Style guide',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">For contributors</span>
      <h1>Style <span class="grad-text">guide</span></h1>
      <p class="lead">How lessons look and read, so every page feels like part of the same course. The same
      rules are in <code>STYLE_GUIDE.md</code> at the repo root.</p>

      <h2>Site icon</h2>
      <p><strong>Wally</strong>: a friendly whale in the harbor gradient, carrying a stack of containers. On the logo it
      wears a graduation cap with a green tassel. The favicon drops the cap so it still reads at 16px.</p>
      <div class="logo-tiles">
        <div class="logo-tile on-dark"><img src="${BASE}logo.svg" width="96" height="96" alt="" /><span>logo.svg · dark</span></div>
        <div class="logo-tile on-light"><img src="${BASE}logo.svg" width="96" height="96" alt="" /><span>logo.svg · light</span></div>
        <div class="logo-tile on-dark"><img src="${BASE}favicon.svg" width="72" height="72" alt="" /><span>favicon.svg</span></div>
        <div class="logo-tile on-light"><div class="sizes"><img src="${BASE}favicon.svg" width="16" height="16" alt="" /><img src="${BASE}favicon.svg" width="24" height="24" alt="" /><img src="${BASE}favicon.svg" width="32" height="32" alt="" /><img src="${BASE}logo.svg" width="40" height="40" alt="" /></div><span>16 · 24 · 32 · 40px</span></div>
      </div>
      <div class="callout warn"><span class="callout-title">Trademark</span>Don't use Docker's official whale logo or
      wordmark: they belong to Docker, Inc. Wally is an original drawing.</div>

      <h2>Color</h2>
      <div class="cards">
        ${COLORS.map(
          (c) => `<div class="card swatch"><div class="fill-box" style="background:${c.hex}"></div><div class="meta">
            <h4>${c.name}</h4><div class="hex">${c.hex} · var(${c.v})</div><p style="margin-top:.35rem">${c.use}</p></div></div>`,
        ).join('')}
      </div>
      <p>Green, amber and red mirror the <code>STATUS</code> column of <code>docker ps</code>, so they always mean a
      state. Don't use them for decoration. The blue→cyan gradient is for the icon, primary buttons and one highlighted
      word per page title.</p>

      <h2>Typography</h2>
      <div class="cards">
        <div class="card"><div style="font-family:var(--font-display);font-size:2rem;font-weight:700">Aa</div><h4>Space Grotesk</h4><p>Headings and card titles.</p></div>
        <div class="card"><div style="font-family:var(--font-body);font-size:2rem">Aa</div><h4>Inter</h4><p>Body text and UI. 16px base.</p></div>
        <div class="card"><div style="font-family:var(--font-mono);font-size:2rem">Aa</div><h4>JetBrains Mono</h4><p>Commands, Dockerfiles, YAML, labels.</p></div>
      </div>

      <h2>Writing</h2>
      <ul>
        <li><strong>Keep it light:</strong> about five minutes per page. Split anything longer.</li>
        <li>Short sentences, second person ("you"). One new term at a time, in <strong>bold</strong> the first time.</li>
        <li>Show, then tell: a lab first, then a callout explaining what just happened.</li>
        <li><strong>Commands outside the animation too:</strong> follow every animation that runs real commands with a copy-paste block, so readers can try them. For complex steps, keep the commands only in the block and let the animation explain them.</li>
        <li>Simulated <code>docker</code> output matches the real CLI: 12-character IDs, real column names and status strings.</li>
        <li>Dockerfiles and <code>compose.yaml</code> files are always complete. Highlight the lesson's lines instead of cutting the rest.</li>
        <li>Say plainly when something falls outside the scope for now.</li>
        <li>Links to other sites open in a new tab (<code>target="_blank" rel="noopener"</code>); links within the course don't.</li>
      </ul>

      <h2>Components</h2>
      <div class="row" style="margin-bottom:1rem">
        <button class="btn primary">docker run</button><button class="btn">Default</button>
        <button class="btn danger">docker rm -f</button><button class="btn ghost">Ghost</button><button class="btn small">Small</button>
      </div>
      <div class="row" style="margin-bottom:1rem">
        <span class="chip green"><span class="status"></span>Up 3 minutes</span>
        <span class="chip amber"><span class="status amber"></span>Restarting (1)</span>
        <span class="chip red"><span class="status red"></span>Exited (137)</span>
        <span class="chip blue">8080→80/tcp</span>
      </div>
      <h3>List group</h3>
      <p>For concept items. Rows read more easily than a grid of cards.</p>
      <div class="list-group">
        <div class="card"><span class="icon">📦</span><h4>Image</h4><p>A read-only package: the app and everything it needs.</p></div>
        <div class="card"><span class="icon">▶️</span><h4>Container</h4><p>A running (or stopped) copy of an image.</p></div>
      </div>
      <div class="callout"><span class="callout-title">Key idea</span>A container is a process with fences around it, not a tiny computer.</div>
      <div class="callout tip"><span class="callout-title">What just happened</span>Docker didn't find <code>nginx</code> locally, so it pulled it, then created and started a container.</div>
      <div class="callout warn"><span class="callout-title">Heads-up</span><code>latest</code> is just a tag name. It doesn't mean "newest".</div>
      <div class="callout danger"><span class="callout-title">Data loss</span>Without a volume, <code>docker rm</code> deletes everything the container wrote.</div>

      <h3>Code with highlighted lines</h3>
      <div class="code"><span class="file">Dockerfile</span><pre><span class="hl">FROM golang:1.23 AS build</span>
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app .

<span class="hl">FROM gcr.io/distroless/static-debian12</span>
<span class="hl">COPY --from=build /out/app /app</span>
USER nonroot:nonroot
ENTRYPOINT ["/app"]</pre></div>
    `
  },
}
