import type { DiscKind } from '../lib/discs'
import type { Mood } from '../lib/goblin'

/** The words on the project pages. The same truth rules as site.ts: all of it is in the repos. */

export const common = {
  back: 'All work',
  next: 'Next project',
  builtWith: 'Built with',
  demo: 'Screens come from the app running on demo data.',
}

export const bandpenPage = {
  scribble: 'every mark moves you up',
  desk: 'The desk',
  deskText:
    'A navy desk, cream lined paper, a red pen, and a stamp with the band. The whole product keeps to that one picture, so a student always knows whose words are whose.',
  teacher: 'You be the examiner',
  teacherText:
    'The AI never names the final band. It quotes its evidence first, then gives a whole band for each of the four criteria, and the server does this sum. Because it is an estimate, the student always sees a range.',
  criteria: ['Task response', 'Coherence and cohesion', 'Lexical resource', 'Grammar'],
  band: 'Band',
  range: 'Shown to the student',
  points: [
    {
      title: 'A second opinion from a person',
      text: 'A student can show one piece of work to their group teacher, and take the access back. The teacher gives four bands and only then sees what the AI gave.',
    },
    {
      title: 'A bot that knows when to stop',
      text: 'The Telegram bot sends today’s task and trains words. Reminders go only to people who agreed, and stop by themselves after three days without study.',
    },
    {
      title: 'Try it before you sign up',
      text: 'The landing page marks a real essay without an account, up to three a day from one address.',
    },
  ],
}

export type Trick = {
  name: string
  text: string
  mood: Mood
  move: 'ceiling' | 'perch' | 'run' | 'dance' | 'meme' | 'mouse' | 'sleep' | 'report'
}

export const goblinPage = {
  summary:
    'He climbs out of the corner of the screen, reads what you have open, jokes about it, makes memes and plays music. The AI runs on your own computer through Ollama. He is drawn here by his own code, ported from C#.',
  real: 'His real name is Zlyden.',
  wardrobe: 'The wardrobe',
  wardrobeText:
    'Four skins, five hats, and all of it drawn in code. He puts the Santa hat on by himself on 10 December. Point at one.',
  tricks: 'What he gets up to',
  list: [
    {
      name: 'Hangs from the ceiling',
      text: 'Drops in from the top edge of the screen to say something.',
      mood: 'smug',
      move: 'ceiling',
    },
    {
      name: 'Occupies a window',
      text: 'Sits on top of whatever you have open. Move the window and he rides it, shouting.',
      mood: 'angry',
      move: 'perch',
    },
    {
      name: 'Runs somewhere',
      text: 'Mostly when the battery is about to die.',
      mood: 'shock',
      move: 'run',
    },
    {
      name: 'Makes a meme',
      text: 'Takes what is on the screen and puts words on it. Saved only if you press Save.',
      mood: 'laugh',
      move: 'meme',
    },
    { name: 'Dances', text: 'Finds a song and commits to it.', mood: 'happy', move: 'dance' },
    { name: 'Hunts the mouse pointer', text: 'And kicks it.', mood: 'angry', move: 'mouse' },
    {
      name: 'Reads out your day',
      text: 'He knows how long you spent in each program. He will bring it up.',
      mood: 'smug',
      move: 'report',
    },
    {
      name: 'Falls asleep',
      text: 'If you have not touched the computer for six minutes.',
      mood: 'sleepy',
      move: 'sleep',
    },
  ] as Trick[],
  keys: [
    { keys: ['Ctrl', 'Alt', 'Z'], does: 'opens and closes his panel' },
    { keys: ['Ctrl', 'Alt', 'X'], does: 'hides him, fast' },
  ],
  private: 'What he sees stays on your computer',
  privateText:
    'Screenshots are never written to disk unless you save a meme. He tries to skip windows with passwords, banks and private browsing, and does not promise to catch them all, so there is a switch that closes his eyes.',
}

export const shtatPage = {
  rooms: 'Every section is a room, with its own paint on the walls',
  list: [
    {
      id: 'office',
      name: 'Office',
      bg: '#17100b',
      text: 'The hall in 3D. The light is on where work is going on, and whoever needs you says so above their desk.',
    },
    {
      id: 'tasks',
      name: 'Tasks',
      bg: '#14271e',
      text: 'A live tape of hours, days or weeks. The AI manager splits a big task between whoever is free.',
    },
    {
      id: 'team',
      name: 'Team',
      bg: '#2d1630',
      text: 'Who gives work to whom, drawn as wires. People and AI employees hang on the same chart.',
    },
    {
      id: 'deals',
      name: 'Deals',
      bg: '#2e1c0a',
      text: 'Money as a river, by stage. After five closed deals the forecast uses your own odds.',
    },
    {
      id: 'summary',
      name: 'Summary',
      bg: '#141d4c',
      text: 'The company’s day on a clock face, with everything that was handed in or approved.',
    },
    {
      id: 'docs',
      name: 'Documents',
      bg: '#3a1812',
      text: 'Sheets on a table, with versions you can compare and return to. The AI looks for its answers here.',
    },
    {
      id: 'clients',
      name: 'Clients',
      bg: '#32121e',
      text: 'A pulse for every client: each beat is a call, a meeting or a letter.',
    },
  ],
  floors: 'The price is a building',
  floorsText:
    'A plan in Shtat is not a table of ticks. You add a floor, it comes down into place, the lights go on, and there are nine more desks.',
  add: 'Add a floor',
  remove: 'Take one off',
  desks: 'desks',
  walls: 'Walls between companies',
  wallsText:
    'Every query runs under a database role that can only see its own company, enforced by PostgreSQL row-level security. The tests check that isolation, sign-in, roles, approvals and SSRF protection against Postgres.',
}

export const rosaPage = {
  keyboard: 'Hold Ctrl and Alt, and the keyboard changes',
  keyboardText: 'Press a lit key here, or on your own keyboard.',
  keys: {
    M: 'Finds anything: an action, a file, a command, or an answer from the AI',
    H: 'Goes to the start page: find a project, or ask the AI straight away',
    P: 'Jumps to a project',
    R: 'Runs the open file or the project, and stops it',
    V: 'Shows the site next to the code, and refreshes it after each edit',
    I: 'Installs programs: Node, Python, Git, Go, Rust',
    K: 'Finds, adds and removes the project’s libraries',
    O: 'Opens the shared terminal',
    J: 'Lists commands from PowerShell and Git Bash together',
    N: 'Opens a scratch file, with no project',
    G: 'Saves versions and switches branches, without knowing git',
    Z: 'Goes back through the file’s past',
    T: 'Collects every TODO and FIXME in one list',
    C: 'Opens the AI chat',
    A: 'Asks the AI about the selected code',
    X: 'Changes the selected code the way you describe it',
    B: 'Takes the project back to how it was before an AI request',
    Y: 'Draws the project as a map of files and the links between them',
    Q: 'Sends an API request and shows the answer',
    D: 'Turns the selected code into a picture',
    F: 'Hides everything but the code',
    E: 'Goes easy on the computer: no glass, no animation',
    L: 'Opens the settings: language, look, AI, terminal, Discord',
    S: 'Switches to the next style',
  } as Record<string, string>,
  terminal: 'One terminal, three windows',
  terminalText:
    'Rosa, Windows Terminal and VS Code can all look at the same session. Type in one and it is in the others. Go on.',
  windows: ['Rosa', 'Windows Terminal', 'VS Code'],
  start: 'npm run dev',
  points: [
    {
      title: 'Free models, no account',
      text: 'Ollama models run on your own computer and the code stays there. Claude works too, and so does any server that speaks the OpenAI API.',
    },
    {
      title: 'Take back what the AI did',
      text: 'Rosa remembers the project before each request. Compare the files, undo everything, or return to an earlier point. Your own git is left alone.',
    },
    {
      title: 'A terminal in blocks',
      text: 'Each command keeps its own output and time. Fold it, repeat it, or hand it to the AI. A risky command asks for Enter twice.',
    },
    {
      title: 'Your weeks as a landscape',
      text: 'On the start page each line is a week, and the peaks are the hours you spent in code.',
    },
    { title: 'Ports that are taken', text: 'You can see which program holds a port, and stop it.' },
    {
      title: 'Kind to the computer',
      text: 'One switch turns off glass and animation when the machine needs its strength.',
    },
  ],
}

export const hoursPage = {
  summary:
    'Shows how many hours of the day went to each program, and the weather beside it. It lives in the tray, watches which window you are in, and starts with Windows if you let it.',
  day: 'Day',
  week: 'Week',
  note: 'An example day. Point at a segment.',
  noteWeek: 'An example week, one ring per day.',
  total: 'today',
  totalWeek: 'this week',
  apps: [
    { name: 'VS Code', colour: '#F2A65E' },
    { name: 'Chrome', colour: '#7FC8B4' },
    { name: 'Telegram', colour: '#8FA8F0' },
    { name: 'Figma', colour: '#E5745E' },
    { name: 'Spotify', colour: '#C58BD8' },
  ],
  stays: 'Stays',
  staysText: 'Every number about your day. It lives in a folder next to the program.',
  leaves: 'Leaves',
  leavesText: 'A request for the weather, and the name of the city you searched for. Nothing else.',
}

export const birkunPage = {
  screens: 'Every screen stands on something',
  screensText:
    'No page of the app is an empty sheet. Tashkent’s skyline, a road, suzani embroidery, tiles or ikat are drawn behind it, two tones deep, with one slow movement each.',
  shots: [
    { id: 'home', alt: 'Today: the sun over Tashkent shows the hour, with open doors below' },
    { id: 'exp-loy', alt: 'A day with a master potter, with the date and the price' },
    { id: 'map', alt: 'A map of Tashkent with a disc on every open door' },
    { id: 'job-non', alt: 'A baker’s shift, with the pay and the plan of the day' },
    { id: 'letter-avi', alt: 'Writing a letter to a captain, starting from the master’s question' },
    { id: 'catalog', alt: 'All the doors, as cards with discs' },
    { id: 'profile', alt: 'The member’s passport' },
    { id: 'how', alt: 'How it works, in three steps' },
    { id: 'calendar', alt: 'The calendar of open days' },
    { id: 'story-avi', alt: 'A story from the captain’s day' },
  ],
  pay: 'You pay',
  payText:
    'A master of a rare craft asks one question. You answer in a letter with your name hidden. You are charged only if they choose you.',
  paid: 'You get paid',
  paidText:
    'No letter needed. You take a shift, tick off the checklist, and the wage plus the master’s bonus is on your card by evening, less a five percent fee.',
  discs: [
    'horizon',
    'bread',
    'wheel',
    'cup',
    'orchestra',
    'turbine',
    'plate',
    'notes',
    'tray',
  ] as DiscKind[],
}

export const hamshiraPage = {
  journey: 'One visit, seen from both phones',
  steps: [
    {
      who: 'Patient',
      shot: 'book',
      text: 'Picks a service, a person it is for, and a time. Urgent means within the hour, for 30% more.',
    },
    {
      who: 'Nurse',
      shot: 'queue',
      text: 'Sees new orders in the queue and claims one. Only nurses whose documents were checked get this far.',
    },
    {
      who: 'Nurse',
      shot: 'visits',
      text: 'Sets off, starts, finishes. A visit that goes wrong can be stopped with a reason.',
    },
    {
      who: 'Patient',
      shot: 'home',
      text: 'Watches it happen: confirmed, assigned, on the way. Then leaves a review.',
    },
  ],
  scripts: 'Two scripts and two languages, from one string',
  scriptsText:
    'Uzbek is written in Latin and in Cyrillic. The Latin line in the code is the key, Cyrillic is made from it letter by letter, and Russian comes from a dictionary that a script keeps complete.',
  langs: ['Oʻzbekcha', 'Ўзбекча', 'Русский'],
  lines: [
    ['Hamshira uyingizga keladi', 'Ҳамшира уйингизга келади', 'Медсестра приедет к вам домой'],
    ['Buyurtma qabul qilindi', 'Буюртма қабул қилинди', 'Заказ принят'],
    ['Hamshira biriktirildi', 'Ҳамшира бириктирилди', 'Медсестра назначена'],
  ],
  langCodes: ['uz-Latn', 'uz-Cyrl', 'ru'],
  admin: 'The dispatcher’s desk',
  adminText:
    'Admins take orders by phone, assign nurses, check documents and run the catalogue. The panel is chosen on the phone, but what you may do is decided only by the server.',
  adminAlt: 'The admin panel with a list of demo orders',
}

export const spectatorPage = {
  consent: 'It starts with a yes',
  consentText:
    'Nothing runs until the guest reads what will happen and agrees. Every permission can be taken back at any moment, and while the screen is shared a banner with a Stop button stays on it.',
  consentAlt: 'The participation agreement: what the guest allows, and what the app never does',
  monitor: 'Pick a prank',
  monitorText: 'These are only pictures. Esc closes them, as it does in the real one.',
  effects: [
    { id: 'blue', name: 'Blue screen' },
    { id: 'update', name: 'Endless update' },
    { id: 'glitch', name: 'Glitch' },
    { id: 'error', name: 'System error' },
    { id: 'calculator', name: 'A calculator that opens itself' },
    { id: 'reveal', name: 'It was a prank' },
  ],
  idle: 'Nothing is wrong with this computer.',
  studio: 'The organiser types',
  studioLines: ['invite masha', 'exec blue-screen masha', 'exec message @ma Boo!', 'watch'],
}
