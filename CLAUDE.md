# CLAUDE.md — abrorkulov.uz

Personal site for **Jahongir Abrorkulov** (16, Tashkent, Uzbekistan): full-stack engineer who also
goes below the API (C++, process memory, reverse engineering). React + Vite, deployed on Vercel at
`abrorkulov.uz`. It is the link he sends with job applications, so it has to read as a professional's
site in the first thirty seconds.

All copy is in **English**.

---

## The idea

**Surface and underneath.** The opening line says it: "Web and mobile products on the surface. C++ and
reverse engineering underneath." An x-ray lens follows the pointer across the first screen, and where it
passes the page gives way to its own bytes: the opening text as UTF-8, in a real hex dump. That lens is
the one memorable thing. Everything around it is quiet.

| id | what is there |
|---|---|
| `#top` | The statement with the x-ray lens. Who he is, what he is building, a one-line hint. |
| `#work` | BandPen (gallery of five screenshots), HamshiraGo (how it works, no public build), AgroVest, Maktab AI |
| `#also` | Everything else, JobFinder first |
| `#about` | The one sentence that says who he is, the facts table, how he works with Claude |
| `#lab` | The x86 crackme, running in an emulator |
| `#stack` | Seven layers, numbered by depth, from Interface down to Machine |
| `#contact` | Telegram, GitHub, LinkedIn, Tashkent time and weather |

History: the first version was huge type in black and orange ("just a style", 5/10). The second was a live
WebGL flight through the Solar System with a project on each planet. The owner found it beautiful but
childish for job applications, and asked for something minimal and animated, with **no gradients and nothing
that looks like generic AI design**. The space engine is in git history (before the `redesign` branch) if a
piece of it is ever wanted again. The `cs2-cheat` write-up was removed on purpose: it reads badly to a
recruiter. Do not bring it back. The crackme stays.

---

## Commands

| Task | Command |
|---|---|
| Dev server (HMR) | `npm run dev` → http://localhost:5173 |
| Production build | `npm run build` (runs `tsc -b` first — build fails on type errors) |
| Preview the build | `npm run preview` → http://localhost:4173 |
| Lint | `npm run lint` |
| Typecheck only | `npx tsc --noEmit -p tsconfig.json` |
| Format a file | `npx prettier --no-semi --single-quote --print-width 100 --write <file>` |

There is **no test suite**. Verification = typecheck + lint + build + looking at the preview.

> **Prettier has no config file.** Always pass those flags, or it rewrites the file to double quotes
> and semicolons, which does not match this codebase.

---

## Architecture

Vite + React 18. **No router, no CSS framework, no animation library.** The only runtime dependencies are
`react` and `react-dom`. Every animation is CSS or a few lines of `requestAnimationFrame`.

```
index.html              Meta/SEO/JSON-LD, font preload
api/contact.ts          Vercel edge function forwarding to a Telegram bot. Nothing posts to it.
src/main.tsx            Entry. Registers the service worker (PROD only). The devtools greeting.
src/App.tsx             Sections in order, deep links, the `cracked` state.
src/index.css           The entire stylesheet. Hand-written.
src/data/site.ts        Every string on the site.
src/components/
  Header.tsx            Name, section links (current one underlined), Tashkent time, scroll hairline
  Hero.tsx              The statement and the x-ray lens
  Work.tsx              Projects, the gallery, Also built, the Arrow icon
  Sections.tsx          About, Stack (depth marker), Contact and footer
  Lab.tsx               The crackme debugger
  BrandIcon.tsx         Inline Telegram, GitHub, LinkedIn marks
src/lib/                x86.ts (the emulator), useNow.ts (Tashkent time and weather), env.ts
public/fonts/           Self-hosted woff2: Schibsted Grotesk (variable) and IBM Plex Mono
public/work/            Project screenshots
public/og.png           1200×630 share card: a capture of the hero with the lens open
public/sw.js            Service worker. Read the fetch-handler comment before touching it.
```

---

## Design rules

- **Colour:** paper `#e8e9e5`, sheet `#f3f3f0` (debugger, image backgrounds), ink `#161616`, graphite
  `#62635e`, rule `#c5c6c0`, and one accent, ultramarine `#2236f0`. **Blue only ever means the machine:**
  the bytes under the lens, the instruction pointer, a patched byte, the reached stack layer, keyboard focus,
  "Access granted". It is never used to decorate a headline.
- **No gradients, shadows, glows, rounded cards or glass.** Structure comes from hairline rules and a
  12-column grid. Full-width ink rules open each section; lighter rules separate rows.
- **Type:** Schibsted Grotesk for everything a person would say. IBM Plex Mono only for what a machine would
  print: the hex dump, the debugger, and the deeper three stack layers (Native, Memory, Machine), whose type
  turns monospace on purpose. Body 17px. Display sizes are the hero statement and "Write to me" only.
  Sentence case everywhere. No all-caps labels, no labels above headings.
- **Numbers only for real sequences.** The stack layers are numbered because they are ordered by depth.
  Projects are not numbered.
- **Motion answers the visitor.** The lens follows the pointer, the gallery wipes in from the side you went,
  the debugger steps through instructions, the stack marker descends with the scroll, "Access granted" opens.
  The only motion nobody asked for is the lens crossing the statement once on arrival, so it can be found.
  No fade-up-on-scroll for sections.
- **Phones:** single column, nav moves to a second row of the bar, the lens works with a sideways drag
  (`touch-action: pan-y` keeps vertical scrolling).

---

## The x-ray lens (`Hero.tsx`)

- The bytes layer is a `<pre>` over the whole hero box with an opaque paper background, clipped by
  `clip-path: circle(var(--r) at var(--x) var(--y))`. The ring is a separate element at the same place.
- Position goes into `--x`/`--y` and the target radius into `--rt`, written straight onto the element:
  moving the pointer never renders React. `data-lens` (`on`, `off`, `sweep`) decides whether `--r` takes
  `--rt` or `0px`. `--r` is registered with `@property` so the radius can transition; JS must never write
  `--r` inline, or CSS can no longer close the lens.
- The dump is sized from the box: bytes per line from its width and Plex Mono's 0.6em advance, lines from
  its height. It cycles through the opening words, with real offsets.
- On touch, lifting the finger keeps the lens open for 1.4 s so the bytes can be read.

---

## Truth rules

**Everything about Jahongir must be checkable against a public repo.** No metrics, client names or tools he
has not used. Check a `*.vercel.app` URL is his before linking it: `hackaton`, `job-finder`, `farm-platform`,
`sotuv-sayt`, `hamshirago-web` and `bozor-marketplace` on vercel.app all belong to strangers. Compare against
the repo's stack and `<title>`. JobFinder links to source only, because its live `/jobs` calls
`localhost:5000`. BandPen is the one exception to "checkable": its repo is private, so it has no source link
and no live link until the owner opens it. Its screenshots come from a local demo account, never from real
students.

Telegram is `@ejodocome` and links to `t.me/ejodocome` (the old site linked a different handle to it).

---

## Bugs worth remembering

- **`scrollIntoView({behavior: 'auto'})` inherits CSS smooth scrolling.** Deep links use `'instant'`, twice,
  since fonts arriving moves everything.
- **Reduced motion is `transition: none`, not `0.01ms`.** A tiny duration still starts a transition on every
  property.
- **The crackme's verdict is reported from one effect watching `cpu`**, never from a state updater: StrictMode
  runs updaters twice.

---

## Crackme (`Lab.tsx`, `x86.ts`)

```
int check(int key) { return (key ^ 0x5A5A) == 0x1337 }   // key is 0x496D
```

Two ways in, both real: the key, or the one-byte patch `75 → 74` (JNE → JE) at `0x40100D`. Unknown bytes fault
as an illegal instruction; a jump outside the image is an access violation; runs stop at 256 steps, and past 24
a run stops animating so a patched loop never holds the visitor. Winning opens "Access granted" under the
debugger and changes the contact heading to "You got in."

---

## Service worker (`public/sw.js`) — read before editing

Navigation requests are **network-first**; only `/assets/*` (content-hashed) is cache-first. It was cache-first
on everything with a fixed cache name, which meant every deploy served returning visitors a stale `index.html`
pointing at asset hashes that no longer existed → **blank white page**. If you change the strategy, bump
`CACHE_NAME`.

---

## Verifying

Screenshots over CDP from a Node script using the built-in `WebSocket` (no puppeteer) against headless Chrome.
Set `document.documentElement.style.scrollBehavior = 'auto'` first, or a smooth scroll is still in flight when
the screenshot fires. Phones: `Emulation.setDeviceMetricsOverride` with `mobile: true`.

---

## Next steps

1. **Real screenshots for HamshiraGo.** Set `image` on the project in `site.ts`.
2. **Connect JobFinder's production API**, then add its `live` URL.
3. **Decide about `api/contact.ts`.** Nothing posts to it. Either bring a form back or delete the file and its
   two Vercel environment variables (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
