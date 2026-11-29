/* oxlint-disable no-await-in-loop -- Capture each state sequentially in an isolated browser page. */
import assert from 'node:assert/strict';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'playwright-core/lib/utilsBundle';

const control = process.argv.includes('--control');
const roots = ['out', control ? 'out' : 'dist'];
const samples = [
  'index.html',
  'archive/2.html',
  'byYear/2025.html',
  'category/本.html',
  '404.html',
];
const entries = (await readdir('out/entry', { recursive: true }))
  .filter((p) => p.endsWith('.html'))
  .toSorted();
for (const marker of ['class="jsx-', 'amzn-link', 'ogp-link']) {
  for (const name of entries) {
    const html = await readFile(join('out/entry', name), 'utf8');
    const body = html.split('<body>')[1].split('<script')[0];
    if (body.includes(marker)) {
      samples.push(`entry/${name.replaceAll('\\', '/')}`);
      break;
    }
  }
}
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--disable-gpu'],
});
const locale = Intl.getCanonicalLocales(process.env.TEST_LOCALE || 'ja-JP')[0];
const output = join('build/visual-comparison', control ? 'control' : '', locale);
await mkdir(output, { recursive: true });
const failures = [];
try {
  for (const width of [1280, 390]) {
    for (const [i, file] of [...new Set(samples)].entries()) {
      const results = [];
      for (const [j, root] of roots.entries()) {
        const page = await browser.newPage({
          viewport: { width, height: 800 },
          locale,
          reducedMotion: 'reduce',
        });
        page.on('pageerror', (error) =>
          failures.push([root, file, error.message]),
        );
        await page.route('**/*', async (route) => {
          const url = new URL(route.request().url());
          if (url.hostname !== 'blog.test') {
            if (route.request().resourceType() === 'image')
              return route.fulfill({
                contentType: 'image/svg+xml',
                body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="silver"/></svg>',
              });
            return route.abort();
          }
          const pathname =
            decodeURIComponent(url.pathname).slice(1) || 'index.html';
          const path = resolve(
            root,
            route.request().resourceType() === 'document' &&
              !pathname.endsWith('.html')
              ? `${pathname}.html`
              : pathname,
          );
          if (!path.startsWith(resolve(root) + sep)) return route.abort();
          const types = {
            '.html': 'text/html; charset=utf-8',
            '.js': 'text/javascript',
            '.css': 'text/css',
            '.json': 'application/json',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.svg': 'image/svg+xml',
          };
          try {
            await route.fulfill({
              body: await readFile(path),
              contentType: types[extname(path)] || 'application/octet-stream',
            });
          } catch {
            await route.fulfill({ status: 404, body: '' });
          }
        });
        await page.goto(
          'http://blog.test/' +
            (file === 'index.html' ? '' : file.replace(/\.html$/, ''))
              .split('/')
              .map(encodeURIComponent)
              .join('/'),
        );
        await page.waitForLoadState('networkidle');
        const captures = [];
        const geometry = [];
        const capture = async (label) => {
          await page.mouse.move(0, 0);
          await page.evaluate(async () => {
            await Promise.all(
              document
                .getAnimations()
                .filter(
                  (animation) =>
                    animation.effect?.getTiming().iterations !== Infinity,
                )
                .map((animation) => animation.finished.catch(() => {})),
            );
            await Promise.all(
              [...document.images]
                .filter(
                  (img) =>
                    img.getBoundingClientRect().top < innerHeight &&
                    img.getBoundingClientRect().bottom > 0,
                )
                .map((img) => img.decode().catch(() => {})),
            );
            await document.fonts.ready;
            await new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            );
          });
          geometry.push(
            await page
              .locator(
                file === '404.html'
                  ? 'h1,h2'
                  : 'header,main,footer,h1,h2,article,.post-teaser,.amzn-link,.ogp-link,.pagination',
              )
              .evaluateAll((nodes) =>
                nodes.map((node) => {
                  const {
                    x,
                    y,
                    width: elementWidth,
                    height,
                  } = node.getBoundingClientRect();
                  return [node.tagName, x, y + scrollY, elementWidth, height];
                }),
              ),
          );
          captures.push(
            await page.screenshot({
              path: join(
                output,
                `${width}-${i}-${label}-${j}.png`,
              ),
              animations: 'disabled',
            }),
          );
        };
        await capture('top');
        const footer = page.locator('footer').first();
        if (await footer.count()) {
          await footer.scrollIntoViewIfNeeded();
          await capture('footer');
        }
        const card = page.locator('.amzn-link,.ogp-link').first();
        if (await card.count()) {
          await card.scrollIntoViewIfNeeded();
          await capture('card');
        }
        const titles = () => page.locator('.post-teaser h2').allTextContents();
        const pages = [await titles()];
        if (file.startsWith('category/')) {
          await page.getByRole('button', { name: '次のページへ' }).click();
          await page.waitForFunction(
            (first) =>
              document.querySelector('.post-teaser h2').textContent !== first,
            pages[0][0],
          );
          pages.push(await titles());
          await capture('next');
          await page.getByRole('button', { name: '前のページへ' }).click();
          assert.deepEqual(await titles(), pages[0]);
        }
        results.push({ captures, pages, geometry });
        await page.close();
      }
      assert.deepEqual(results[0].pages, results[1].pages);
      assert.deepEqual(results[0].geometry, results[1].geometry, file);
      const counts = results[0].captures.map((buffer, k) => {
        const a = PNG.sync.read(buffer).data,
          b = PNG.sync.read(results[1].captures[k]).data;
        let diff = 0;
        for (let n = 0; n < a.length; n += 4)
          if (a.readUInt32BE(n) !== b.readUInt32BE(n)) diff++;
        return diff;
      });
      console.log(width, file, counts);
      if (counts.some(Boolean)) failures.push([width, file, counts]);
    }
  }
} finally {
  await browser.close();
}
await writeFile(
  join(output, 'differences.json'),
  JSON.stringify(failures, null, 2),
);
if (failures.length) process.exitCode = 1;
