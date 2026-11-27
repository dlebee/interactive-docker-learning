import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { GRAD, show, chip, watch, setState, tryIt, type Pause } from '../ui/watch.ts'
import { bx } from './running1.ts'
import { yamlBlock } from './compose.ts'

/* The Go example app for this half: a tiny API ----------------------------- */

const MAIN_GO = `
package main

import (
	"fmt"
	"net/http"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintln(w, "Hello from acme shop!")
	})
	http.ListenAndServe(":8080", nil)
}
`
const GO_MOD = `
module acme/shop-api

go 1.23
`
const MULTI_DOCKERFILE = `
# syntax=docker/dockerfile:1
FROM golang:1.23 AS build
WORKDIR /src
COPY go.mod ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/shop-api .

FROM gcr.io/distroless/static-debian12
COPY --from=build /out/shop-api /shop-api
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/shop-api"]
`

/* ========================================================================== */
/* 4. Multi-stage builds                                                      */
/* ========================================================================== */

export const multiStage: Lesson = {
  id: 'multi-stage',
  title: 'Multi-stage builds',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Creating images</span>
      <h1>Multi-stage <span class="grad-text">builds</span></h1>
      <p class="lead">Building needs a lot: a compiler, tools, caches. Running needs almost nothing. A
      <strong>multi-stage</strong> Dockerfile builds in one image, then copies only the result into a small one.</p>

      ${watch('lab-ms', 'Build big, ship small', msSvg())}

      <p>A tiny Go API, in a folder called <code>shop-api</code>:</p>
      ${yamlBlock(MAIN_GO, 'main.go')}
      ${yamlBlock(GO_MOD, 'go.mod')}
      ${yamlBlock(MULTI_DOCKERFILE, 'Dockerfile')}

      ${tryIt(`
cd shop-api
docker build -t shop-api:1.0 .
docker images shop-api
docker run -d --name shop-api -p 8080:8080 shop-api:1.0
curl localhost:8080
docker rm -f shop-api
# build only the first stage, to debug it
docker build --target build -t shop-api:debug .
`)}

      <div class="list-group">
        <div class="card"><span class="icon">🏷️</span><h4>Name your stages</h4><p><code>FROM … AS build</code>, then <code>COPY --from=build</code>.</p></div>
        <div class="card"><span class="icon">🧹</span><h4>Only the last stage ships</h4><p>Everything else is thrown away: compiler, source code, caches.</p></div>
        <div class="card"><span class="icon">🛡️</span><h4>Smaller is safer</h4><p>Nothing in the image means nothing to exploit: no shell, no package manager.</p></div>
      </div>

      <p>Next: what to do when a build fails.</p>
    `
    return playMs($(root, '#lab-ms'))
  },
}

function msSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 290" role="img"
      aria-label="Stage one, golang, holds the compiler, your source and a module cache, and builds a small binary. Only the binary is copied into stage two, a distroless image. The final image is about 9 MB instead of about 850.">
    ${GRAD}
    <g data-k="stage1" class="move">
      <rect class="zone" x="14" y="14" width="330" height="170" rx="14"/>
      <text class="t-label" x="30" y="36">stage 1 · build · golang:1.23</text>
      ${bx('go', 30, 50, 140, '🧰 Go compiler', '', 34)}
      ${bx('src', 186, 50, 140, '📄 your source', '', 34)}
      ${bx('cache', 30, 96, 140, '📦 module cache', '', 34)}
    </g>
    <g class="appear" data-k="bin1">${bx('bin1b', 186, 96, 140, '⚙️ shop-api', 'up', 34)}</g>

    <rect class="zone lit" x="376" y="14" width="330" height="170" rx="14"/>
    <text class="t-label t-blue" x="392" y="36">stage 2 · final · distroless</text>
    <text class="t-label" x="392" y="160">no shell · no package manager</text>
    <g class="appear" data-k="bin2">${bx('bin2b', 470, 80, 140, '⚙️ shop-api', 'up', 34)}</g>
    <path class="arrow appear" data-k="copy" d="M330 113 Q 400 113 466 97"/>
    <text class="t-mid t-blue appear" data-k="copy-l" x="540" y="136" style="font-size:12px">COPY --from=build</text>
    <text class="t-mid t-red appear" data-k="gone" x="179" y="168" style="font-size:12.5px">thrown away</text>

    <g class="appear" data-k="sizes">
      <text x="14" y="222" style="font-size:13px">one stage</text>
      <rect class="seg" data-k="s1" x="130" y="208" height="20" width="0" rx="5" style="fill:var(--signal-amber)"/>
      <text class="t-label" x="560" y="223">~850 MB</text>
      <text x="14" y="262" style="font-size:13px">multi-stage</text>
      <rect class="seg" data-k="s2" x="130" y="248" height="20" width="0" rx="5" fill="url(#figGrad)"/>
      <text class="t-label t-green" x="148" y="263">~9 MB</text>
    </g>
  </svg>`
}

function playMs(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  const stage1 = $(svg, '[data-k=stage1]')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k=bin1], [data-k=bin2], [data-k=copy], [data-k=copy-l], [data-k=gone], [data-k=sizes]', false)
    stage1.style.opacity = '1'
    $(svg, '[data-k=bin1]').style.opacity = ''
    $(svg, '[data-k=s1]').style.width = '0px'
    $(svg, '[data-k=s2]').style.width = '0px'
    chip(lab, 'stage 1')
    caption(lab, 'Stage 1 starts from golang: the compiler and all its tools. Your source is copied in.')
    if (!(await pause(2800))) return
    show(svg, '[data-k=bin1]')
    caption(lab, 'go build turns it all into one small file: the shop-api program.')
    if (!(await pause(2600))) return

    chip(lab, 'stage 2', 'blue')
    show(svg, '[data-k=copy], [data-k=copy-l]')
    if (!(await pause(800))) return
    show(svg, '[data-k=bin2]')
    caption(lab, 'Stage 2 starts from a tiny distroless image, and copies in just that one file.')
    if (!(await pause(2800))) return

    stage1.style.opacity = '0.3'
    $(svg, '[data-k=bin1]').style.opacity = '0.3'
    show(svg, '[data-k=gone]')
    caption(lab, 'Stage 1 is thrown away. Only the last stage becomes your image.')
    if (!(await pause(2400))) return

    show(svg, '[data-k=sizes]')
    $(svg, '[data-k=s1]').style.width = '420px'
    $(svg, '[data-k=s2]').style.width = '5px'
    chip(lab, '~100× smaller', 'green')
    caption(lab, 'Same program, about a hundred times smaller. Faster to push and pull, and less to attack.')
    if (!(await pause(5000))) return
  })
}

/* ========================================================================== */
/* 5. Multi-architecture images                                               */
/* ========================================================================== */

const CROSS_DOCKERFILE = `
# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM golang:1.23 AS build
ARG TARGETOS TARGETARCH
WORKDIR /src
COPY go.mod ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /out/shop-api .

FROM gcr.io/distroless/static-debian12
COPY --from=build /out/shop-api /shop-api
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/shop-api"]
`

export const multiArch: Lesson = {
  id: 'multi-arch',
  title: 'Multi-architecture images',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Creating images</span>
      <h1>Multi-architecture <span class="grad-text">images</span></h1>
      <p class="lead">One <code>docker buildx build</code> can build your image for several platforms at once,
      and push them under a single name. Each machine then pulls the one built for it.</p>

      ${watch('lab-arch', 'One build, two platforms, one name', archSvg())}

      ${tryIt(`
cd shop-api
# a builder that can build for several platforms, and reach your local registry
docker buildx create --name multi --driver-opt network=host --use
# build for both, push to the registry from the Registries lesson
docker buildx build --platform linux/amd64,linux/arm64 -t localhost:5000/acme/shop-api:1.0 --push .
# one name, two images
docker buildx imagetools inspect localhost:5000/acme/shop-api:1.0
`)}

      <h2 id="faster">Faster: cross-compile instead of emulating</h2>
      <p>By default, building for the other platform runs under emulation, which can be slow. Languages like Go
      can compile for another platform directly. buildx tells your Dockerfile which platform it builds on
      (<code>BUILDPLATFORM</code>) and for (<code>TARGETOS</code>, <code>TARGETARCH</code>):</p>
      ${yamlBlock(CROSS_DOCKERFILE, 'Dockerfile')}

      <div class="callout">
        <span class="callout-title">Where the index lives</span>
        A multi-platform build produces an index plus one image per platform, so it's usually pushed straight to a
        registry with <code>--push</code>.
      </div>

      <p>That's how images are made. To make them safe to ship, continue with Securing images.</p>
    `
    return playArch($(root, '#lab-arch'))
  },
}

function archSvg(): string {
  return `<svg class="fig" viewBox="0 0 720 230" role="img"
      aria-label="One Dockerfile goes into docker buildx build with two platforms. It produces a linux/amd64 image and a linux/arm64 image, pushed together under one name, an index.">
    ${GRAD}
    ${bx('df', 14, 94, 120, '📄 Dockerfile', '', 40)}
    ${bx('bx', 170, 94, 150, '🛠️ buildx', 'lit', 40)}
    <path class="arrow lit" d="M136 114 H164"/>
    <text class="t-mid t-label" x="245" y="160">--platform</text>
    <text class="t-mid t-label" x="245" y="176">linux/amd64,linux/arm64</text>
    <path class="arrow appear" data-k="a1" d="M322 108 L380 66"/>
    <path class="arrow appear" data-k="a2" d="M322 122 L380 164"/>
    <g class="appear" data-k="amd">${bx('amdb', 384, 40, 160, 'linux/amd64', '', 40)}</g>
    <g class="appear" data-k="arm">${bx('armb', 384, 148, 160, 'linux/arm64', '', 40)}</g>
    <path class="arrow appear" data-k="a3" d="M546 60 L590 104"/>
    <path class="arrow appear" data-k="a4" d="M546 168 L590 126"/>
    <g class="appear" data-k="idx">${bx('idxb', 594, 90, 116, 'shop-api:1.0', 'up', 48)}
      <text class="t-mid t-label" x="652" y="156">one name</text></g>
  </svg>`
}

function playArch(lab: HTMLElement) {
  const svg = $(lab, 'svg')
  return autoplay(lab, async (pause: Pause) => {
    show(svg, '[data-k=a1],[data-k=a2],[data-k=amd],[data-k=arm],[data-k=a3],[data-k=a4],[data-k=idx]', false)
    setState(svg, '[data-k=amdb], [data-k=armb]', '')
    chip(lab, 'buildx')
    caption(lab, 'One Dockerfile, and buildx with two platforms.')
    if (!(await pause(2400))) return
    show(svg, '[data-k=a1], [data-k=a2]')
    setState(svg, '[data-k=amdb], [data-k=armb]', 'warn')
    show(svg, '[data-k=amd], [data-k=arm]')
    chip(lab, 'building ×2', 'amber')
    caption(lab, 'It builds the same Dockerfile twice: once for Intel/AMD, once for ARM.')
    if (!(await pause(3000))) return
    setState(svg, '[data-k=amdb], [data-k=armb]', 'up')
    show(svg, '[data-k=a3], [data-k=a4]')
    if (!(await pause(600))) return
    show(svg, '[data-k=idx]')
    chip(lab, 'pushed', 'green')
    caption(lab, 'Both are pushed under one name. A server pulls amd64, a Mac pulls arm64, from the same tag.')
    if (!(await pause(5000))) return
  })
}
