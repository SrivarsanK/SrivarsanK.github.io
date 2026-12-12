import { profile, projects, socials, awards, leadership, kbMetrics, education, ageOn, studyLabel } from '../data/portfolio.js';

// A plain-Markdown summary for AI agents (llmstxt.org), built from the same data as the pages so it never drifts from them.
export function GET({ site }) {
  const url = (path) => new URL(path, site).href;
  const now = new Date();
  const lines = [
    '# ' + profile.name,
    '',
    '> ' + profile.description,
    '',
    `${profile.name} is ${ageOn(now)} and studies ${profile.course} at ${education.institution} (${profile.batch.join('-')} batch, ${studyLabel(now)}, CGPA ${education.cgpa}). ${kbMetrics.totalStars}+ GitHub stars across ${kbMetrics.publicRepos} public repositories; creator of Glide (${kbMetrics.glideStars} stars, ${kbMetrics.glideNpmDownloads.toLocaleString('en-US')}+ npm downloads). Open to internships and open-source work.`,
    '',
    '## Projects',
    '',
    ...projects.map((p) => `- [${p.name}](${url('/projects/' + p.slug + '/')}) (${p.dates}): ${p.summary} ${p.context}. Stack: ${p.stack.join(', ')}.${p.live ? ' Live: ' + p.live + '.' : ''}${p.eventUrl ? ' Event: ' + p.eventUrl + '.' : ''}${p.private ? '' : ' Source: ' + p.repository}`),
    '',
    '## Recognition & Awards',
    '',
    ...awards.map((a) => `- **${a.result}** - ${a.event} (${a.organization}, ${a.year})${a.projectName ? ' · ' + a.projectName : ''}${a.eventUrl ? ' · Event: ' + a.eventUrl : ''}${a.url ? ' · Link: ' + a.url : ''}`),
    '',
    '## Leadership',
    '',
    ...leadership.map((l) => {
      const showPrev = l.previousRole && !l.impact?.toLowerCase().includes(l.previousRole.split('(')[0].trim().toLowerCase());
      return `- **${l.role}, ${l.organization}** (${l.dates}${showPrev ? `; previously ${l.previousRole}` : ''}): ${l.impact}`;
    }),
    '',
    '## Pages',
    '',
    `- [About](${url('/about.html')}): background, CGPA, verified awards, leadership, and internships`,
    `- [Home](${url('/')}): projects ranked by GitHub stars, skills, recognition, leadership, and contact form`,
    `- [Desktop OS Mode](${url('/desktop/')}): Rust/Dioxus WebAssembly desktop simulator`,
    '',
    '## Contact',
    '',
    ...socials.map(([label, href]) => `- [${label}](${href})`),
  ];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
