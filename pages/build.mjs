import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';

hljs.registerLanguage('javascript', javascript);

const root = fileURLToPath(new URL('../', import.meta.url));
const site = 'https://tatt61880.github.io/adventar/';
const read = (path) => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n');
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function output(path) {
  const file = join(root, 'dist', path);
  mkdirSync(dirname(file), { recursive: true });
  return file;
}

function asset(path) {
  const data = readFileSync(join(root, path));
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
  const name = path.replace(/(\.\w+)$/, `.${hash}$1`);
  writeFileSync(output(name), data);
  return name;
}

const css = asset('pages/style.css');
const highlight = asset('pages/highlight.js');
const icon = '2016/1213/images/tatt61880.png';
const drill = '2016/1213/src/isPrimeDrill.js';
const drillScript = asset(drill);
const calendars = ['2016/kuin', '2017/kuin', '2016/1213', '2016/tekka'];
const titles = new Map([
  ['2016/1213/15', '素数大富豪用 素数判定ドリル'],
  ['2016/tekka/18', 'Tekkaでの活動と進捗忘年会'],
]);
// 作品名は README のソースへのリンクから取得する。
for (const [, title, path] of read('README.md').matchAll(/\[([^\]\n]+)\]\((\d{4}\/kuin\/src\/\w+\.kn)\)/g)) {
  if (!titles.has(path)) titles.set(path, title);
}

function page(path, title, content, { image = icon, code = false } = {}) {
  const base = path ? path.split('/').map(() => '..').join('/') : '.';
  const url = site + (path ? path + '/' : '');
  const name = escape(title);
  const html = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name} | Tatt</title>
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${name}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${path ? 'article' : 'website'}">
  <meta property="og:image" content="${site}${image}">
  <meta property="og:site_name" content="Tatt Advent Calendar">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="${base}/${icon}">
  <link rel="stylesheet" href="${base}/${css}">${code ? `
  <script defer src="https://tatt61880.github.io/kuin-web/src/ace-loader.js"></script>
  <script defer src="${base}/${highlight}"></script>` : ''}
</head>
<body>
  <header><div class="bar">
    <a href="${base}/"><img src="${base}/${icon}" width="44" height="44" alt="">Advent Calendar</a>
    <a href="https://tatt61880.github.io/">Tatt の作品一覧</a>
  </div></header>
  <main>${content}</main>
  <footer>Tatt（たっと） · <a href="https://github.com/tatt61880/adventar">GitHub</a> · <a href="https://x.com/tatt61880">X</a></footer>
</body>
</html>
`;
  writeFileSync(output(posix.join(path, 'index.html')), html);
}

function calendarInfo(dir) {
  const [year] = dir.split('/');
  const theme = read(dir + '/theme.dat').trim();
  const label = `${theme} Advent Calendar ${year}`;
  const files = readdirSync(join(root, dir));
  const url = files.includes('adventar_id.dat')
    ? `https://adventar.org/calendars/${read(dir + '/adventar_id.dat').trim()}`
    : null;
  return { dir, year, theme, label, files, url };
}

function listing({ dir, year, theme, label, files, url }) {
  const calendar = url ? `<a href="${url}">${label}</a>` : label;
  const days = files.filter((s) => /^day\d+$/.test(s)).map((s) => Number(s.slice(3))).sort((a, b) => a - b);
  if (theme === 'Kuin' && (days.length !== 25 || days.some((day, i) => day !== i + 1))) {
    throw new Error(`${dir} の記事が不足しています`);
  }
  const links = days.map((day) => {
    const path = `${dir}/${day}`;
    let image, source;
    const body = read(`${dir}/day${day}/index.html`)
      .replaceAll('http://tatt.ch/adventar/2016/1213/15/', '../../1213/15/')
      .replaceAll('http://www.adventar.org/', 'https://adventar.org/')
      .replace('../src/isPrimeDrill.js', '../src/' + posix.basename(drillScript))
      .replace(/<(\/?)h([12])>/g, (_, slash, level) => `<${slash}h${Number(level) + 1}>`)
      .replace(/###(\w+\.kn(?:\.txt|\.png)?)###/g, (_, name) => {
        if (name.endsWith('.png')) {
          image = `${dir}/output_images/${name}`;
          return `<figure><a href="../output_images/${name}"><img src="../output_images/${name}" alt="実行画面（${name}）"></a></figure>`;
        }
        const isCode = name.endsWith('.kn');
        const file = (isCode ? 'src/' : 'output_txt/') + name;
        if (isCode) source = dir + '/' + file;
        return block('../' + file, isCode ? name : '出力結果', read(dir + '/' + file), isCode ? 'kuin' : '');
      });
    const title = titles.get(source ?? path);
    if (!title || /###\w+\.kn(?:\.\w+)?###/.test(body)) throw new Error(`${path} の題名または埋め込みを確認してください`);
    const nav = `<nav aria-label="記事の移動">
      ${days.includes(day - 1) ? `<a rel="prev" href="../${day - 1}/">← 前の日</a>` : '<span></span>'}
      <a href="../../../#${theme === 'Kuin' ? 'kuin-' + year : 'other'}">目次</a>
      ${days.includes(day + 1) ? `<a rel="next" href="../${day + 1}/">次の日 →</a>` : '<span></span>'}
    </nav>`;
    page(path, `${title}｜${label}・${day}日目`, `
    ${nav}
    <article>
      <div class="date">${calendar} · ${day}日目</div>
      <h1>${escape(title)}</h1>
      ${body}
    </article>
    ${nav}`, { image, code: Boolean(source) });
    return `<li><a href="${path}/"><span>${theme === 'Kuin' ? String(day).padStart(2, '0') : theme}</span>${escape(title)}</a></li>`;
  });
  return links.join('\n');
}

function block(href, label, text, language = '') {
  let value = text ? escape(text) : '（空のファイル）';
  if (language === 'javascript') value = hljs.highlight(text, { language }).value;
  return `<div class="listing"><a href="${href}" download>${label} ↓</a><pre><code${language && text ? ` class="${language}"` : ''}>${value}</code></pre></div>`;
}

// 公開する素材だけをコピーし、PHPや記事の断片は含めない。
for (const dir of calendars) {
  for (const file of readdirSync(join(root, dir), { recursive: true })) {
    const path = file.split(/[\\/]/).join('/');
    if (/^(images|src|output_images|output_txt|zip)\/.+\.(png|kn|txt|js|zip)$/.test(path)) {
      copyFileSync(join(root, dir, path), output(dir + '/' + path));
    }
  }
}
const info = calendars.map(calendarInfo);
const [first, second, ...others] = info.map(listing);
const adventarLinks = info.filter(({ url }) => url).map(({ theme, url }) =>
  `<a href="${url}">${theme}<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 3H2v11h11V9M6 10l8-8M8 2h6v6"/></svg></a>`
);
page('', 'アドベントカレンダー', `
    <h1>Kuin Advent Calendar</h1>
    <div class="jump"><a href="#kuin-2016">2016年</a><a href="#kuin-2017">2017年</a><a href="#other">その他</a></div>
    <div class="years">
      <section id="kuin-2016"><h2>2016</h2><ol>${first}</ol></section>
      <section id="kuin-2017"><h2>2017</h2><ol>${second}</ol></section>
    </div>
    <section id="other"><h2>その他のカレンダー（2016年）</h2><ul>${others.join('\n')}</ul></section>
    <aside class="adventar"><h2>Adventar（2016年）</h2>${adventarLinks.join('')}</aside>`);
page('2016/1213/src', '素数判定ドリルのソースコード', `
    <a href="../15/">← 素数判定ドリルに戻る</a>
    <h1>素数判定ドリル</h1>
    ${block('./isPrimeDrill.js', 'isPrimeDrill.js', read(drill), 'javascript')}`);
