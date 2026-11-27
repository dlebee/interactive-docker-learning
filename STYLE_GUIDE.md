# Style guide

How lessons look and read, so pages feel like a sibling of
[Interactive Kubernetes Learning](https://dlebee.github.io/interactive-kubernetes-learning/). A live version is in
[`design/style-guide.html`](design/style-guide.html). Its `:root` block becomes `src/style.css` when the app is
scaffolded. Use the CSS variables, not raw hex values.

## Site icon

**Wally**: a friendly whale in the blue→cyan gradient, carrying a stack of containers.

- `public/logo.svg`, **Wally grad**: wearing a graduation cap with a green tassel. Used next to the site name.
- `public/favicon.svg`, **Wally**: no cap, with a green smile. Readable at 16px. It's the browser tab icon.

Don't use Docker's official whale logo or wordmark: they're trademarks of Docker, Inc.

## Color

| Token | Hex | Use |
|---|---|---|
| `--harbor-blue` | `#1E88FF` | Primary: links, active nav, primary buttons |
| `--lagoon-cyan` | `#14B8D9` | Gradient partner |
| `--up-green` | `#22C55E` | `Up`, healthy, success |
| `--signal-amber` | `#F5B544` | `Created`, `Restarting`, warnings |
| `--exit-red` | `#FF5D6C` | `Exited (1)`, errors, deleted |
| `--bg` | `#0B1220` | Dark background, code blocks, terminal |

- Gradient: `linear-gradient(135deg, #1E88FF, #14B8D9)`. Use it for the icon, primary buttons and one highlighted
  word per page title (`.grad-text`).
- Green, amber and red are **semantic** and mirror the `STATUS` column of `docker ps`. Never use them for decoration.
- Follows `prefers-color-scheme`, with a manual Light/Dark override (`data-theme` on `<html>`).

## Typography

Same as the Kubernetes course: Space Grotesk (headings), Inter (body, 16px / 1.65), JetBrains Mono (code).

## Writing

- **Keep it light:** about 5 minutes per page. Split anything longer.
- Short sentences, second person ("you"). One new term at a time, in **bold**.
- **Show, then tell:** lab first, then a "what just happened" callout.
- **Commands live outside the animation too.** Every animation that runs real commands is followed by a
  copy-paste block (`tryIt()` in `src/ui/watch.ts`) so readers can try them. Every code block gets a Copy button;
  comments and output lines aren't copied. When the steps are complex, keep the commands only in the block and let
  the animation explain them (see Networks).
- Simulated `docker` output matches the real CLI (12-character IDs, real column names and status strings).
- Dockerfiles and `compose.yaml` files are always complete; highlight the lesson's lines with `.hl`.
- **A standalone Docker course.** Mention the Kubernetes course once, as a reference, in the orchestration
  lesson (Deploying for real). Nowhere else.
- External links open in a new tab (`target="_blank" rel="noopener"`); links within the course don't.

## Lesson anatomy

1. Eyebrow, H1 with one `.grad-text` word, lead paragraph.
2. Concept items as a list group (`.list-group > .card`), 3–4 at most.
3. One **WATCH** panel (`.lab`): an animation that plays by itself, often with an auto-typing terminal.
4. A callout explaining what just happened, or what goes wrong.
5. A pager to the next lesson.

## Components

- List group: `.list-group > .card` (icon, title, text in rows)
- Buttons: `.btn`, `.btn.primary`, `.btn.danger`, `.btn.ghost`, `.btn.small`
- Chips: `.chip` + `green | amber | red | blue`, with an optional `.status` dot
- Callouts: `.callout` + `tip | warn | danger`
- Lab: `.lab > .lab-head + .lab-body`, terminal `.term` + `.term-input`
- Code: `.code > .file + pre`, highlighted lines `.hl`
- Patterns: `.versus` (trade-off stacks), `.timeline` (`li.docker` for the highlight), `table`, `.cta`, `.pager`
