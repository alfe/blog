/* oxlint-disable no-await-in-loop -- Compare one document pair at a time to bound memory usage. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';

const roots = ['out', 'dist'];
// Next 版にのみ存在したページ。Astro 版では作らない (生成の都合や実体のない年によるもの)。
// - _feed.html: フィード生成を走らせる足がかりのページ。Astro は feed.xml / atom.xml / feed.json を直接出力する
// - byYear/2027, byYear/2028: Next 版はハードコードされた年一覧で空ページを作っていた。Astro 版は記事のある年だけを出す
const NEXT_ONLY_PAGES = ['_feed.html', 'byYear/2027.html', 'byYear/2028.html'];
// Astro 版で追加されたページ。Next 版のハードコードされた年一覧から漏れていた
const ASTRO_ONLY_PAGES = ['byYear/2024.html'];
const withoutPages = (paths, names) =>
  paths.filter((path) => !names.includes(path.replaceAll('\\', '/')));
const withoutLocs = (locs, names) => {
  // 出力ファイル名 (byYear/2027.html) をサイトマップの URL パス (/byYear/2027) に合わせて除く
  const paths = new Set(
    names.map((name) => `/${name.replaceAll('\\', '/').replace(/\.html$/, '')}`),
  );
  return locs.filter((loc) => !paths.has(new URL(loc).pathname));
};
const read = (root, file) => readFile(join(root, file), 'utf8');
const html = (root) =>
  readdir(root, { recursive: true }).then((paths) =>
    paths.filter((path) => path.endsWith('.html')).toSorted(),
  );
const [rawBaseline, rawTrial] = await Promise.all(roots.map(html));
const baseline = withoutPages(rawBaseline, NEXT_ONLY_PAGES);
const trial = withoutPages(rawTrial, ASTRO_ONLY_PAGES);
assert.deepEqual(trial, baseline, 'HTML paths differ');
function snapshot(source) {
  const result = { text: [], links: [], images: [], meta: [], schema: [] };
  function walk(node, inHead = false) {
    const name = node.tagName,
      attrs = Object.fromEntries(
        (node.attrs ?? []).map((a) => [a.name, a.value]),
      );
    if (name === 'head') inHead = true;
    if (name === 'style' || name === 'noscript') return;
    if (name === 'script') {
      if (attrs.type === 'application/ld+json')
        result.schema.push(JSON.parse(node.childNodes[0].value));
      return;
    }
    if (name === 'meta' && (attrs.property || attrs.name))
      result.meta.push([attrs.property || attrs.name, attrs.content]);
    if (name === 'link' && ['canonical', 'alternate'].includes(attrs.rel))
      result.meta.push([attrs.rel, attrs.href]);
    if (name === 'title') result.meta.push(['title', node.childNodes[0].value]);
    if (name === 'a') result.links.push([attrs.href, attrs.rel, attrs.target]);
    if (name === 'img')
      result.images.push([attrs.src, attrs.alt, attrs.width, attrs.height]);
    if (!inHead && node.nodeName === '#text') result.text.push(node.value);
    for (const child of node.childNodes ?? []) walk(child, inHead);
  }
  walk(parse(source));
  result.text = result.text.join('').replace(/\s+/g, ' ').trim();
  result.meta.sort(([a], [b]) => a.localeCompare(b));
  return result;
}
for (const file of await readdir('public', {
  recursive: true,
  withFileTypes: true,
})) {
  if (
    !file.isFile() ||
    [
      'feed.xml',
      'atom.xml',
      'feed.json',
      'robots.txt',
      'sitemap.xml',
      'sitemap-0.xml',
    ].includes(file.name)
  )
    continue;
  const relative = join(file.parentPath, file.name).slice('public'.length + 1);
  const [a, b] = await Promise.all(
    roots.map((root) => readFile(join(root, relative))),
  );
  assert.ok(a.equals(b), relative);
}
const mismatches = new Map();
for (const path of baseline) {
  const [a, b] = await Promise.all(
    roots.map((root) => read(root, path).then(snapshot)),
  );
  for (const key of Object.keys(a)) {
    if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
    if (!mismatches.has(key)) mismatches.set(key, []);
    mismatches.get(key).push(path);
    if (mismatches.get(key).length === 1 && Array.isArray(a[key])) {
      const i = a[key].findIndex(
        (x, index) => JSON.stringify(x) !== JSON.stringify(b[key][index]),
      );
      console.log(key, path, i, a[key][i], b[key][i]);
    }
  }
}
for (const file of [
  'sitemap-0.xml',
  'sitemap.xml',
  'feed.xml',
  'atom.xml',
  'feed.json',
  'robots.txt',
  '_redirects',
]) {
  const normalize = (text) => {
    if (file.startsWith('sitemap'))
      return [...text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]).toSorted();
    if (file === 'robots.txt')
      return text
        .split(/\r?\n/)
        .filter((line) => line && !line.startsWith('#'));
    return text.replace(/<(lastBuildDate|updated)>[^<]*<\/\1>/, '').trim();
  };
  const [a, b] = await Promise.all(
    roots.map((root, side) =>
      read(root, file)
        .then(normalize)
        .then((list) =>
          file.startsWith('sitemap')
            ? withoutLocs(list, side === 0 ? NEXT_ONLY_PAGES : ASTRO_ONLY_PAGES)
            : list,
        ),
    ),
  );
  assert.deepEqual(b, a, file);
}
for (const [key, paths] of mismatches)
  console.log(key, paths.length, paths.slice(0, 3));
console.log(baseline.length, 'HTML pages compared');
if (mismatches.size) process.exitCode = 1;
