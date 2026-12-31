# CLAUDE.md — abrorkulov.uz

Personal site for **Jahongir Abrorkulov** (16, Tashkent, Uzbekistan): full-stack engineer who also
goes below the API (C++, process memory, reverse engineering). React + Vite, deployed on Vercel at
`abrorkulov.uz`. It is the link he sends with job applications, so it has to read as a professional's
site in the first thirty seconds.

All copy is in **English**.

---

## The idea

**The page goes down.** The first screen is cut by a waterline: above it "Websites, apps and desktop programs on
the surface.", below it "C++ and reverse engineering underneath.", and the name is half ink, half its own bytes.
Then the projects, each on its own ground, then the stack as seven strata pressed flat by the weight above, then
the crackme at the bottom, and the water again on the way back up to the contacts.

**A project is shown by doing a small part of its real job**, not by a card with a screenshot.

| id | what is there |
|---|---|
| `#top` | The waterline. A paper boat rides it. Pointer makes ripples, a lens under water decodes the bytes, scrolling drains it. |
| `#work` | Eight posters, one flat drawing per project. Each opens `/work/<id>`. |
| `#bandpen` | An essay marked in red pen, one mistake at a time |
| `#goblin` | Desktop Goblin, alive. Poke, throw, change hat, or let him out onto the whole page |
| `#shtat` | The 3D hall, and four desks to walk up to (the app's own renders) |
| `#rosa` | The editor, and an `.env` whose values hide until the cursor is on the line |
| `#hours` | The Daily Hours dial, counting this visit by section |
| `#birkun` | Professions as discs that roll in and out |
| `#about` | Who he is, the facts table, how he works with Claude |
| `#stack` | Seven strata, pinned while you scroll through them |
| `#lab` | The x86 crackme, running in an emulator |
| `#contact` | A bottle with a letter on the shore, Telegram, GitHub, LinkedIn, Tashkent time and weather |

**Project pages** (`/work/bandpen`, `goblin`, `shtat`, `rosa`, `hours`, `birkun`, `hamshira`, `spectator`): a cover that
is a picture of the project, two or three scenes, what it is built with, and the next project. No two covers share
a composition. The order lives in `src/data/projects.ts`.

**Which projects belong here:** the owner asked for full-stack products and real programs only. AgroVest, Maktab AI,
JobFinder and the other frontend sites were taken off on purpose. Do not bring them back.

History: huge type in black and orange ("just a style", 5/10); a WebGL flight through the Solar System (beautiful,
but childish for job applications); a minimal grey layout with an x-ray lens (too plain). This version keeps the
last one's idea and gives it colour and motion. Standing rules from the owner: **no gradients, and nothing that looks
like generic AI design**. The `cs2-cheat` write-up was removed on purpose: it reads badly to a recruiter. Do not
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

Vite + React 18. **No router library, no CSS framework, no animation library.** The only runtime dependencies are
`react` and `react-dom`. Every animation is CSS or a few lines of `requestAnimationFrame`.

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
src/components/
  Header.tsx            Wears the ground of whatever is under it ([data-bar])
  Hero.tsx              The waterline
  Posters.tsx           The wall of posters at #work
  Work.tsx              The six working panels, the Arrow icon
  Edge.tsx              The outline each panel slides in with: torn paper, a goblin, drops, ticks, suns
  Tide.tsx              The wave between pages
  Gallery.tsx, Disc.tsx BandPen's screenshots, BirKun's drawings
  Goblin.tsx            One goblin in a box: walking, talking, being thrown
  Dial.tsx              The Daily Hours dial
  Sections.tsx          About, Stack (strata), Shore, Contact and footer
  Lab.tsx               The crackme debugger
  BrandIcon.tsx         Inline Telegram, GitHub, LinkedIn marks
src/pages/               One file per project page, `parts.tsx` for what they share, `pages.css`. A separate chunk.
src/lib/
  router.ts             Two kinds of address, scroll positions, and `go()` / `follow()` through the tide
  water.ts              A row of springs, returned as a clip-path polygon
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

- **Colour:** paper `#f1f3f8`, ink `#10121c`, water `#2236f0`, floor `#070b3a`. Water blue means the machine: what is
  under the surface, the instruction pointer, a patched byte, focus, "Access granted". Each project panel sets its
  own `--bg` and `--fg`, taken from that project (BandPen navy, Shtat brown, Daily Hours teal, BirKun's grounds).
- **No gradients, shadows, glows, rounded cards or glass.** Flat colour with hard edges. (The ruled lines of BandPen's
  paper use `repeating-linear-gradient` with hard stops. That is a line, not a blend.)
- **Type:** Anybody for names and big statements, Schibsted Grotesk for everything a person would say, IBM Plex Mono
  only for what a machine would print, Caveat only for BandPen's red pen. Sentence case. No labels above headings.
- **Motion answers the visitor** or shows the project working. No fade-up-on-scroll for sections.
- **Panels** are `position: sticky` and slide over each other. `top` is set in JS so a panel taller than the window
  sticks by its bottom edge.
- **Reduced motion:** still water, everything already marked, strata as a plain list, the goblin stands and talks.
- **Phones:** single column, nav on a second row of the bar, `touch-action: pan-y` wherever a finger can play.

---

## The waterline (`Hero.tsx`, `water.ts`)

- The hero is the same layout twice. The lower copy is clipped every frame by `Water.below()`, written straight to
  `clip-path`. Nothing here renders React.
- Under water the name is a canvas: the outline filled white with the page's own words as hex, drawn in 5px strips
  that sway. A second canvas holds the same words decoded; the lens at the pointer shows that one.
- The level rests at 47% of the name, leans 30% towards the pointer, and drains with the scroll.
- The loop stops when the hero is off screen, and so do the goblin's and the shore's.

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
