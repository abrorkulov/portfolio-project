# CLAUDE.md — abrorkulov.uz

Personal site for **Jahongir Abrorkulov** (16, Tashkent, Uzbekistan): full-stack engineer who also
goes below the API (C++, process memory, reverse engineering). React + Vite, deployed on Vercel at
`abrorkulov.uz`. It is the link he sends with job applications, so it has to read as a professional's
site in the first thirty seconds.

All copy is in **English**.

---

## The idea

**Dark, premium, alive.** The first screen is the name, drawn as thousands of particles that scatter
from the pointer and spring back. Below it: a running ticker of the stack, the four products as big
coloured cards that stack on each other as you scroll, an About paragraph that lights up word by word,
the crackme, the stack from Surface to Metal, and big magnetic contact buttons.

| id | what is there |
|---|---|
| `#top` | The particle name. Role, place and Tashkent time; the surface/underneath line; a scroll cue. |
| `#work` | Stacking cards: BandPen (screenshots that play like stories), HamshiraGo (how it works), AgroVest, Maktab AI |
| `#also` | Everything else, JobFinder first |
| `#about` | The paragraph that lights up on scroll, the facts, how he works with Claude |
| `#lab` | The x86 crackme, running in an emulator |
| `#stack` | Seven layers, Surface to Metal, with a line that fills as you scroll |
| `#contact` | Telegram (primary), GitHub, LinkedIn, Tashkent time and weather |

History, so nobody repeats it: v1 was huge type in black and orange ("just a style", 5/10). v2 was a live
WebGL flight through the Solar System, a project per planet: beautiful but childish for job applications.
v3 was a light, quiet Swiss grid with an x-ray lens: the owner called it "like 1998". He wants it
**beautiful, modern and animated, with no gradients and nothing that looks like generic AI design.**
The `cs2-cheat` write-up was removed on purpose: it reads badly to a recruiter. Do not bring it back.
The crackme stays.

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

Vite + React 18. No router, no CSS framework, no animation library. Runtime dependencies: `react`,
`react-dom` and `lenis` (inertial scrolling, about 4 kB; it keeps the native scroll position, so sticky,
anchors and the scrollbar still work). Every animation is CSS or a few lines of `requestAnimationFrame`.

```
index.html              Meta/SEO/JSON-LD, font preload
api/contact.ts          Vercel edge function forwarding to a Telegram bot. Nothing posts to it.
src/main.tsx            Entry. Registers the service worker (PROD only). The devtools greeting.
src/App.tsx             Sections in order, deep links, smooth scroll and reveals, the `cracked` state.
src/index.css           The entire stylesheet. Hand-written.
src/data/site.ts        Every string on the site, and each project's card tone.
src/components/
  Hero.tsx              The particle name (canvas 2D, typed arrays)
  Chrome.tsx            Nav pill, custom cursor, <Rise> (headings whose words rise in)
  Work.tsx              Marquee, stacking project cards, browser frame, story slides, Also built
  Sections.tsx          About (scroll-lit paragraph), Stack, Contact and footer
  Lab.tsx               The crackme debugger
  BrandIcon.tsx         Inline Telegram, GitHub, LinkedIn marks
src/lib/
  motion.ts             Lenis, scrollToId, reveals (data-reveal -> data-in), onScrollFrame
  hooks.ts              useAnchorFlights (in-page links fly), useMagnet
  x86.ts, useNow.ts, env.ts
public/fonts/           Self-hosted woff2: Geist and Geist Mono (variable)
public/work/            Project screenshots
public/og.png           1200x630 share card: a capture of the hero with the particles disturbed
public/sw.js            Service worker. Read the fetch-handler comment before touching it.
```

---

## Design rules

- **Colour:** bg `#09090b`, surface `#121215`, raise `#18181c`, ink `#ecebe6`, dim `#8e8e95`, hairlines
  white at 9% and 16%, one accent periwinkle `#9aa8ff`. Each project card has a solid `tone` taken from its
  own UI (BandPen navy, HamshiraGo teal, AgroVest green, Maktab brown). **No gradients**, anywhere.
- **Type:** Geist for everything, Geist Mono for what a machine prints (debugger, frame address bar, the
  deeper stack layers). Display headings 600 weight with tight negative tracking. Sentence case.
- **Shapes:** pills for buttons, tags and the nav; 32px radius cards, 18-24px panels.
- **Motion:** headings rise word by word (`<Rise>`), other blocks fade up once (`data-reveal`, optional
  `--d` delay). Cards sink and dim as the next one covers them (`--cover`). The cursor ring grows over links
  and shows a word over `data-cursor`. Contact buttons are magnetic. Everything respects reduced motion.
- **Phones:** cards stop being sticky, nav shows only the mark and "Write to me", the particles react to
  touch (`touch-action: pan-y` keeps vertical scrolling).

---

## Particle name (`Hero.tsx`)

- The name is drawn once into an offscreen canvas, fitted so the longer line fills ~86% of the width
  (90% on phones), and sampled on a grid. Each sample is a particle sprung to that point.
- Pointer within `r` pushes particles away; displaced ones draw in the accent colour.
- The loop **stops** once total motion settles and the pointer is away, and pauses off-screen. Do not make
  it run forever.
- Waits for `document.fonts.load('700 100px Geist')` before sampling, or it samples the fallback font.
- Touch: only a width change re-lays it out (the address bar firing resize would rebuild it mid-scroll).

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
- **Rise words take `margin-right`, not `margin-left` on the next word**, or every wrapped line starts
  indented.
- **The reveal observer's bottom margin must be small (-40px).** At -12% the hero's foot, which sits in the
  bottom 12% of the screen, never revealed.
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
