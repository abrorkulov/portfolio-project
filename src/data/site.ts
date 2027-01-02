/**
 * Every string on the site lives here so the components stay presentational.
 *
 * Nothing here is invented: every claim about what Jahongir built can be checked
 * against a public repository.
 */

const GH = 'https://github.com/abrorkulov'

export const meta = {
  name: 'Jahongir Abrorkulov',
  role: 'Full-stack engineer',
}

export const nav = [
  { href: '/work', label: 'Work' },
  { href: '#about', label: 'About' },
  { href: '#stack', label: 'Stack' },
  { href: '#lab', label: 'Lab' },
  { href: '#contact', label: 'Contact' },
]

export const hero = {
  above: 'I build desktop programs, apps and websites.',
  below: 'Then I go down to the circuits.',
  who: 'Full-stack engineer, 16. Tashkent, Uzbekistan.',
  now: 'My programs for Windows: a rude goblin, a code editor, a time tracker, a prank box.',
  hint: 'Scroll to fly in.',
  railLabel: 'Projects along the road',
}

export const about = {
  title: 'About',
  // The word joiner keeps “full-stack” on one line.
  lead: 'Most full-\u2060stack stops at the database.',
  dig: ['I', 'kept', 'digging.'],
  body: 'I ship products people can open and use, then I go underneath to see how a machine actually runs them: through memory, into the instructions, one byte at a time.',
  spec: [
    { key: 'Based in', value: 'Tashkent, Uzbekistan' },
    { key: 'Languages', value: 'Uzbek, Russian, English (IELTS 6.0)' },
    { key: 'Studying', value: "AI Engineering, Najot Ta'lim" },
    { key: 'Started', value: 'Frontend, MARS IT School' },
    { key: 'Windows programs', value: 'Desktop Goblin, Rosa, Daily Hours, Spectator' },
  ],
  workTitle: 'How I work',
  work: 'Claude is the one AI I build with. I bring the idea and make the calls, and it helps turn them into working software, fast.',
}

export type Project = {
  title: string
  kind: string
  summary: string
  stack: string
  repo: string
}

export const work = {
  title: 'Work',
  lead: 'Full-stack products and real programs. Every poster opens a page of its own.',
  tryTitle: 'Now touch them',
  tryLead:
    'Six of the eight work right here on the page. The other two would need your consent, or a nurse.',
  all: 'All eight projects',
  moreLabel: 'Open the project',
  sourceLabel: 'Source on GitHub',
}

export type Photo = { src: string; alt: string; caption: string }

export const bandpen = {
  title: 'BandPen',
  kind: 'IELTS school with an AI tutor',
  summary:
    'Write an essay and get it back in red pen: every mistake corrected over the word and explained in Russian, Uzbek or English. All four IELTS skills, lessons, drills, teacher groups and a Telegram bot. The AI marks against the official criteria, and the server computes the band.',
  stack: 'React, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy, PostgreSQL, Gemini API, Playwright',
  repo: `${GH}/PrepareforIelts.uz`,
  sheet: {
    title: 'An example essay, Task 2',
    ask: 'Press a red mark to see why.',
    again: 'Mark it again',
    /** Plain strings are the essay; objects are the words the pen stops at. */
    text: [
      'Nowadays many ',
      {
        was: 'peoples',
        now: 'people',
        why: '“People” is already plural. “Peoples” means several nations.',
      },
      ' prefer to study online because it is ',
      {
        was: 'more cheap',
        now: 'cheaper',
        why: 'A short adjective takes -er: cheap, cheaper.',
      },
      ' and saves ',
      { was: 'the time', now: 'time', why: 'Time in general, so no article.' },
      '. In my opinion, this trend has more advantages than disadvantages. First of all, students can learn at home and they ',
      {
        was: 'depends of',
        now: 'depend on',
        why: 'They depend, without -s. And it is always “depend on”.',
      },
      ' their own schedule.',
    ] as (string | { was: string; now: string; why: string })[],
  },
  gallery: [
    {
      src: '/work/bandpen-review.webp',
      alt: 'An essay marked in red pen beside its band report, labelled as an example',
      caption: 'The essay comes back in red pen',
    },
    {
      src: '/work/bandpen-dashboard.webp',
      alt: 'A demo student dashboard with skills, next step, streak and study calendar',
      caption: 'Dashboard, on a demo account',
    },
    {
      src: '/work/bandpen-path.webp',
      alt: 'A learning route of connected steps from the first test onward',
      caption: 'The route from first test to exam day',
    },
    {
      src: '/work/bandpen-achievements.webp',
      alt: 'Levels and awards earned through study',
      caption: 'Levels and awards, on a demo account',
    },
    {
      src: '/work/bandpen-hero.webp',
      alt: 'The BandPen landing page, with paper sheets on a navy desk',
      caption: 'The landing page',
    },
  ] as Photo[],
}

export const goblin = {
  title: 'Desktop Goblin',
  kind: 'A rude pet for Windows',
  summary:
    'He climbs out of the corner of the screen, reads what you have open, jokes about it, makes memes and plays music. The AI runs on your own computer through Ollama. This is not a video: I ported his drawing code from C# to your browser. Poke him, or grab him and throw him.',
  stack: 'C#, .NET 10, WPF, Ollama, Win32',
  repo: `${GH}/desktop-goblin`,
  hat: 'Change hat',
  skin: 'Change skin',
  out: 'Let him out',
  back: 'Call him back',
  away: 'He is somewhere on the page.',
  /** The first three files are ones his own rules in Wit.cs look for. */
  files: [
    { name: 'New folder (7)', says: 'New folder (7). The other six could not cope, apparently.' },
    { name: 'final_last.docx', says: 'final_last.docx. Bet you it is not the last.' },
    { name: 'TODO.txt', says: '“Later” means never. We both know it.' },
  ],
  idle: [
    'Three errors. That is not bugs any more, that is style.',
    'I am rude for free. The polite ones charge.',
    'You are reading a portfolio. On purpose.',
    'He drew me in C#. With curves. By hand.',
    'Nice pointer. Shame if someone kicked it.',
  ],
  poked: ['Hey!', 'Hands off!', 'I am writing that down.', 'Do that again. I dare you.'],
  thrown: [
    'That is going in the report.',
    'I have landed on better sites.',
    'Again! No. Wait. Again!',
  ],
  held: 'Put me down!',
  /** What he says on each part of the page once he is let out. */
  spots: {
    BandPen: 'Red pen. Finally somebody honest.',
    Shtat: 'They sit there all day and not one of them has a hat.',
    Rosa: 'I can see your .env. Kidding. Or not.',
    'Daily Hours': 'It is counting you. I like it.',
    BirKun: 'One day at an ordinary job? I would last an hour.',
    About: 'Sixteen. I am older than him in goblin years.',
    Stack: 'Going down. It gets cold there.',
    Lab: 'Look at the 75. That is all I am saying.',
    Contact: 'Write to him. Tell him I need a raise.',
  } as Record<string, string>,
}

export const shtat = {
  title: 'Shtat',
  kind: 'An office staffed by AI',
  summary:
    'A company hires AI employees, gives them tasks and approves the steps that matter. Each one sits at a desk in a 3D hall with the plan and the current step on the screen behind it, and the light is on where work is going on. Clients, deals, documents and Telegram live in the same place, and every company is walled off inside the database.',
  stack:
    'Next.js, React Three Fiber, PostgreSQL with row-level security, Drizzle, Claude API, Vitest',
  repo: `${GH}/Ai-office`,
  hall: 'The hall',
  ask: 'Walk up to somebody’s desk.',
  roles: [
    {
      id: 'lead',
      title: 'Manager',
      does: 'Splits a big task between whoever is free, then puts the result together.',
    },
    {
      id: 'sales',
      title: 'Sales manager',
      does: 'Looks at the clients and deals, and names the next step and its date for each one.',
    },
    {
      id: 'research',
      title: 'Market analyst',
      does: 'Reads web pages and company documents, and turns what it finds into tasks.',
    },
    {
      id: 'support',
      title: 'Support specialist',
      does: 'Finds the answer in the documents and drafts the reply. A person presses send.',
    },
  ],
}

export const rosa = {
  title: 'Rosa',
  kind: 'A code editor for Windows',
  summary:
    'Built on VSCodium, with its own layout, its own terminal and an AI chat next to the code. The AI can be a free model running on your own computer, or Claude. Before each request Rosa remembers the project, so you can take all of it back. It also draws a map of the project, sends API requests and opens SQLite files. In English and Russian.',
  stack: 'JavaScript, VSCodium, xterm.js, Ollama, Claude Code, SQLite, PowerShell',
  repo: `${GH}/rosa`,
  shot: '/work/rosa.webp',
  start: '/work/rosa-start.webp',
  startAlt:
    'Rosa’s start page: a relief of working hours above a search box and a project, on sample data',
  shotAlt:
    'Rosa with a JavaScript file open, passing tests in the terminal below and the AI chat on the right',
  env: {
    file: '.env',
    note: 'Rosa hides the values in .env files until your cursor is on the line. Try it.',
    lines: [
      ['DATABASE_URL', 'postgres://nice:try@localhost'],
      ['JWT_SECRET', 'you-really-looked'],
      ['BOT_TOKEN', 'not-a-real-one-either'],
    ],
  },
}

export const hours = {
  title: 'Daily Hours',
  kind: 'A desktop widget for Windows',
  summary:
    'Shows how many hours of the day went to each program, and the weather beside it. The real one watches windows and keeps the numbers on your computer. This one is the same dial, and it is counting your visit to this page. Close the tab and it forgets.',
  stack: 'C#, .NET 10, WPF, Win32 hooks, Open-Meteo',
  repo: `${GH}/daily-hours-widget`,
  centre: 'this visit',
}

export const birkun = {
  title: 'BirKun',
  kind: 'One day, another life',
  summary:
    'A mobile app for a club in Tashkent. Work a real day in an ordinary profession and get paid for it, or write a sealed letter to a master of a rare craft and spend a day beside them. Every profession in the app is one round object. These are its own drawings.',
  stack: 'Expo, React Native, Reanimated, Hono, Drizzle, Neon Postgres, Jest',
  repo: `${GH}/birkun-MobileVersion`,
  next: 'Next day',
  prev: 'Previous day',
  letter: 'Write a letter and wait to be chosen',
  job: 'Work the shift and get paid',
  days: [
    { disc: 'horizon', name: 'Captain', job: false },
    { disc: 'bread', name: 'Baker', job: true },
    { disc: 'wheel', name: 'Potter', job: false },
    { disc: 'cup', name: 'Barista', job: true },
    { disc: 'orchestra', name: 'Conductor', job: false },
    { disc: 'turbine', name: 'Ground crew', job: true },
    { disc: 'notes', name: 'Perfumer', job: false },
  ] as const,
}

export const hamshira = {
  title: 'HamshiraGo',
  kind: 'A nurse, called to your home',
  summary:
    'Call a nurse to your home in Uzbekistan. One codebase runs the website and the mobile app, with panels for patients, nurses and admins, in two Uzbek scripts and in Russian.',
  stack: 'Expo, React Native, Zustand, Express, PostgreSQL, Zod, Docker',
  repo: `${GH}/Hamshira`,
}

export const spectator = {
  title: 'Spectator',
  kind: 'Computer pranks, with consent',
  summary:
    'Pranks for friends who agreed to them. Every effect is only a window: it touches no files, closes with Esc, and ends by saying it was a prank.',
  stack: 'C#, .NET 10, WPF, Inno Setup',
  repo: `${GH}/Troll-program`,
}

export const lab = {
  title: 'You are at the bottom',
  lead: 'This function refuses everyone.',
  intro:
    'It is real x86 machine code, running on a small emulator in your browser. Make it return 1: find the key, or change one byte.',
  file: 'crackme.bin',
  keyLabel: 'Key',
  hints: [
    'Follow the branch at 0x40100D. It decides everything.',
    '75 is JNE: jump if not equal. 74 is JE: jump if equal. Click the 75 in the hex view and type 74.',
  ],
  hintButton: 'Show a hint',
  autoButton: 'Patch it for me',
  granted: 'Access granted',
  byKey: 'You found the key.',
  byPatch: 'You patched the binary.',
  grantedNote: 'That was eight instructions. Real binaries have millions. That is the fun part.',
}

export const stack = {
  title: 'Stack',
  layers: [
    {
      title: 'Interface',
      tools: 'React, TypeScript, Next.js, React Native, Expo, Three.js, Tailwind',
    },
    { title: 'Services', tools: 'Node.js, Express, Hono, FastAPI, Python, Zod, JWT, LLM APIs' },
    { title: 'Data', tools: 'PostgreSQL, Drizzle, Prisma, SQLAlchemy, row-level security' },
    { title: 'Infrastructure', tools: 'Docker, Vercel, Railway, Neon, GitHub Actions' },
    { title: 'Native', tools: 'C++, C, C#, .NET, WPF, Win32, ImGui' },
    { title: 'Memory', tools: 'Process memory, offsets, pointer chains, struct layout' },
    { title: 'Machine', tools: 'x86, opcodes, reverse engineering, patching' },
  ],
}

export type Social = {
  id: 'telegram' | 'github' | 'linkedin'
  label: string
  handle: string
  href: string
}

export const contact = {
  window: 'The one lit window: write to me in Telegram',
  title: 'Write to me',
  note: 'My light is still on. Telegram is the fastest way to reach me.',
  /** Swapped in if the visitor beat the crackme in the lab. */
  crackedTitle: 'You got in.',
  crackedNote: 'You beat the crackme. Message me and tell me how you did it.',
  now: 'Now in Tashkent',
  source: 'https://github.com/abrorkulov/portfolio-project',
  sourceLabel: 'Site source',
}

export const socials: Social[] = [
  { id: 'telegram', label: 'Telegram', handle: '@ejodocome', href: 'https://t.me/ejodocome' },
  { id: 'github', label: 'GitHub', handle: 'abrorkulov', href: 'https://github.com/abrorkulov' },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'jahongir-abrorkulov',
    href: 'https://linkedin.com/in/jahongir-abrorkulov',
  },
]
