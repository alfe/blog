import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

if (existsSync('.env.local')) loadEnvFile('.env.local');
const site = process.env.SITE_URL || 'https://blog.alfebelow.com';

export default defineConfig({
  site,
  outDir: './dist',
  // Netlify の clean URLs に合わせて /archive/2 のような URL を archive/2.html として書き出す
  build: { format: 'file' },
  integrations: [
    react({ babel: { plugins: ['styled-jsx/babel'] } }),
    {
      name: 'blog-static-files',
      hooks: {
        'astro:build:done': async ({ dir, pages }) => {
          const urls = pages
            .map(({ pathname }) => decodeURI(pathname).replace(/^\/|\/$/g, ''))
            .filter((path) => !path.startsWith('archive/') && path !== '404');
          const lastmod = new Date().toISOString();
          const xml = 'http://www.sitemaps.org/schemas/sitemap/0.9';
          const entries = urls.map((path) => {
            const url = (path ? `${site}/${path}` : site)
              .replaceAll('&', '&amp;')
              .replaceAll('<', '&lt;');
            return `<url><loc>${url}</loc><lastmod>${lastmod}</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>`;
          });
          await writeFile(
            new URL('sitemap-0.xml', dir),
            `<urlset xmlns="${xml}">${entries.join('\n')}</urlset>`,
          );
          await writeFile(
            new URL('sitemap.xml', dir),
            `<sitemapindex xmlns="${xml}"><sitemap><loc>${site}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
          );
          await writeFile(
            new URL('robots.txt', dir),
            `User-agent: *\nAllow: /\n\nHost: ${site}\nSitemap: ${site}/sitemap.xml\n`,
          );
        },
      },
    },
  ],
  vite: {
    resolve: {
      alias: {
        components: resolve('components'),
        lib: resolve('lib'),
      },
    },
  },
});
