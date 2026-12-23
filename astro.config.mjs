import { defineConfig } from 'astro/config';
import { readFile, writeFile } from 'node:fs/promises';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  site: process.env.PUBLIC_SITE_URL,
  vite: { plugins: [tailwindcss()] },
  integrations: [{
    name: 'approved-content',
    hooks: {
      'astro:build:start': async () => {
        const mode = process.env.APPROVED_BUILD_MODE;
        const version = process.env.APPROVED_BUILD_VERSION;
        if (!version || !['production','fixture','local-sheet'].includes(mode)) throw new Error('Use npm run build for an approved snapshot');
        const marker = JSON.parse(await readFile('src/data/generated/build-mode.json','utf8'));
        if (marker.version !== version || marker.mode !== mode) throw new Error('Prepared snapshot version mismatch');
      },
      'astro:build:done': async ({dir}) => {
        if(['production','fixture','local-sheet'].includes(process.env.APPROVED_BUILD_MODE)) {
          await writeFile(new URL('content-version.json',dir),JSON.stringify({contentVersion:process.env.APPROVED_BUILD_VERSION,mode:process.env.APPROVED_BUILD_MODE}));
        }
      },
    },
  }],
});
