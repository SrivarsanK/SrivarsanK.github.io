import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://srivarsank.github.io',
  output: 'static',
  // Astro 7 drops the space between inline elements on separate lines unless this is set.
  compressHTML: true,
  // Without a target the minifier writes (width<=700px), which Safari before 16.4 ignores.
  vite: { build: { cssTarget: 'safari16' } },
});
