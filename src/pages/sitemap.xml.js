import { execFileSync } from 'node:child_process';
import { projects } from '../data/portfolio.js';

// Google only trusts lastmod when it matches real edits, so each date is the last commit to that page's own source.
// This needs full history (fetch-depth: 0 in CI). A page that isn't committed yet has no date.
const lastCommit = (...source) => {
  try {
    return execFileSync('git', ['log', '-1', '-s', '--format=%cI', ...source], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

export function GET({ site }) {
  const portrait = '/media/srivarsan-hero.webp';
  const pages = [
    ['/', portrait, lastCommit('--', 'src/pages/index.astro', 'src/data')],
    ['/about.html', portrait, lastCommit('--', 'src/pages/about.html.astro', 'src/data/kb-sync.json')],
    ...projects.map(({ slug }) => ['/projects/' + slug + '/', '/media/projects/' + slug + '.webp', lastCommit('-L', `/slug: '${slug}'/,/^  },/:src/data/portfolio.js`)]),
  ];
  const urls = pages.map(([path, image, modified]) => `<url><loc>${new URL(path, site).href}</loc>${modified && `<lastmod>${modified}</lastmod>`}<image:image><image:loc>${new URL(image, site).href}</image:loc></image:image></url>`);
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + urls.join('\n') + '\n</urlset>\n', {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
