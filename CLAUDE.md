# CLAUDE.md — abrorkulov.uz

Personal site for **Jahongir Abrorkulov** (16, Tashkent, Uzbekistan): full-stack engineer who also
goes below the API (C++, process memory, reverse engineering). React + Vite, deployed on Vercel at
`abrorkulov.uz`. It is the link he sends with job applications, so it has to read as a professional's
site in the first thirty seconds.

All copy is in **English**.

---

## The idea

**A city at night that is a circuit board, and the scroll is the camera.** The page opens high over a dark town. The power
comes back block by block and the lights spell JAHONGIR. Scrolling drops the camera over the name and down to a highway of
copper, past one landmark per project, and into the processor at the end of the road. After that the page is a page again:
six projects that work, who he is, the stack as seven strata, the crackme, and a skyline with one lit window.

**A project is shown by doing a small part of its real job**, not by a card with a screenshot.

| id | what is there |
|---|---|
| `#top` | The city (`src/city/`). Reduced motion gets one still frame of it; no WebGL 2 gets the name in type. |
| `/work` | Eight posters, one flat drawing per project. Each opens `/work/<id>`. |
| `#try` | "Now touch them": the six working panels below |
| `#goblin` | Desktop Goblin, alive. Poke, throw, change hat, or let him out onto the whole page |
| `#shtat` | The 3D hall, and four desks to walk up to (the app's own renders) |
| `#rosa` | The editor, and an `.env` whose values hide until the cursor is on the line |
| `#hours` | The Daily Hours dial, counting this visit by section |
| `#birkun` | Professions as discs that roll in and out |
| `#bandpen` | An essay marked in red pen, one mistake at a time |
| `#about` | Who he is, the facts table, how he works with Claude |
| `#stack` | Seven strata, pinned while you scroll through them |
| `#lab` | The x86 crackme, running in an emulator |
| `#contact` | A skyline that lights up under the pointer, Telegram, GitHub, LinkedIn, Tashkent time and weather |

**Project pages** (`/work/bandpen`, `goblin`, `shtat`, `rosa`, `hours`, `birkun`, `hamshira`, `spectator`): a cover that
is a picture of the project, two or three scenes, what it is built with, and the next project. No two covers share
a composition. The order lives in `src/data/projects.ts`.

**BandPen is finished.** He stopped working on it (31 December 2026), so nothing may say it is in progress. His own
programs for Windows come first, in the copy, in the city and in the panels.

**Which projects belong here:** the owner asked for full-stack products and real programs only. AgroVest, Maktab AI,
JobFinder and the other frontend sites were taken off on purpose. Do not bring them back.

History: huge type in black and orange ("just a style", 5/10); a WebGL flight through the Solar System (beautiful,
but childish for job applications); a minimal grey layout with an x-ray lens (too plain); a flat version of
this one ("fine, but I want something grander, with a wow effect"); a dive through a 3D sea past monuments ("banal and very
strange", rejected outright, do not bring back water, waves or bottles). The city was his pick. Standing rules from the owner: **nothing that looks like generic AI
design**, and no gradients on the page itself (light, fog and bloom live inside the city only). The `cs2-cheat` write-up was removed on purpose: it reads badly to a recruiter. Do not
bring it back. The crackme stays.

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

Vite + React 18. **No router library, no CSS framework, no animation library.** The runtime dependencies are
`react`, `react-dom` and `three`, which only `src/city/` imports and which loads after the page is up.
Every other animation is CSS or a few lines of `requestAnimationFrame`.

```
index.html              Meta/SEO/JSON-LD, font preload
api/contact.ts          Vercel edge function forwarding to a Telegram bot. Nothing posts to it.
src/main.tsx            Entry. Registers the service worker (PROD only). The devtools greeting.
src/App.tsx             Sections in order, deep links, `cracked`, and the goblin when he is loose
src/index.css           The entire stylesheet. Hand-written.
src/data/site.ts        Every string on the site.
src/data/projects.ts     The eight projects in order, with the ground of each page
src/data/pages.ts        Every string on the project pages
src/data/glyphs.ts      Words saved as outlines (Anybody), for the name and the strata
src/city/
  City.tsx              The section: scroll, words over the city, the rail, the fallbacks
  plan.ts               How the scroll is spent, and the colour of each stop. No three.js in here.
  layout.ts             The map: road, stops, how tall a building may be at a point, copper routing
  scene.ts              Town, traffic, camera path, reflections, bloom, quality ladder
  landmarks.ts          Eight landmarks and the processor, each with a `move()`
  shade.ts              Every shader
src/components/
  Header.tsx            Wears the ground of whatever is under it ([data-bar])
  Posters.tsx           The wall of posters at /work
  Work.tsx              The six working panels, the Arrow icon
  Edge.tsx              The outline each panel slides in with: torn paper, a goblin, drops, ticks, suns
  Blocks.tsx            The switch between pages, block by block from the click
  Skyline.tsx           The edge of town over the contacts
  Gallery.tsx, Disc.tsx BandPen's screenshots, BirKun's drawings
  Goblin.tsx            One goblin in a box: walking, talking, being thrown
  Dial.tsx              The Daily Hours dial
  Sections.tsx          About, Stack (strata), Contact and footer
  Lab.tsx               The crackme debugger
  BrandIcon.tsx         Inline Telegram, GitHub, LinkedIn marks
src/pages/               One file per project page, `parts.tsx` for what they share, `pages.css`. A separate chunk.
src/lib/
  router.ts             Two kinds of address, scroll positions, and `go()` / `follow()` through the blocks
  goblin.ts             Port of PetView.cs from desktop-goblin. Same numbers; change it there first.
  discs.ts              Copy of art.ts from birkun-MobileVersion
  visit.ts              Seconds spent on each [data-visit], in memory only
  x86.ts, useNow.ts, fill.ts, env.ts
public/fonts/           Anybody (display), Schibsted Grotesk (text), IBM Plex Mono (machine), Caveat (red pen)
public/work/            Screenshots and renders
public/og.png           1200×630 share card: a capture of the hero
public/sw.js            Service worker. Read the fetch-handler comment before touching it.
```

---

## Design rules

- **Colour:** paper `#f1f3f8`, ink `#10121c`, blue `#2236f0`, floor `#070b3a`. Blue means the machine: the instruction
  pointer, a patched byte, focus, "Access granted". Each project panel sets its
  own `--bg` and `--fg`, taken from that project (BandPen navy, Shtat brown, Daily Hours teal, BirKun's grounds).
- **No gradients, shadows, glows, rounded cards or glass.** Flat colour with hard edges. (The ruled lines of BandPen's
  paper use `repeating-linear-gradient` with hard stops. That is a line, not a blend.)
- **Type:** Anybody for names and big statements, Schibsted Grotesk for everything a person would say, IBM Plex Mono
  only for what a machine would print, Caveat only for BandPen's red pen. Sentence case. No labels above headings.
- **Motion answers the visitor** or shows the project working. No fade-up-on-scroll for sections.
- **Panels** are `position: sticky` and slide over each other. `top` is set in JS so a panel taller than the window
  sticks by its bottom edge.
- **Reduced motion:** one frame of the city, everything already marked, strata as a plain list, the goblin stands and talks.
- **Phones:** single column, nav on a second row of the bar, `touch-action: pan-y` wherever a finger can play.

---

## The city (`src/city/`)

- **There are no three.js lights.** The moon, the glow of the streets, and a pool of colour under each landmark are worked
  out in `shade.ts`, so six thousand instanced buildings cost the same as one. `power` above 1 blooms.
- **The scroll is measured in screens** (`u`), see `plan.ts`. Each landmark gets `near`: −1 on arrival, 0 in front, 1 on
  leaving. The camera holds for about a quarter of a step on each side of a stop.
- **Nothing may stand in the way.** `ceiling()` in `layout.ts` keeps buildings off the road, out of the sight lines (wide
  and tall screens), and low under the words. Move a stop and the town rearranges itself.
- **The wet board** is the town drawn upside down under a half-clear floor (`TownPass`).
- **When frames take longer than 26 ms** the pixel ratio drops, then the reflections go, then the ratio drops again.
- The words are HTML over the canvas. The `GRADE` pass dims the picture where they stand. `data-bar="clear"` makes the
  header transparent.
- What a landmark shows has to be true: the essay is the one from `site.ts`, the code in the drop is from
  `extension/veil.js` in the Rosa repo, the screens in Shtat are the app's own, the discs are BirKun's.
- Add `?still` to the address to get `window.city` and no loop: `city.settle(u, time)` draws one exact frame. That is how
  to take screenshots, since headless Chrome renders WebGL slowly. `public/og.png` is `settle(0, 12)` at 1200×630.

---

## Truth rules

**Everything about Jahongir must be checkable against a public repo.** No metrics, client names or tools he
has not used. Before linking a repo, check it is public: a private one is a 404 for everybody else. Check a
`*.vercel.app` URL is his before linking it: several with his project names belong to strangers. BandPen's
screenshots come from a local demo account, never from real students. Shtat, BirKun and HamshiraGo screens were taken
from the apps running locally on their own seed data. The Daily Hours day and week are invented and say so. The goblin's lines on the site are written
for the site in his voice; the three about files are translated from his rules in `Wit.cs`.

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
debugger, turns the floor blue, and changes the contact heading to "You got in."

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

1. **Give HamshiraGo a working panel on the home page.** It has a page but no scene there yet.
2. **Live links** for BandPen, Shtat and BirKun when they have public addresses.
3. **Decide about `api/contact.ts`.** Nothing posts to it. Either bring a form back or delete the file and its
   two Vercel environment variables (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
