import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const site = new URL('https://tatt61880.github.io/adventar/');
const files = new Set(readdirSync(dist, { recursive: true }).map((file) => file.replaceAll('\\', '/')));
const pages = new Map();
for (const file of files) {
  assert(!file.endsWith('.php'), file);
  if (file.endsWith('.html')) pages.set(file, readFileSync(new URL(file, dist), 'utf8'));
}

const articles = new Set();
for (const [file, html] of pages) {
  const url = new URL(file, site);
  const markup = html.replace(/<!--[\s\S]*?-->/g, '');
  const description = markup.match(/<meta name="description" content="([^"]+)">/)?.[1];
  assert(description?.trim(), file);
  assert.equal(markup.match(/<meta property="og:description" content="([^"]+)">/)?.[1], description, file);
  const trail = markup.match(/<nav class="breadcrumbs"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert(trail, file);
  const expected = [site.origin + '/'];
  if (file !== 'index.html') expected.push(site.href);
  if (file === '2016/1213/src/index.html') expected.push(site.href + '2016/1213/15/');
  const links = [...trail.matchAll(/href="([^"]+)"/g)].map(([, ref]) => new URL(ref, url).href);
  assert.deepEqual(links, expected, file);
  assert.match(trail, /<span aria-current="page">[^<]+<\/span><\/li>\s*<\/ol>/, file);

  for (const [, ref] of markup.matchAll(/<[a-z][^>]*?\s(?:href|src)="([^"]+)"/gi)) {
    const target = new URL(ref, url);
    if (!target.href.startsWith(site.href)) continue;
    const path = decodeURIComponent(target.pathname.slice(site.pathname.length)).replace(/(^|\/)$/, '$1index.html');
    assert(files.has(path), `${file} → ${ref}`);
    if (target.hash) {
      assert(pages.get(path)?.includes(`id="${target.hash.slice(1)}"`), `${file} → ${ref}`);
    }
    if (file === 'index.html' && /^\d{4}\/\w+\/\d+\/index\.html$/.test(path)) articles.add(path);
  }
}
assert.equal(articles.size, 52, '目次の記事数');
assert.equal(pages.size, 54, '目次・記事・素数判定ドリルのソースの合計');
console.log(`${pages.size} ページの内部リンクを確認しました。`);
