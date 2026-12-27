import kbSync from './kb-sync.json';

const kbProjects = kbSync.projects ?? {};
const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'SrivarsanK-portfolio',
  ...(process.env.GITHUB_TOKEN && { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }),
};

const fetchJson = async (url, reqHeaders = { 'User-Agent': 'SrivarsanK-portfolio' }) => {
  try {
    const res = await fetch(url, { headers: reqHeaders });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
};

// Fetch live GitHub profile/repo stats and @srivarsank/glide npm metrics at build time (6h cron),
// falling back gracefully to kb-sync.json when offline or rate-limited.
const todayIso = new Date().toISOString().slice(0, 10);
const [liveOwnedRepos, liveNpmLatest, liveNpmDownloads] = await Promise.all([
  fetchJson('https://api.github.com/users/SrivarsanK/repos?per_page=100&type=owner', headers),
  fetchJson('https://registry.npmjs.org/%40srivarsank%2Fglide/latest'),
  fetchJson(`https://api.npmjs.org/downloads/range/2025-01-01:${todayIso}/%40srivarsank%2Fglide`),
]);

const liveReposArr = Array.isArray(liveOwnedRepos) ? liveOwnedRepos : null;
const liveRepoByName = new Map(
  (liveReposArr ?? []).map((repo) => [String(repo.name || '').toLowerCase(), repo])
);
const liveGlide = liveRepoByName.get('glide');
const liveBot = liveRepoByName.get('discordbot');
const liveNpmTotal = Array.isArray(liveNpmDownloads?.downloads)
  ? liveNpmDownloads.downloads.reduce((sum, row) => sum + Number(row.downloads || 0), 0)
  : null;
// Stars on forks belong to the original projects. The DSC bot is the exception: it is a fork I maintain.
const liveMaintained = liveReposArr?.filter((repo) => !repo.fork || repo === liveBot);

export const education = {
  institution: kbSync.identity?.education?.institution ?? 'SRM Institute of Science & Technology (Ramapuram)',
  degree: kbSync.identity?.education?.degree ?? 'B.Tech Artificial Intelligence',
  graduation: kbSync.identity?.education?.graduation ?? 'Class of 2028',
  cgpa: kbSync.identity?.education?.cgpa ?? '9.19/10',
};

export const kbMetrics = {
  maintainedRepos: liveMaintained?.length ?? 33,
  maintainedStars: liveMaintained?.reduce((sum, repo) => sum + repo.stargazers_count, 0)
    ?? (kbSync.identity?.metrics?.nonForkStars ?? 389) + (kbSync.identity?.metrics?.dscBotStars ?? 189),
  glideStars: liveGlide?.stargazers_count ?? kbSync.identity?.metrics?.glideStars ?? 232,
  glideForks: liveGlide?.forks_count ?? kbSync.identity?.metrics?.glideForks ?? 12,
  glideNpmDownloads: liveNpmTotal ?? kbSync.identity?.metrics?.glideNpmDownloads ?? 2921,
  dscBotStars: liveBot?.stargazers_count ?? kbSync.identity?.metrics?.dscBotStars ?? 168,
};

export const awards = kbSync.achievements ?? [];
// The KB text carries old star counts; the project cards show the live ones.
export const leadership = (kbSync.leadership ?? []).map((item) => ({ ...item, impact: item.impact?.replace(/\d+★ /, '') }));

export const profile = {
  name: 'Srivarsan K',
  github: kbSync.identity?.links?.github ?? 'https://github.com/SrivarsanK',
  linkedin: kbSync.identity?.links?.linkedin ?? 'https://www.linkedin.com/in/ksrivarsan/',
  x: kbSync.identity?.links?.x ?? 'https://x.com/KSrivarsan',
  buyMeACoffee: kbSync.identity?.links?.buyMeACoffee ?? 'https://buymeacoffee.com/srivarsank',
  email: 'srivarsankannan@gmail.com',
  title: 'AI, Systems & Full-Stack Developer',
  description: 'Srivarsan K is an open-source AI and full-stack developer in Chennai, studying B.Tech AI at SRMIST. Creator of Glide, a visual editor that writes to your source code.',
  course: education.degree,
  cgpa: education.cgpa,
  batch: [2024, 2028],
};

// The one Person node every page shares, so search engines see a single entity.
// The alternate names are the ones I use on npm and glidesrc.com, and on GitHub.
export const person = (site) => {
  const home = new URL('/', site).href;
  return {
    '@type': 'Person',
    '@id': home + '#person',
    name: profile.name,
    alternateName: ['Srivarsan Kannan', 'K. Srivarsan', 'SrivarsanK'],
    url: home,
    image: new URL('/media/srivarsan-hero.webp', site).href,
    description: profile.description,
    jobTitle: profile.title,
    knowsAbout: ['Developer tools', 'Open source', 'Compiler design', 'Abstract syntax trees', 'Artificial intelligence', 'Embedded systems', 'Full-stack development'],
    award: awards.map((item) => item.title),
    homeLocation: { '@type': 'Place', name: 'Chennai, India' },
    affiliation: { '@type': 'CollegeOrUniversity', name: 'SRM Institute of Science and Technology, Ramapuram' },
    sameAs: [profile.github, profile.linkedin, profile.x, 'https://dev.to/ksrivarsan', 'https://www.youtube.com/@KSrivarsan', profile.buyMeACoffee],
  };
};

// Year of study is worked out at build time; the site rebuilds every six hours, so it stays current. The academic year turns over in July.
export const yearOfStudy = (date) => date.getUTCFullYear() - profile.batch[0] + (date.getUTCMonth() >= 6 ? 1 : 0);
export const studyLabel = (date) => {
  const year = yearOfStudy(date);
  return year > 4 ? 'Graduated ' + profile.batch[1] : ['1st', '2nd', '3rd', '4th'][year - 1] + ' year';
};

// Self-check on every build: dates on either side of each boundary.
for (const [got, want] of [
  [studyLabel(new Date('2026-06-30T12:00Z')), '2nd year'], [studyLabel(new Date('2026-11-15T12:00Z')), '3rd year'],
  [studyLabel(new Date('2028-07-01T12:00Z')), 'Graduated 2028'],
]) if (got !== want) throw new Error(`portfolio date maths: got ${got}, want ${want}`);

// Every place that lists my socials uses this, in this order: [label, link, what the button reveals].
export const socials = [
  ['GitHub', profile.github, '@SrivarsanK'],
  ['X', profile.x, '@KSrivarsan'],
  ['LinkedIn', profile.linkedin, 'Srivarsan K'],
  ['Email', 'mailto:' + profile.email, profile.email],
  ['Buy Me a Coffee', profile.buyMeACoffee, 'Support my work'],
];

const glideKb = kbProjects.glide ?? {};
const glideVersion = liveNpmLatest?.version ? `v${liveNpmLatest.version}` : (glideKb.badgeLabel || 'v3.1.1');
const glideNpm = fmtNum(kbMetrics.glideNpmDownloads);

// `started` is the month the repository was created; it orders the path section.
// Each project has a 1200x750 screenshot of it running locally at public/media/projects/<slug>.webp; `shot` is its alt text.
// `stars` defaults to the KB-synced snapshot; the build replaces it with the live count from GitHub when online.
// `private` works the same way: it is the fallback for when GitHub can't be reached, so a private repo is never linked by mistake.
const catalogue = [
  {
    slug: 'glide',
    stars: kbMetrics.glideStars,
    npmDownloads: kbMetrics.glideNpmDownloads,
    npmUrl: glideKb.npmUrl ?? 'https://www.npmjs.com/package/@srivarsank/glide',
    shot: 'The Glide editor open on a test site, with the layers tree, a live canvas and the properties panel',
    name: 'Glide',
    category: 'Visual editor for React, Vue, Svelte and Astro',
    summary: 'Click an element on your running dev server, change it like you would in a design tool, and Glide writes the edit into your source file.',
    repository: glideKb.repoUrl ?? 'https://github.com/SrivarsanK/Glide',
    live: glideKb.liveUrl ?? 'https://www.glidesrc.com/',
    started: '2026-06',
    context: 'Open source (Apache-2.0)',
    stack: ['TypeScript', 'Node.js', 'Vite', 'React', 'Vue', 'Svelte', 'Astro', 'MCP', 'Babel', 'Recast'],
    sections: [
      ['What it does', `Glide lets you select elements on your running Vite or Next.js dev server and change their colour, spacing, text or layout. Each change is written to your source file, so it shows up as an ordinary Git diff. There is no separate design file to keep in sync. It works with React, Next.js, Vue, Svelte, Astro and plain HTML. The current release is ${glideVersion}, and it has been downloaded ${glideNpm} times from npm.`],
      ['How it works', 'A dev-only plugin stamps each element with its file, line and column, and serves the canvas at /__glide/ on 127.0.0.1. When you save an edit, a local server checks a SHA-256 digest to make sure the file hasn’t changed underneath you, then replaces only the edited token using Babel, Recast and PostCSS. Your comments, formatting and Tailwind variants stay as you wrote them. If Glide can’t make an edit exactly, it refuses.'],
      ['Working with coding agents', 'Glide also ships an MCP server with 18 tools and three bundled skills, so Claude Code, Cursor and Codex can edit the page too. Their edits go through the same write server and share the same undo history as yours.'],
    ],
  },
  {
    slug: 'discordbot',
    stars: kbProjects.discordbot?.stars ?? 164,
    shot: 'The bot’s landing page, “Power up your server”, with cards for music, LeetCode sync, anti-nuke and server stats',
    name: 'DSC Discord Bot',
    category: 'Discord bot with LeetCode verification',
    summary: 'The Developer Students Club’s Discord bot. It moderates, plays music, and checks every LeetCode solve twice before giving points.',
    repository: kbProjects.discordbot?.repoUrl ?? 'https://github.com/SrivarsanK/discordbot',
    started: '2026-06',
    context: 'Developer Students Club, SRMIST Ramapuram',
    stack: ['JavaScript', 'Node.js', 'discord.js', 'Drizzle ORM', 'PostgreSQL', 'Tesseract.js'],
    sections: [
      ['What it does', 'I built this as Technical Lead for the Developer Students Club at SRMIST Ramapuram. It covers anti-nuke protection, auto-moderation, levelling, custom profiles and Lavalink music, and server admins configure it from a web dashboard.'],
      ['LeetCode verification', 'Members link their LeetCode account by putting a one-time token in their profile. Each solve they submit then passes two checks: Tesseract.js reads a round code from the screenshot, and the LeetCode API confirms an accepted submission within 24 hours. Points feed weekly and monthly club leaderboards.'],
      ['How it’s built', 'JavaScript on Node.js with Express and discord.js, and Drizzle ORM on PostgreSQL behind the dashboard.'],
    ],
  },
  {
    slug: 'cad-mob',
    stars: kbProjects['cad-mob']?.stars ?? 8,
    shot: 'CAD-Mob’s studio with 64 Porto taxi trips drawn over a dark map as hexagons and corridors, beside distance and speed figures',
    name: 'CAD-Mob',
    category: 'GPS trip analysis in the browser',
    summary: 'Drop a file of GPS trips into your browser to see hotspots, origin-destination flows and road-closure detours. The file never leaves your machine.',
    repository: kbProjects['cad-mob']?.repoUrl ?? 'https://github.com/SrivarsanK/CAD-mob',
    live: 'https://cad-mob.vercel.app/',
    started: '2026-02',
    context: 'Open-source urban mobility tool',
    stack: ['Rust', 'WebAssembly', 'Next.js', 'React', 'TypeScript', 'MapLibre GL'],
    sections: [
      ['What it does', 'CAD-Mob is a workbench for people who study how cities move. It reads GeoJSON, Porto taxi CSV, Beijing T-Drive and GTFS files, cleans the GPS points, and shows trips, hotspots, stay points and origin-destination flows on a map. You can also draw a closed zone and see how trips would detour around it.'],
      ['How it works', 'All the analysis is a Rust core compiled to WebAssembly, which runs inside the browser tab. Points are filtered by range, timestamp order and speed, then grouped into H3 hexagons. Results export as GeoJSON, CSV or JSON.'],
      ['Starting over', 'Early versions had machine-learning services that were only stubs, and a dashboard with placeholder numbers. For v1.0 I deleted both and kept only what the app can actually compute.'],
    ],
  },
  {
    slug: 'pranrakshak',
    stars: kbProjects.pranrakshak?.stars ?? 0,
    shot: 'PranRakshak’s offline Mine Control Portal showing a 3-node bench tunnel map, 0.72 m/s airflow, 12 ppm peak gas, and live node readings',
    name: 'PranRakshak',
    category: 'Offline mine gas-leak detection',
    summary: 'Finds where gas is leaking in a mine tunnel using wall-mounted sensors and an airflow model, with no internet connection.',
    repository: kbProjects.pranrakshak?.repoUrl ?? 'https://github.com/SrivarsanK/PranRakshak',
    eventUrl: 'https://www.vishwakarma-awards.org/',
    started: '2026-10',
    context: 'Vishwakarma Awards 2026-27, Stage 3',
    stack: ['C / C++', 'Python', 'FastAPI', 'SQLite', 'ESP32-C3', 'BLE Mesh'],
    sections: [
      ['What it does', 'PranRakshak estimates where along a tunnel a gas leak is, so a crew knows more than that a sensor went off. Team Codemium is building it for the Vishwakarma Awards 2026-27, run by Maker Bhavan Foundation and IIT Hyderabad. We are in Stage 3, the functional prototype.'],
      ['How it works', 'ESP32-C3 nodes on the tunnel wall sample gas and airflow ten times a second and send 11-byte Bluetooth Mesh packets to a gateway. The gateway runs a one-dimensional airflow model in Python and works backwards from the readings to the leak position. Every reading and incident goes into a SQLite log chained with SHA-256, so later tampering shows.'],
      ['Results so far', 'In simulation, the solver placed 25 out of 25 leaks with a median error of 0.130 m, and it ignored every three-second puff that wasn’t a real leak. The control portal is 141 KB and loads nothing from the internet.'],
    ],
  },
  {
    slug: 'ridesuraksha',
    stars: kbProjects.ridesuraksha?.stars ?? 1,
    shot: 'RideSuraksha’s landing page, “Your income. Protected. Automatically.”, with a note that it is a sandbox and not a retail insurance product',
    name: 'RideSuraksha',
    category: 'Parametric income cover for gig workers',
    summary: 'Watches rain, heat and air quality across 62 Chennai delivery zones and simulates when a gig worker’s income cover would pay out.',
    repository: kbProjects.ridesuraksha?.repoUrl ?? 'https://github.com/SrivarsanK/RideSuraksha',
    live: kbProjects.ridesuraksha?.liveUrl ?? 'https://ridesuraksha.vercel.app/',
    eventUrl: 'https://www.guidewire.com/resources/blog/developers/guidewire-devtrails-turns-a-university-hackathon-into-a-real-world-build',
    started: '2026-03',
    context: 'Guidewire DEVTrails 2026, semi-finalist',
    stack: ['Rust', 'Next.js', 'TypeScript', 'React', 'Convex'],
    sections: [
      ['What it does', 'When heavy rain or bad air stops deliveries, gig workers lose the day’s pay. RideSuraksha models parametric cover for that: if the weather in a zone crosses a set limit, the payout is triggered without a claim form. It is a sandbox. It sells no insurance, collects no premiums and moves no real money.'],
      ['How it works', 'One Rust service polls Open-Meteo for live weather and air quality across 62 Chennai zones, applies fixed trigger rules, and streams events to two Next.js apps: a risk map for insurers, and a companion for workers in English and Tamil.'],
      ['What I changed', 'The hackathon version ran four Python processes and ran out of memory on a 512 MB server. I replaced them, and a broken Express backend, with that single Rust service. I also removed the code that stored Aadhaar and PAN details, because the app never needed them.'],
    ],
  },
  {
    slug: 'nexus-solo',
    stars: kbProjects['nexus-solo']?.stars ?? 1,
    private: true,
    shot: 'Nexus Solo’s landing page, “Run a 10-creator agency completely solo”, beside a preview of its command center',
    name: 'Nexus Solo',
    category: 'AI workspace for creator managers',
    summary: 'A workspace for one person managing several creators, with five agents for scripts, trends, comment backlash, brand deals and analytics.',
    repository: kbProjects['nexus-solo']?.repoUrl ?? 'https://github.com/SrivarsanK/aws_a4b',
    live: 'https://nexus-radar-ten.vercel.app',
    eventUrl: 'https://hack2skill.com/event/ai-for-bharat',
    started: '2026-02',
    context: 'AWS AI for Bharat 2026, semi-finalist',
    stack: ['Rust', 'Next.js', 'TypeScript', 'SQLite', 'LangGraph', 'PostgreSQL', 'Redis', 'AWS'],
    sections: [
      ['What it does', 'Nexus Solo keeps a creator roster in one place. Its agents draft scripts in each creator’s voice, match new topics to the right creator, flag comment threads that are turning hostile (including in Hinglish), and benchmark sponsorship rates in rupees.'],
      ['The hackathon version', 'The first version ran its agents on LangGraph with PostgreSQL and Redis on AWS. It reached the semi-finals of the AWS AI for Bharat Hackathon 2026.'],
      ['The rewrite', 'I rebuilt the backend in Rust with SQLite. It now starts with no API keys at all, and a Gemini or YouTube key can be added later.'],
    ],
  },
  {
    slug: 'yara',
    stars: kbProjects.yara?.stars ?? 2,
    private: true,
    shot: 'YARA’s map of Chennai buses with route chips above it and a nearest-stop list with arrival times beside it',
    name: 'YARA',
    category: 'Bus arrival times for Chennai',
    summary: 'Predicts when a Chennai bus will come back, by following it through the outbound trip, the halt at the terminal and the return.',
    repository: kbProjects.yara?.repoUrl ?? 'https://github.com/SrivarsanK/SIH-inthack-2026',
    live: 'https://yara-transit-dashboard.vercel.app',
    secondaryUrl: 'https://github.com/SrivarsanK/YARA-mobile',
    secondaryLabel: 'Mobile app source',
    started: '2026-08',
    context: 'Smart India Hackathon 2026',
    stack: ['Rust', 'React Native', 'Astro', 'React', 'TypeScript', 'Python', 'FastAPI', 'MQTT', 'Kalman Filter'],
    sections: [
      ['What it does', 'When a bus runs late on its outbound route, people waiting at the terminal for the return trip get no warning. YARA links the two trips, so the return estimate already includes the delay.'],
      ['How it works', 'A Kalman filter keeps each bus’s position usable when GPS drops out, and it is tested on gaps of 60 seconds. The backend began in Python with FastAPI and MQTT and is now one Rust service, feeding an Astro dashboard and a React Native app.'],
      ['Honest labels', 'Every vehicle is marked as live GPS, scheduled, simulated or cached, so nobody mistakes a demo bus for a real one. Five of us built it for Smart India Hackathon 2026.'],
    ],
  },
  {
    slug: 'urjabandhu',
    stars: kbProjects.urjabandhu?.stars ?? 2,
    private: true,
    shot: 'UrjaBandhu’s landing page, “Smarter energy decisions”, with a question box for electricity advice',
    name: 'UrjaBandhu',
    category: 'Electricity bill calculator for Indian homes',
    summary: 'Works out an Indian household’s electricity bill on its own state tariff, and warns before a few extra units push it over a slab limit.',
    repository: kbProjects.urjabandhu?.repoUrl ?? 'https://github.com/SrivarsanK/UrjaBandhu',
    live: 'https://urjabandhu-mocha.vercel.app',
    eventUrl: 'https://cni.iisc.ac.in/hackathons/gen-AI-2025/',
    started: '2025-08',
    context: 'IndiaAI Impact Gen-AI 2025, 16th place',
    stack: ['Next.js', 'TypeScript', 'React', 'Supabase', 'PostgreSQL', 'Tesseract.js', 'XGBoost', 'Tailwind CSS'],
    sections: [
      ['What it does', 'Indian electricity tariffs jump at slab limits. In Tamil Nadu, going from 500 to 501 units adds about ₹243 to the bill. UrjaBandhu covers eight electricity boards, shows how close you are to the next jump, and finds the appliance that is pushing you there.'],
      ['Planning ahead', 'It compares a 5-star AC with a 3-star one, estimates rooftop solar payback under the PM Surya Ghar scheme, and checks a printed bill for overcharging. The calculator needs no login.'],
      ['The hackathon version', 'The first version forecast usage, split a meter reading into appliances (non-intrusive load monitoring) and read rating labels from photos. It placed 16th in the final round of the IndiaAI Impact Gen-AI Hackathon 2025, hosted by the Centre for Networked Intelligence at IISc Bangalore with IBM Research India.'],
    ],
  },
  {
    slug: 'mindbridge',
    stars: kbProjects.mindbridge?.stars ?? 1,
    private: true,
    shot: 'MindBridge’s landing page, “Daily reflection & calm for Indian students”, with its privacy commitments and a helpline banner',
    name: 'MindBridge',
    category: 'Student reflection and stress toolkit',
    summary: 'A free, non-clinical stress toolkit for Indian students aged 18 and over, in six languages, with the Tele-MANAS 14416 helpline built in.',
    repository: kbProjects.mindbridge?.repoUrl ?? 'https://github.com/SrivarsanK/MindBridge',
    live: 'https://mindbridge-toolkit.vercel.app',
    started: '2025-10',
    context: 'Student wellbeing project',
    stack: ['Next.js', 'React', 'TypeScript', 'Convex', 'Clerk', 'Tailwind CSS'],
    sections: [
      ['What it does', 'MindBridge has guided breathing, a mood journal and reflection prompts in English, Hindi, Bengali, Tamil, Telugu and Marathi. It is not therapy or medical care, and the app says so.'],
      ['If someone is in crisis', 'A fixed set of rules, not an AI model, looks for signs of crisis and shows the Tele-MANAS 14416 helpline straight away.'],
      ['Where the data goes', 'Breathing exercises run in the browser without an account. Signed-in check-ins and journals are stored in Convex, and can be deleted in one click. The optional AI prompts are processed by Google’s Gemini API.'],
    ],
  },
  {
    slug: 'blindspot',
    stars: kbProjects.blindspot?.stars ?? 2,
    private: true,
    shot: 'Blindspot’s live monitor flagging a high-severity pass-through case, with the transaction network beside it',
    name: 'Blindspot',
    category: 'Money-mule fraud detection',
    summary: 'Flags bank accounts that collect money from several people and pass it on within minutes, a common sign of a money mule.',
    repository: kbProjects.blindspot?.repoUrl ?? 'https://github.com/SrivarsanK/synesis',
    live: 'https://synesis-blindspot.onrender.com',
    started: '2026-10',
    context: 'Synesis Hackathon 2026',
    stack: ['Rust', 'React', 'TypeScript', 'SQLite', 'Cytoscape.js'],
    sections: [
      ['What it does', 'Blindspot helps fraud analysts spot money-mule accounts in instant payment systems such as UPI. Money arrives from several accounts and leaves again within minutes, and Blindspot draws that path.'],
      ['How it detects', 'A Rust engine keeps a rolling window for each account. It flags an account when at least three different senders pay in within 15 minutes and at least 80% of that leaves within the next 10. Accounts with a regular merchant settlement history lose 30 risk points, which keeps ordinary sellers out of the queue.'],
      ['What it leaves to people', 'Every case lists the reasons it was flagged and shows the transactions as a graph. Blindspot never freezes money by itself; an analyst decides.'],
    ],
  },
];

// Skill names match project `stack` entries cleanly so each skill links to the projects that use it.
export const skillGroups = [
  { name: 'Languages', skills: ['TypeScript', 'Python', 'JavaScript', 'C / C++', 'Rust', 'SQL', 'Java'] },
  { name: 'AI & ML', skills: ['MCP', 'LangGraph', 'XGBoost', 'Kalman Filter', 'Tesseract.js', 'PyTorch', 'Edge Impulse'] },
  { name: 'Web & mobile', skills: ['React', 'Next.js', 'Astro', 'Vue', 'Svelte', 'React Native', 'Node.js', 'FastAPI', 'discord.js', 'Tailwind CSS'] },
  { name: 'Systems & infra', skills: ['PostgreSQL', 'SQLite', 'Redis', 'Supabase', 'Convex', 'Docker', 'AWS', 'ESP32-C3', 'BLE Mesh', 'MQTT'] },
];

// A private repository answers 404 to the public API, so it reads as private; any other failure keeps the KB-synced fallbacks.
const liveRepo = async (project) => {
  if (!project.repository) return { private: true };
  const repoSlug = new URL(project.repository).pathname.split('/').filter(Boolean)[1]?.toLowerCase();
  if (repoSlug && liveRepoByName.has(repoSlug)) {
    const cached = liveRepoByName.get(repoSlug);
    return { stars: cached.stargazers_count, private: cached.private };
  }
  try {
    const response = await fetch('https://api.github.com/repos' + new URL(project.repository).pathname, { headers });
    if (response.status === 404) return { private: true };
    if (!response.ok) return {};
    const repo = await response.json();
    return { stars: repo.stargazers_count, private: repo.private };
  } catch {
    return {};
  }
};

export const monthLabel = (started) =>
  new Date(started + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

// Ranked by stars, most first. A private repository has no public count and ranks last.
export const projects = (await Promise.all(catalogue.map(async (project) => ({
  private: false,
  ...project,
  dates: kbProjects[project.slug]?.dates ?? monthLabel(project.started),
  status: kbProjects[project.slug]?.status ?? 'shipped',
  ...(await liveRepo(project)),
}))))
  .sort((a, b) => a.private - b.private || b.stars - a.stars);

export const usedIn = (skill) => projects.filter((project) => project.stack.includes(skill));
