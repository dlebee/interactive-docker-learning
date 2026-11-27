# Interactive Docker Learning

By David Lebee. An open-source course that teaches containers and Docker, right in your browser. Every page is a
short explanation with an animation that plays by itself, plus commands you can copy and try.

**Live site:** https://dlebee.github.io/interactive-docker-learning/

## What's inside

- **Getting started:** Introduction · Containers vs VMs
- **History:** Before Docker · Docker arrives · How Docker went viral
- **Running containers:** Install Docker · Your first container · The container lifecycle · Images · Ports ·
  Networks · Volumes & bind mounts · Build your own image
- **Troubleshooting:** Logs & exit codes · Inspecting a container · Getting inside · Keeping a crashed container up
- **Docker Compose:** Why Compose? · Your first compose.yaml · Compose features · A realistic stack · Secrets ·
  Advanced Compose (env files & variables, multiple files)
- **Registries:** What a registry is · Public vs private · Pulling private images
- **Advanced:** Creating images (Dockerfiles, the build cache, gotchas, multi-stage, debugging a build,
  multi-architecture) · Securing images (pinning, keeping secrets out, scanning, SBOMs & provenance, least
  privilege) · Protecting your resources · Copying files in and out · Cleaning up
- **Deploying for real:** One host isn't enough

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Build & deploy

```bash
npm run build     # outputs static files to dist/
npm run preview   # serve the production build locally
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`. In the repo, set
**Settings → Pages → Source** to **GitHub Actions**. The app uses hash routing and a relative `base`, so it works
under `/<repo>/` without extra config.

## Project structure

```
src/
  main.ts            app shell: sidebar, hamburger nav, hash router (#/page and #/page#section)
  style.css          design tokens + components
  config.ts          site name, author, repo link, analytics ID
  analytics.ts       Google Analytics with consent: a banner outside the US, nothing stored until accepted
  lessons/           one file per topic; the sidebar tree and course order live in lessons/index.ts
  ui/watch.ts        the watch-only panels: auto-typing terminal, copy buttons, figure helpers
  ui/anim.ts         auto-playing animation loop (pauses when off screen)
design/              style guide page, logo sources, link-preview image source
```

How lessons look and read: [`STYLE_GUIDE.md`](STYLE_GUIDE.md).

## License

MIT
