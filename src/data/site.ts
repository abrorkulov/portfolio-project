/**
 * Every string on the site lives here so the components stay presentational.
 *
 * Nothing here is invented: every claim about what Jahongir built can be checked
 * against a public repository (BandPen is the one exception: its repo is private).
 */

const GH = 'https://github.com/abrorkulov'

export const meta = {
  name: 'Jahongir Abrorkulov',
  role: 'Full-stack engineer',
}

export const nav = [
  { href: '#work', label: 'Work' },
  { href: '#about', label: 'About' },
  { href: '#lab', label: 'Lab' },
  { href: '#stack', label: 'Stack' },
  { href: '#contact', label: 'Contact' },
]

export const hero = {
  first: 'Jahongir',
  last: 'Abrorkulov',
  role: 'Full-stack engineer, 16',
  place: 'Tashkent, Uzbekistan',
  line: 'Web and mobile products on the surface. C++ and reverse engineering underneath.',
  scroll: 'Scroll',
}

export const about = {
  title: 'About',
  lead: 'Most full-stack stops at the database. I kept digging.',
  body: 'I ship products people can open and use, then I go underneath to see how a machine actually runs them: through memory, into the instructions, one byte at a time.',
  spec: [
    { key: 'Based in', value: 'Tashkent, Uzbekistan' },
    { key: 'Languages', value: 'Uzbek, Russian, English (IELTS 6.0)' },
    { key: 'Studying', value: "AI Engineering, Najot Ta'lim" },
    { key: 'Started', value: 'Frontend, MARS IT School' },
    { key: 'Building now', value: 'BandPen' },
  ],
  workTitle: 'How I work',
  work: 'Claude is the one AI I build with. I bring the idea and make the calls, and it helps turn them into working software, fast.',
}

export type Photo = { src: string; alt: string; caption: string }

export type Project = {
  id: string
  /** The card's own colour, taken from the product. Solid, never a gradient. */
  tone: string
  /** What the browser frame's address bar shows. */
  address: string
  title: string
  kind: string
  status: string
  summary: string
  stack: string[]
  /** Left out when the source is private. */
  repo?: string
  live?: string
  image?: string
  imageAlt?: string
  gallery?: Photo[]
  /** A project with no public build gets how it works instead of a screenshot. */
  roles?: { name: string; does: string }[]
}

export const work = {
  title: 'Selected work',
  lead: 'Products I have built and shipped. BandPen is where my time goes now.',
  sourceLabel: 'Source',
  liveLabel: 'Open live',
  rolesTitle: 'How it works',
  projects: [
    {
      id: 'bandpen',
      tone: '#121733',
      address: 'bandpen, demo account',
      title: 'BandPen',
      kind: 'IELTS school with an AI tutor',
      status: 'My full focus, in active development',
      summary:
        'Write an essay and get it back in red pen: every mistake corrected over the word and explained in Russian, Uzbek or English. All four IELTS skills, lessons, drills, teacher groups and a Telegram bot. The AI marks against the official descriptors, and the server computes the band.',
      stack: [
        'React',
        'TypeScript',
        'Tailwind CSS',
        'FastAPI',
        'SQLAlchemy',
        'PostgreSQL',
        'Gemini API',
        'Playwright',
      ],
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
      ],
    },
    {
      id: 'hamshira',
      tone: '#0d2422',
      address: 'hamshirago',
      title: 'HamshiraGo',
      kind: 'Home nursing service',
      status: 'In active development',
      summary:
        'Call a nurse to your home in Uzbekistan. One codebase runs the website and the mobile app, with panels for patients, nurses and admins, in Uzbek (Latin and Cyrillic) and Russian.',
      stack: ['Expo', 'React Native', 'Express', 'PostgreSQL', 'Docker', 'Zod', 'JWT'],
      repo: `${GH}/Hamshira`,
      roles: [
        { name: 'Patient', does: 'Picks a service, books a slot, follows the order' },
        { name: 'Nurse', does: 'Applies, gets verified, claims orders from the queue' },
        { name: 'Admin', does: 'Checks documents, approves nurses, runs the catalog' },
      ],
    },
    {
      id: 'agrovest',
      tone: '#13241a',
      address: 'farm-platform-plc6.vercel.app',
      title: 'AgroVest',
      kind: 'B2B contract farming',
      status: 'Live, frontend',
      summary:
        'Buy the harvest before it is grown. A marketplace connecting Uzbek farms with restaurants, retail and wholesale buyers: ready batches today, fixed-price contracts for tomorrow.',
      stack: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
      repo: `${GH}/FarmPlatform`,
      live: 'https://farm-platform-plc6.vercel.app',
      image: '/work/agrovest.webp',
      imageAlt: 'The AgroVest marketplace, listing tomato, potato and watermelon batches',
    },
    {
      id: 'maktab',
      tone: '#2a170c',
      address: 'hackaton23082027.vercel.app',
      title: 'Maktab AI',
      kind: 'Learning network, built at a hackathon',
      status: 'Live',
      summary:
        'Classmates learning together: a homework scanner, one-minute cheat sheets, exam cards and class-versus-class battles. Built for a school hackathon, in three languages.',
      stack: ['React', 'TypeScript', 'Ant Design', 'GSAP', 'Express', 'Prisma'],
      repo: `${GH}/hackaton-Platform-For-School`,
      live: 'https://hackaton23082027.vercel.app',
      image: '/work/maktab.webp',
      imageAlt: 'The Maktab AI homework scanner screen',
    },
  ] as Project[],
  also: {
    title: 'Also built',
    items: [
      {
        title: 'JobFinder',
        does: 'A job board that shows the salary, the team and the actual work up front',
        stack: 'React, Zustand, i18next, Express, Prisma, Zod',
        href: `${GH}/Job-Finder`,
      },
      {
        title: 'Biznes Baza',
        does: 'CRM for a business database and the team working it',
        stack: 'React 19, Express, Prisma, PostgreSQL',
        href: `${GH}/dashboard`,
      },
      {
        title: 'Bozor',
        does: 'Classifieds marketplace in three languages, with compile-time checked translations',
        stack: 'React, TypeScript, React Router',
        href: `${GH}/Sell-Your-Things`,
      },
      {
        title: 'Quizvibe',
        does: 'Create, play and share interactive quizzes',
        stack: 'React, Framer Motion',
        href: `${GH}/hackaton`,
      },
      {
        title: 'pybot',
        does: 'Telegram bot that downloads videos on request',
        stack: 'Python, yt-dlp',
        href: `${GH}/pybot`,
      },
    ],
  },
}

export const lab = {
  title: 'Lab',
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
  lead: 'Everything I work with, from the screen down to the instruction.',
  top: 'Surface',
  bottom: 'Metal',
  layers: [
    { title: 'Interface', tools: 'React, TypeScript, React Native, Expo, Tailwind, WebGL' },
    { title: 'Services', tools: 'Node.js, Express, FastAPI, Zod, JWT, Python, LLM APIs' },
    { title: 'Data', tools: 'PostgreSQL, Prisma, SQLAlchemy, SQL' },
    { title: 'Infrastructure', tools: 'Docker, Vercel, Railway, Render, Git' },
    { title: 'Native', tools: 'C++, C, C#, .NET, Win32, ImGui' },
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
  title: "Let's build something",
  note: 'Telegram is the fastest way to reach me.',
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
