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
const [liveUser, liveOwnedRepos, liveNpmLatest, liveNpmDownloads] = await Promise.all([
  fetchJson('https://api.github.com/users/SrivarsanK', headers),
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
const liveTotalStars = liveReposArr
  ? liveReposArr.reduce((sum, repo) => sum + Number(repo.stargazers_count || 0), 0)
  : null;
const liveNonForkStars = liveReposArr
  ? liveReposArr.filter((r) => !r.fork).reduce((sum, repo) => sum + Number(repo.stargazers_count || 0), 0)
  : null;
const liveForkStars = liveReposArr
  ? liveReposArr.filter((r) => r.fork).reduce((sum, repo) => sum + Number(repo.stargazers_count || 0), 0)
  : null;

export const education = {
  institution: kbSync.identity?.education?.institution ?? 'SRM Institute of Science & Technology (Ramapuram)',
  degree: kbSync.identity?.education?.degree ?? 'B.Tech Artificial Intelligence',
  graduation: kbSync.identity?.education?.graduation ?? 'Class of 2028',
  cgpa: kbSync.identity?.education?.cgpa ?? '9.19/10',
};

export const kbMetrics = {
  publicRepos: liveUser?.public_repos ?? kbSync.identity?.metrics?.publicRepos ?? 61,
  followers: liveUser?.followers ?? kbSync.identity?.metrics?.followers ?? 51,
  totalStars: liveTotalStars ?? kbSync.identity?.metrics?.totalStars ?? 626,
  nonForkStars: liveNonForkStars ?? kbSync.identity?.metrics?.nonForkStars ?? 408,
  forkStars: liveForkStars ?? kbSync.identity?.metrics?.forkStars ?? 218,
  glideStars: liveGlide?.stargazers_count ?? kbSync.identity?.metrics?.glideStars ?? 232,
  glideForks: liveGlide?.forks_count ?? kbSync.identity?.metrics?.glideForks ?? 12,
  glideNpmDownloads: liveNpmTotal ?? kbSync.identity?.metrics?.glideNpmDownloads ?? 2921,
  dscBotStars: liveBot?.stargazers_count ?? kbSync.identity?.metrics?.dscBotStars ?? 168,
};

export const awards = kbSync.achievements ?? [];
export const leadership = kbSync.leadership ?? [];

export const profile = {
  name: 'Srivarsan K',
  github: kbSync.identity?.links?.github ?? 'https://github.com/SrivarsanK',
  linkedin: kbSync.identity?.links?.linkedin ?? 'https://www.linkedin.com/in/ksrivarsan/',
  x: kbSync.identity?.links?.x ?? 'https://x.com/KSrivarsan',
  buyMeACoffee: kbSync.identity?.links?.buyMeACoffee ?? 'https://buymeacoffee.com/srivarsank',
  email: 'srivarsankannan@gmail.com',
  title: 'AI, Systems & Full-Stack Developer',
  description: `Srivarsan K is an open-source AI, systems, and full-stack developer studying B.Tech AI (CGPA ${education.cgpa}) at SRMIST Chennai. Creator of Glide (${kbMetrics.glideStars}★, ${fmtNum(kbMetrics.glideNpmDownloads)}+ npm). Builds in TypeScript, Python, C and Rust.`,
  born: '2006-09-09',
  course: education.degree,
  cgpa: education.cgpa,
  batch: [2024, 2028],
};

// Age and year of study are worked out at build time; the site rebuilds every six hours, so both stay current.
export const ageOn = (date) => {
  const born = new Date(profile.born);
  const hadBirthday = date.getUTCMonth() > born.getUTCMonth() || (date.getUTCMonth() === born.getUTCMonth() && date.getUTCDate() >= born.getUTCDate());
  return date.getUTCFullYear() - born.getUTCFullYear() - (hadBirthday ? 0 : 1);
};
// The academic year turns over in July.
export const yearOfStudy = (date) => date.getUTCFullYear() - profile.batch[0] + (date.getUTCMonth() >= 6 ? 1 : 0);
export const studyLabel = (date) => {
  const year = yearOfStudy(date);
  return year > 4 ? 'Graduated ' + profile.batch[1] : ['1st', '2nd', '3rd', '4th'][year - 1] + ' year';
};

// Self-check on every build: dates on either side of each boundary.
for (const [got, want] of [
  [ageOn(new Date('2026-09-08T12:00Z')), 19], [ageOn(new Date('2026-09-09T12:00Z')), 20],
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
const catalogue = [
  {
    slug: 'glide',
    stars: kbMetrics.glideStars,
    npmDownloads: kbMetrics.glideNpmDownloads,
    npmUrl: glideKb.npmUrl ?? 'https://www.npmjs.com/package/@srivarsank/glide',
    shot: 'The Glide editor open on a test site, with the layers tree, a live canvas and the properties panel',
    name: 'Glide',
    category: 'Local-first visual code editor',
    summary: `Local-first visual editor (${glideVersion}, ${glideNpm}+ npm) for React, Next.js, Vue, Svelte, Astro, and HTML with syntax-preserving AST write-back and 18 stdio MCP tools.`,
    repository: glideKb.repoUrl ?? 'https://github.com/SrivarsanK/Glide',
    live: glideKb.liveUrl ?? 'https://www.glidesrc.com/',
    started: '2026-06',
    context: `Open source · ${glideVersion} · ${glideNpm}+ npm`,
    stack: ['TypeScript', 'Node.js', 'Vite', 'React', 'Vue', 'Svelte', 'Astro', 'MCP', 'Babel', 'Recast'],
    sections: [
      ['What it does', `Glide (${glideVersion}, Apache-2.0, ${glideNpm}+ npm downloads via @srivarsank/glide) lets developers select and edit elements directly on their running Vite dev server. Changing colours, spacing, text, or layout writes atomic diffs straight into source code so every visual tweak lands as a clean Git diff - no cloud sync and no separate design file. Live docs and showcase: glidesrc.com (100/100 SEO/GEO).`],
      ['How it works', 'A dev-only Vite plugin (glideSourceStamping) stamps elements with file, line, and column coordinates and serves the canvas at /__glide/ on 127.0.0.1 for origin isolation. A serialized transaction server verifies SHA-256 stale-file digests and splices only the edited token via Babel, Recast, and PostCSS AST/CST writers while preserving comments, formatting, and Tailwind responsive/state variants.'],
      ['Framework support, AI agents & verification', 'Glide supports React, Next.js, Vue SFCs, Svelte, Astro, and plain HTML. It ships a zero-SDK 18-tool stdio MCP server plus 3 bundled coding-agent skills for Claude Code, Cursor, Antigravity, and Codex, backed by 79 Vitest suites (909 passing tests) and indexed in XERJ Corpus Hub.'],
    ],
  },
  {
    slug: 'discordbot',
    stars: kbProjects.discordbot?.stars ?? 164,
    shot: 'The bot’s landing page, “Power up your server”, with cards for music, LeetCode sync, anti-nuke and server stats',
    name: 'DSC Discord Bot',
    category: 'Community automation & 2FA LeetCode verifier',
    summary: 'Production Discord bot and web dashboard for DSC SRMIST Ramapuram with 2-factor Tesseract.js OCR + LeetCode API verification and Lavalink audio.',
    repository: kbProjects.discordbot?.repoUrl ?? 'https://github.com/SrivarsanK/discordbot',
    live: kbProjects.discordbot?.liveUrl ?? 'https://bot.developerstudents.club',
    started: '2026-06',
    context: 'Developer Students Club · Production',
    stack: ['JavaScript', 'Node.js', 'discord.js', 'Drizzle ORM', 'PostgreSQL', 'Tesseract.js'],
    sections: [
      ['What it does', 'Built as Technical Lead for the Developer Students Club at SRMIST Ramapuram (142+ commits). It covers anti-nuke protection, auto-moderation, levelling, custom profiles, and Lavalink music, and server admins configure everything from the live web dashboard at bot.developerstudents.club.'],
      ['LeetCode verification', 'Members link their LeetCode account with a one-time token placed in their profile. Each solve they submit passes two checks: Tesseract.js reads a round code from the screenshot, and the LeetCode API confirms an accepted submission within 24 hours. Points feed weekly and monthly club leaderboards.'],
      ['How it’s built', 'Written in JavaScript on Node.js with Express and discord.js, backed by Drizzle ORM on PostgreSQL behind the dashboard.'],
    ],
  },
  {
    slug: 'pranrakshak',
    stars: kbProjects.pranrakshak?.stars ?? 1,
    shot: 'PranRakshak’s offline Mine Control Portal showing a 3-node bench tunnel map, 0.72 m/s airflow, 12 ppm peak gas, and live node readings',
    name: 'PranRakshak',
    category: 'Offline mine gas-leak digital twin',
    summary: 'Wall-mounted offline mine gas-leak pinpointing platform uniting 10 Hz ISO C11 ESP32-C3 BLE Mesh nodes, a 1D-FVM physics solver (0.130 m error), and a SHA-256 SQLite WAL blackbox.',
    repository: kbProjects.pranrakshak?.repoUrl ?? 'https://github.com/SrivarsanK/PranRakshak',
    eventUrl: 'https://www.vishwakarma-awards.org/',
    started: '2026-10',
    context: 'Vishwakarma Awards 2026-27 · Stage 3 (Ongoing)',
    stack: ['C / C++', 'Python', 'FastAPI', 'SQLite', 'ESP32-C3', 'BLE Mesh'],
    sections: [
      ['What it does', 'PranRakshak is an active wall-mounted, zero-cloud mine gas-leak pinpointing platform and digital twin built by Team Codemium (VK26-IITH-SM-0275). Currently in ongoing Stage 3 (Functional Prototype) development (Oct 2026 - Present) for the Vishwakarma Awards 2026-27 organized by Maker Bhavan Foundation and IIT Hyderabad.'],
      ['Embedded firmware & physics twin', 'Portable ISO C11 10 Hz DSP firmware runs on ESP32-C3 wall nodes and transmits compact 11-byte unsegmented BLE Mesh PDUs to an offline gateway. A Python 1D-FVM Taylor-ADE MAP solver pinpoints leak positions with a 0.130 m median error across 25/25 Monte Carlo runs and 100% rejection of transient 3-second puffs.'],
      ['Offline portal & verification', 'All telemetry and incidents log to a tamper-evident SHA-256 SQLite WAL blackbox surfaced through a 140.95 KiB zero-cloud 5-page Mine Control Portal (2D/2.5D tunnel maps, fault checks, and LIVE BLE Hardware Lock), verified by 43/43 passing pytest tests.'],
    ],
  },
  {
    slug: 'ridesuraksha',
    stars: kbProjects.ridesuraksha?.stars ?? 7,
    shot: 'RideSuraksha’s landing page with the headline “Shield the driven” and a payout velocity of 0.14 seconds',
    name: 'RideSuraksha',
    category: 'Parametric gig-worker income insurance',
    summary: 'Parametric income insurance PWA that pays gig delivery workers automatically via UPI when severe weather or disruptions halt work.',
    repository: kbProjects.ridesuraksha?.repoUrl ?? 'https://github.com/SrivarsanK/RideSuraksha',
    live: kbProjects.ridesuraksha?.liveUrl ?? 'https://ridesuraksha.vercel.app/',
    eventUrl: 'https://www.guidewire.com/resources/blog/developers/guidewire-devtrails-turns-a-university-hackathon-into-a-real-world-build',
    started: '2026-03',
    context: 'Guidewire DEVTrails 2026 · Semi-Finalist',
    stack: ['Next.js', 'TypeScript', 'React', 'FastAPI', 'Python', 'XGBoost', 'Convex', 'Docker', 'Tailwind CSS'],
    sections: [
      ['What it does', 'RideSuraksha is a parametric income insurance PWA for India’s gig delivery workers. When a verified disruption such as heavy rain, severe pollution, or a curfew stops deliveries, the payout triggers automatically to the worker’s UPI account - no claim form and no adjuster.'],
      ['How it works', 'Workers pay a weekly premium priced by XGBoost zone risk models adjusted with live weather forecasts. Automated anti-fraud checks cross-verify GPS traces, accelerometer telemetry, nearby worker readings, and historical patterns before releasing funds.'],
      ['Recognition', 'Semi-Finalist at Guidewire DEVTrails 2026 (103 commits), built end-to-end across Next.js, FastAPI, XGBoost, Convex, and Docker.'],
    ],
  },
  {
    slug: 'nexus-solo',
    stars: kbProjects['nexus-solo']?.stars ?? 6,
    shot: 'Nexus Solo’s landing page: “Your AI command center for creators”',
    name: 'Nexus Solo',
    category: 'Multi-agent AI creator command center',
    summary: 'Five coordinated LangGraph AI agents with Creator DNA voice-matching across 10 Indian languages on AWS.',
    repository: kbProjects['nexus-solo']?.repoUrl ?? 'https://github.com/SrivarsanK/aws_a4b',
    eventUrl: 'https://hack2skill.com/event/ai-for-bharat',
    started: '2026-02',
    context: 'AWS AI for Bharat 2026 · Semi-Finalist',
    stack: ['Python', 'TypeScript', 'Node.js', 'LangGraph', 'PostgreSQL', 'Redis', 'Docker', 'AWS'],
    sections: [
      ['What it does', 'Nexus Solo is a multi-agent AI command center for solo creators. Five specialized agents handle content drafting, trend intelligence, crisis monitoring, brand deals, and analytics.'],
      ['How it works', 'Agents coordinate over a LangGraph graph state and message bus backed by PostgreSQL, Redis, Docker, and AWS. The Creator DNA engine analyses a creator’s post history to match voice and platform cadence.'],
      ['Recognition & languages', 'Semi-Finalist at the AWS AI for Bharat Hackathon 2026, supporting 10 Indian languages across regional and global creator platforms.'],
    ],
  },
  {
    slug: 'yara',
    stars: kbProjects.yara?.stars ?? 4,
    shot: 'YARA’s map of Chennai buses with route chips above it and a nearest-stop list with arrival times beside it',
    name: 'YARA',
    category: 'Real-time public transit intelligence',
    summary: 'Offline-tolerant transit platform streaming FastAPI/MQTT/SSE telemetry with Kalman filtering verified over 60 s GPS dropouts on Chennai MTC GTFS data.',
    repository: kbProjects.yara?.repoUrl ?? 'https://github.com/SrivarsanK/SIH-inthack-2026',
    secondaryUrl: 'https://github.com/SrivarsanK/YARA-mobile',
    secondaryLabel: 'Mobile app source',
    started: '2026-08',
    context: 'Smart India Hackathon 2026',
    stack: ['Python', 'FastAPI', 'Astro', 'React', 'React Native', 'TypeScript', 'MQTT', 'Kalman Filter', 'Docker'],
    sections: [
      ['What it does', 'When a bus runs late on its outbound route, passengers waiting at the terminal for the return trip get no reliable information. YARA links consecutive trips so the return ETA compounds the outbound leg, terminal halt, and return leg alongside live occupancy bands.'],
      ['How it works', 'A Python simulator streams multi-bus telemetry over MQTT/SSE and injects delays, GPS dropouts, and crowding. A Kalman filter smooths vehicle state through blackouts, while a FastAPI engine computes compound ETAs for an Astro/React web dashboard and a React Native commuter app.'],
      ['Verification & scale', 'Built for Smart India Hackathon 2026 (160 commits across a 5-person team). The Kalman filter verification suite passes all edge-case checks, including 60-second continuous GPS dropouts on Chennai MTC GTFS routes.'],
    ],
  },
  {
    slug: 'urjabandhu',
    stars: kbProjects.urjabandhu?.stars ?? 6,
    shot: 'UrjaBandhu’s landing page, “Smarter energy decisions”, with a question box for electricity advice',
    name: 'UrjaBandhu',
    category: 'AI electricity optimization & NILM',
    summary: 'Electricity bill optimizer combining Time Series Foundation Models, OCR appliance detection, and Non-Intrusive Load Monitoring (NILM).',
    repository: kbProjects.urjabandhu?.repoUrl ?? 'https://github.com/SrivarsanK/UrjaBandhu',
    live: kbProjects.urjabandhu?.liveUrl ?? 'https://urjabandhu.vercel.app',
    eventUrl: 'https://cni.iisc.ac.in/hackathons/gen-AI-2025/',
    started: '2025-08',
    context: 'IndiaAI Impact Gen-AI 2025 · 16th Place (CNI, IISc Bangalore)',
    stack: ['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'Python', 'Tesseract.js', 'XGBoost', 'Tailwind CSS'],
    sections: [
      ['What it does', 'UrjaBandhu helps households cut electricity bills by forecasting consumption, disaggregating usage by appliance, and delivering plain-language energy advice across multiple Indian languages.'],
      ['How it works', 'Non-intrusive load monitoring (NILM) splits aggregate meter readings into per-appliance loads, Time Series Foundation Models and forecasting pipelines project monthly bills, and OCR reads appliance rating labels from photos to estimate power draw.'],
      ['Recognition', 'Placed 16th in the Final Round at the IndiaAI Impact Gen-AI Hackathon 2025 hosted by the Centre for Networked Intelligence (CNI), IISc Bangalore in partnership with IBM Research India.'],
    ],
  },
  {
    slug: 'mindbridge',
    stars: kbProjects.mindbridge?.stars ?? 8,
    shot: 'MindBridge’s landing page, “Your recovery journey starts here”, with its privacy commitments',
    name: 'MindBridge',
    category: 'Privacy-first mental wellness platform',
    summary: 'Privacy-first mental wellness companion for students with mood tracking, crisis escalation, and encrypted peer support.',
    repository: kbProjects.mindbridge?.repoUrl ?? 'https://github.com/SrivarsanK/MindBridge',
    live: kbProjects.mindbridge?.liveUrl ?? 'https://hackelite-mindbridge.vercel.app',
    started: '2025-10',
    context: 'Student wellbeing · Deployed on Vercel',
    stack: ['Next.js', 'React', 'TypeScript', 'Convex', 'Clerk', 'Tailwind CSS'],
    sections: [
      ['What it does', 'MindBridge is a privacy-first mental health support platform for students combining an AI companion with mood tracking, dream analysis, and anonymous peer matching.'],
      ['Safety & privacy', 'Conversations run through layered crisis detection that escalates when someone needs human support, while peer chats stay end-to-end encrypted.'],
      ['Language support', 'The interface supports six Indian languages and runs in production on Vercel with Next.js, TypeScript, Tailwind CSS, and Clerk authentication.'],
    ],
  },
  {
    slug: 'blindspot',
    stars: kbProjects.blindspot?.stars ?? 2,
    shot: 'Blindspot’s live monitor flagging a high-severity pass-through case, with the transaction network beside it',
    name: 'Blindspot',
    category: 'Money-mule fraud detection',
    summary: 'A Rust and React console that flags money-mule networks in real-time payment streams.',
    repository: kbProjects.blindspot?.repoUrl ?? 'https://github.com/SrivarsanK/synesis',
    started: '2026-10',
    context: 'Synesis Hackathon 2026',
    stack: ['Rust', 'React', 'TypeScript', 'SQLite', 'Cytoscape.js', 'Python'],
    sections: [
      ['What it does', 'Blindspot helps fraud analysts spot money-mule accounts in instant payment systems such as UPI by detecting funds that fan in from several accounts and fan out again within minutes.'],
      ['How it detects', 'The Rust engine keeps rolling in-memory windows for each account, flagging candidates when at least three distinct senders pay in within 15 minutes and at least 80% leaves within the next 10. Regular merchant settlement histories receive a 30-point risk reduction to keep ordinary sellers out of the queue.'],
      ['Scope', 'Every case carries reason codes and an interactive Cytoscape.js transaction graph to support analyst review without auto-freezing funds.'],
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
  ...project,
  dates: kbProjects[project.slug]?.dates ?? monthLabel(project.started),
  status: kbProjects[project.slug]?.status ?? 'shipped',
  private: false,
  ...(await liveRepo(project)),
}))))
  .sort((a, b) => a.private - b.private || b.stars - a.stars);

export const usedIn = (skill) => projects.filter((project) => project.stack.includes(skill));
