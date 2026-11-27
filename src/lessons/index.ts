import type { Lesson, NavItem, NavSection } from './types.ts'
import { home } from './home.ts'
import { vms } from './vms.ts'
import { beforeDocker, dockerArrives, dockerViral } from './history.ts'
import { firstContainer, lifecycle, images, ports } from './running1.ts'
import { install } from './install.ts'
import { whyCompose, firstCompose, composeFeatures, realisticStack } from './compose.ts'
import { composeEnv, composeFiles, composeSecrets } from './compose2.ts'
import { whatRegistry, publicPrivate, privatePull } from './registries.ts'
import { resourcesContainer, resourcesEngine } from './resources.ts'
import { firstDockerfile, buildCache, gotchas } from './dockerfile1.ts'
import { multiStage, multiArch } from './dockerfile2.ts'
import { secPinning, secLeaks, secScanning, secSbom, secRuntime } from './security.ts'
import { oneHost } from './deploy.ts'
import { logsLesson, keepAlive, inspectLesson, cpLesson, buildYourOwn, buildDebug } from './troubleshoot.ts'
import { networks, volumes, inside, cleanup } from './running2.ts'
import { styleGuide } from './styleguide.ts'

/**
 * The sidebar, and the order of the course. To add a lesson: write it in
 * src/lessons/, then set `lesson` on its entry here. Entries without a
 * `lesson` are planned topics and show up muted in the nav.
 */
export const nav: NavSection[] = [
  {
    title: 'Getting started',
    items: [
      { title: 'Introduction', lesson: home },
      {
        title: 'Containers vs VMs',
        lesson: vms,
        blurb: 'Share one kernel, or give everyone their own? The trade-off behind everything else.',
      },
    ],
  },
  {
    title: 'History',
    items: [
      { title: 'Before Docker', lesson: beforeDocker, blurb: 'chroot, jails, zones, namespaces and cgroups.' },
      { title: 'Docker arrives', lesson: dockerArrives, blurb: 'What Docker actually added in 2013.' },
      { title: 'How Docker went viral', lesson: dockerViral, blurb: 'From a lightning talk to an industry standard.' },
    ],
  },
  {
    title: 'Running containers',
    items: [
      { title: 'Install Docker', lesson: install, blurb: 'Docker Desktop on macOS and Windows, Docker Engine on Linux.' },
      { title: 'Your first container', lesson: firstContainer, blurb: 'docker run, step by step.' },
      { title: 'The container lifecycle', lesson: lifecycle, blurb: 'Created, Up, Exited, and the commands between them.' },
      { title: 'Images', lesson: images, blurb: 'Pulling, tags, digests, and why latest is just a name.' },
      { title: 'Ports', lesson: ports, blurb: 'Publishing a container port on your machine.' },
      { title: 'Networks', lesson: networks, blurb: 'How containers find each other by name.' },
      { title: 'Volumes & bind mounts', lesson: volumes, blurb: 'Keep data when the container is gone.' },
      { title: 'Build your own image', lesson: buildYourOwn, blurb: 'A two-line Dockerfile and docker build.' },
    ],
  },
  {
    title: 'Troubleshooting',
    items: [
      { title: 'Logs & exit codes', lesson: logsLesson, blurb: 'Why a container stopped, in its own words.' },
      { title: 'Inspecting a container', lesson: inspectLesson, blurb: 'State, ports, volumes and settings, straight from Docker.' },
      { title: 'Getting inside', lesson: inside, blurb: 'A shell in a running container, to look around.' },
      { title: 'Keeping a crashed container up', lesson: keepAlive, blurb: 'Swap the entrypoint so you can get in.' },
    ],
  },
  {
    title: 'Docker Compose',
    items: [
      { title: 'Why Compose?', lesson: whyCompose, blurb: 'From Fig to docker compose: long commands become a file.' },
      { title: 'Your first compose.yaml', lesson: firstCompose, blurb: 'Services, ports, up and down.' },
      { title: 'Compose features', lesson: composeFeatures, blurb: 'Builds, env files, healthchecks, profiles, watch and more.' },
      { title: 'A realistic stack', lesson: realisticStack, blurb: 'Web, API, Postgres and Redis together.' },
      { title: 'Secrets', lesson: composeSecrets, blurb: 'Passwords as files, not environment variables.' },
      {
        title: 'Advanced Compose',
        optional: true,
        children: [
          { title: 'Env files & variables', lesson: composeEnv, blurb: '.env fills in the file, env_file fills in the container.' },
          { title: 'Multiple files', lesson: composeFiles, blurb: 'One base, plus overrides for development and production.' },
        ],
      },
    ],
  },
  {
    title: 'Registries',
    items: [
      { title: 'What a registry is', lesson: whatRegistry, blurb: 'What an image name is really made of.' },
      { title: 'Public vs private', lesson: publicPrivate, blurb: 'Docker Hub, GHCR, ECR, ACR, Harbor and friends.' },
      { title: 'Pulling private images', lesson: privatePull, blurb: 'docker login, tokens and credential helpers.' },
    ],
  },
  {
    title: 'Advanced',
    optional: true,
    items: [
      {
        title: 'Creating images · for image maintainers',
        children: [
          { title: 'Your first Dockerfile', lesson: firstDockerfile, blurb: 'FROM, COPY, RUN, CMD and .dockerignore.' },
          { title: 'Layers & the build cache', lesson: buildCache, blurb: 'Order your instructions for fast rebuilds.' },
          { title: 'Instructions that trip people up', lesson: gotchas, blurb: 'CMD vs ENTRYPOINT, ARG vs ENV, USER, HEALTHCHECK.' },
          { title: 'Multi-stage builds', lesson: multiStage, blurb: 'Build in a big image, ship a tiny one.' },
          { title: 'Debugging a build', lesson: buildDebug, blurb: 'Stop before the failing step, open a shell, look around.' },
          { title: 'Multi-architecture images', lesson: multiArch, blurb: 'One name for amd64 and arm64, built with buildx.' },
        ],
      },
      {
        title: 'Securing images',
        children: [
          { title: 'Pinning what you build on', lesson: secPinning, blurb: 'Digests, lock files, and bots that move the pins.' },
          { title: 'Keeping secrets out of images', lesson: secLeaks, blurb: '.dockerignore, layers that never forget, and secret mounts.' },
          { title: 'Scanning: Trivy & Docker Scout', lesson: secScanning, blurb: 'What scanners see, and what each language must keep.' },
          { title: 'SBOMs & provenance', lesson: secSbom, blurb: 'Ship the package list and the build record with the image.' },
          { title: 'Running with least privilege', lesson: secRuntime, blurb: 'Non-root, read-only, and no extra kernel powers.' },
        ],
      },
      {
        title: 'Protecting your resources from Docker',
        children: [
          { title: 'Limiting a container', lesson: resourcesContainer, blurb: 'A memory and CPU ceiling for each container.' },
          { title: 'Limiting the Docker engine', lesson: resourcesEngine, blurb: 'Cap what Docker as a whole can take from your machine.' },
        ],
      },
      { title: 'Copying files in and out', lesson: cpLesson, blurb: 'Pull a config out, push a fix in.' },
      { title: 'Cleaning up', lesson: cleanup, blurb: 'Reclaim disk space without losing what matters.' },
    ],
  },
  {
    title: 'Deploying for real',
    items: [
      { title: 'One host isn’t enough', lesson: oneHost, blurb: 'Why you need an orchestrator, and where to go next.' },
    ],
  },
]

export const styleGuidePage: Lesson = styleGuide
export const homePage: Lesson = home

interface FlatEntry {
  item: NavItem
  depth: number
  section: string
  /** Part of an opt-in deep dive */
  optional: boolean
  /** Which deep dive it belongs to (its group's title), if optional */
  group?: string
}

/** Depth-first list of every nav entry, with its nesting depth. */
export function flatNav(): FlatEntry[] {
  const out: FlatEntry[] = []
  const walk = (items: NavItem[], depth: number, section: string, group?: string) => {
    for (const item of items) {
      const g = group ?? (item.optional ? item.title : undefined)
      out.push({ item, depth, section, optional: !!g, group: g })
      if (item.children) walk(item.children, depth + 1, section, g)
    }
  }
  for (const s of nav) walk(s.items, 0, s.title, s.optional ? s.title : undefined)
  return out
}

const written = flatNav().filter((e) => e.item.lesson)

/** Every written lesson, in course order. Used for routing. */
export const lessons: Lesson[] = written
  .map((e) => e.item.lesson!)
  .filter((l, i, all) => all.indexOf(l) === i) // a lesson listed twice keeps its first place

/**
 * Previous and next for the pager. The main path skips deep dives. Inside a deep dive, the pager walks its
 * own lessons, then rejoins the main path where the dive started and ended.
 */
export function neighbours(lesson: Lesson): { prev?: Lesson; next?: Lesson } {
  const i = written.findIndex((e) => e.item.lesson === lesson)
  if (i < 0) return {}
  const entry = written[i]
  const main = (from: number, step: 1 | -1) => {
    for (let j = from; j >= 0 && j < written.length; j += step) if (!written[j].optional) return written[j].item.lesson
    return undefined
  }
  if (!entry.optional) return { prev: main(i - 1, -1), next: main(i + 1, 1) }
  const sameGroup = (j: number) => written[j]?.group === entry.group
  return {
    prev: sameGroup(i - 1) ? written[i - 1].item.lesson : main(i - 1, -1),
    next: sameGroup(i + 1) ? written[i + 1].item.lesson : main(i + 1, 1),
  }
}
