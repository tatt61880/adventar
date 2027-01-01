import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';

import { descriptions } from './descriptions.mjs';

hljs.registerLanguage('javascript', javascript);

const root = fileURLToPath(new URL('../', import.meta.url));
const site = 'https://tatt61880.github.io/adventar/';
const siteOrigin = new URL(site).origin;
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
const breadcrumbsCss = asset('pages/breadcrumbs.css');
const breadcrumbsScript = asset('pages/breadcrumbs.js');
const copy = asset('pages/copy.js');
const highlight = asset('pages/highlight.js');
const icons = asset('pages/icons.js');
const version = asset('pages/version.js');
const icon = '2016/1213/images/tatt61880.png';
const xLogo = asset('pages/images/social/x.svg');
const blueskyLogo = asset('pages/images/social/bluesky.svg');
const githubLogo = asset('pages/images/social/github.svg');
const drill = '2016/1213/src/isPrimeDrill.js';
const drillScript = asset(drill);
const calendarTitle = 'アドベントカレンダー';
const drillTitle = '素数判定ドリル';
const shortTitles = new Map([
  ['2016/1213/15', drillTitle],
  ['2016/kuin/19', 'シェルピンスキーカーペット'],
  ['2016/kuin/20', 'パラリンピックのエンブレム'],
  ['2017/kuin/5', 'イージー碁 Ranka'],
]);
const calendars = ['2016/1213', '2016/tekka', '2016/kuin', '2017/kuin'];
const titles = new Map([
  ['2016/1213/15', '素数大富豪用 素数判定ドリル'],
  ['2016/tekka/18', 'Tekkaでの活動と進捗忘年会'],
]);
// 作品名は README のソースへのリンクから取得する。
for (const [, title, path] of read('README.md').matchAll(/\[([^\]\n]+)\]\((\d{4}\/kuin\/src\/\w+\.kn)\)/g)) {
  if (!titles.has(path)) titles.set(path, title);
}

function newTab(url, label, me = false) {
  const linkIcon =
    '<svg role="img" aria-label="（別タブで開く）" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 3H2v11h11V9M6 10l8-8M8 2h6v6"/></svg>';
  return `<a href="${url}" target="_blank" rel="${me ? 'me ' : ''}noopener noreferrer">${label}<span class="new-tab-icon">${linkIcon}</span></a>`;
}

function breadcrumbs(base, current, parent) {
  const items = ['<a href="https://tatt61880.github.io/">トップ</a>'];
  if (base !== '.') items.push(`<a href="${base}/">${calendarTitle}</a>`);
  if (parent) items.push(`<a href="${parent.href}">${escape(parent.title)}</a>`);
  items.push(`<span aria-current="page">${escape(current)}</span>`);
  return `<nav class="breadcrumbs" aria-label="パンくず">
      <ol>
        ${items.map((item) => `<li>${item}</li>`).join('\n        ')}
      </ol>
    </nav>`;
}

function playCalendar(day) {
  const label = `${day}日目の小窓を開くアニメーションを再生`;
  return `<button type="button" class="calendar-icon" data-day="${day}" aria-label="${label}" title="${label}" aria-haspopup="dialog" disabled>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2L14 8L4 14Z"/></svg>
      </button>`;
}

function page(path, title, content, { image = icon, language, current = title, parent } = {}) {
  const base = path
    ? path
        .split('/')
        .map(() => '..')
        .join('/')
    : '.';
  function account(href, logo, service, label) {
    const image = `<img src="${base}/${logo}" alt="${service}" title="${service}">`;
    return newTab(href, `${image}<span>${label}</span>`, true);
  }

  const logo = `<img src="${base}/${icon}" width="40" height="40" alt="">`;
  const headerIcon = path
    ? `<a href="${base}/" aria-label="アドベントカレンダーの目次に戻る">${logo}</a>`
    : `<button type="button" class="calendar-icon" data-day="25" aria-label="カレンダーの小窓を開くアニメーションを再生" aria-haspopup="dialog" disabled>
        ${logo}
      </button>`;
  const url = site + (path ? path + '/' : '');
  const name = escape(title);
  if (!descriptions[path]) throw new Error(`${url} の説明文がありません`);
  const description = escape(descriptions[path]);
  const html = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name} | Tatt</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${name}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${path ? 'article' : 'website'}">
  <meta property="og:image" content="${site}${image}">
  <meta property="og:site_name" content="Tatt Advent Calendar">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="${base}/${icon}">
  <link rel="apple-touch-icon" sizes="192x192" href="${base}/${icon}">
  <script defer src="${base}/${icons}"></script>
  <script defer src="${base}/${version}"></script>
  <link rel="stylesheet" href="${base}/${breadcrumbsCss}">${
    path
      ? `
  <script defer src="${base}/${breadcrumbsScript}"></script>`
      : ''
  }
  <link rel="stylesheet" href="${base}/${css}">${
    language
      ? `
  <script defer src="${base}/${copy}"></script>`
      : ''
  }${
    language === 'kuin'
      ? `
  <script defer src="https://tatt61880.github.io/kuin-web/src/ace-loader.js"></script>
  <script defer src="${base}/${highlight}"></script>`
      : ''
  }
</head>
<body>
  <header><div class="bar">
    <div class="calendar-title">
      ${headerIcon}
      <a class="page-title">Advent Calendar</a>
    </div>
    <span id="version-info">LOCAL</span>
  </div></header>
  <script>
    const header = document.querySelector('header');
    const pageTitle = header.querySelector('.page-title');
    function updateHeader() {
      const scrolled = window.scrollY > 0;
      header.classList.toggle('is-scrolled', scrolled);
      pageTitle.toggleAttribute('href', scrolled);
    }
    updateHeader();
    window.addEventListener('scroll', updateHeader);
    window.addEventListener('pageshow', updateHeader);
    pageTitle.addEventListener('click', (event) => {
      if (!pageTitle.hasAttribute('href') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash) {
        const url = new URL(location.href);
        url.hash = '';
        history.replaceState(history.state, '', url);
      }
      window.scrollTo({ top: 0 });
    });

    // 文字の拡大でヘッダーが折り返されても、移動先が隠れないようにする。
    new ResizeObserver(([entry]) => {
      document.documentElement.style.scrollPaddingTop = entry.target.offsetHeight + 'px';
    }).observe(header);
  </script>
  <div id="contents">
    <main>
      ${breadcrumbs(base, current, parent)}${content}</main>
    <footer>
      <h2>このページの作者</h2>
      <div class="profile">
        <button type="button" class="profile-icon" aria-label="作者アイコンのイルミネーションを再生" disabled>
          <img src="${base}/${icon}" width="96" height="96" alt="">
        </button>
        <strong>Tatt<wbr>（たっと）</strong>
        <ul class="profile-links">
          <li>${account('https://x.com/tatt61880', xLogo, 'X (Twitter)', '@tatt61880')}</li>
          <li>${account('https://bsky.app/profile/tatt61880.bsky.social', blueskyLogo, 'Bluesky', '@tatt61880.<wbr>bsky.social')}</li>
          <li>
            ${account('https://github.com/tatt61880', githubLogo, 'GitHub', 'tatt61880')}
            ${newTab('https://github.com/tatt61880/adventar', '<span>tatt61880/<wbr>adventar</span>')}
          </li>
        </ul>
      </div>
    </footer>
  </div>
  <dialog class="icon-show" aria-label="アニメーション">
    <button type="button" aria-label="アニメーションを閉じる"><canvas aria-hidden="true"></canvas></button>
  </dialog>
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
  const url = files.includes('adventar_id.dat') ? `https://adventar.org/calendars/${read(dir + '/adventar_id.dat').trim()}` : null;
  const id = (dir === '2016/1213' ? 'prime' : dir.split('/')[1]) + '-' + year;
  const heading = url ? newTab(url, label) : label;
  return { dir, id, year, theme, label, files, heading };
}

function listing({ dir, id, theme, label, files, heading, year }) {
  const days = files
    .filter((s) => /^day\d+$/.test(s))
    .map((s) => Number(s.slice(3)))
    .sort((a, b) => a - b);
  if (theme === 'Kuin' && (days.length !== 25 || days.some((day, i) => day !== i + 1))) {
    throw new Error(`${dir} の記事が不足しています`);
  }
  const links = days.map((day) => {
    const path = `${dir}/${day}`;
    let image, source;
    const body = read(`${dir}/day${day}/index.html`)
      .replaceAll('http://tatt.ch/adventar/2016/1213/15/', '../../1213/15/')
      .replaceAll('http://www.adventar.org/', 'https://adventar.org/')
      .replace(/<!--[\s\S]*?-->|<a href="([^"]+)">([\s\S]*?)<\/a>/g, (html, href, label) => {
        if (!href) return html; // HTMLコメントはそのまま残す。
        const url = new URL(href, site);
        if (url.origin === siteOrigin || !['http:', 'https:'].includes(url.protocol)) return html;
        return newTab(href, label);
      })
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
    const nav = `<nav class="pagination" aria-label="記事の移動">
      ${days.includes(day - 1) ? `<a rel="prev" href="../${day - 1}/">← 前の日</a>` : '<span></span>'}
      <a href="../../../#${id}">目次</a>
      ${days.includes(day + 1) ? `<a rel="next" href="../${day + 1}/">次の日 →</a>` : '<span></span>'}
    </nav>`;
    // 両年にある同名の作品には年を添える。
    const current = title === '素数' ? `${title}（${year}年）` : (shortTitles.get(path) ?? title);
    page(
      path,
      `${title}｜${label}・${day}日目`,
      `
    ${nav}
    <article>
      ${playCalendar(day)}
      <div class="date">${heading} <span class="day">· ${day}日目</span></div>
      <h1>${escape(title)}</h1>
      ${body}
    </article>
    ${nav}`,
      { image, language: source ? 'kuin' : undefined, current },
    );
    return `<li value="${day}"><a href="${path}/"><span>${String(day).padStart(2, '0')}</span>${escape(title)}</a></li>`;
  });
  return `<section id="${id}"><h2${id === 'prime-2016' ? ' id="other"' : ''}>${heading}</h2><ol>${links.join('\n')}</ol></section>`;
}

function block(href, label, text, language = '') {
  let value = text ? escape(text) : '（空のファイル）';
  if (language === 'javascript') {
    // 折り返しても行番号がずれないよう、各行の先頭に番号用の要素を置く。
    value = hljs
      .highlight(text, { language })
      .value.split('\n')
      .map((line, i, lines) => {
        if (!line && i === lines.length - 1) return '';
        return `<span class="line-number" aria-hidden="true" data-line="${i + 1}"></span>${line}`;
      })
      .join('\n');
  }
  const checked = language === 'javascript' ? ' checked' : '';
  const wrap = text ? `<label class="wrap-option"><input type="checkbox" aria-label="${label}を折り返す"${checked}>折り返す</label>` : '';
  const button = text
    ? `<div class="code-copy" hidden>
          <button type="button" class="code-copy-button" title="${label}をコピー" aria-live="polite">Copy</button>
        </div>`
    : '';
  return `<div class="listing">
        <div class="listing-header">
          <a href="${href}" download>${label} ↓</a>
          ${wrap}
        </div>
        ${button}
        <pre><code${language && text ? ` class="${language}"` : ''}>${value}</code></pre>
      </div>`;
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
const jumps = info.map(({ id, theme, year }) => `<a href="#${id}">${theme} ${year}</a>`);
page(
  '',
  calendarTitle,
  `
    <h1>${calendarTitle}</h1>
    <div class="jump">${jumps.join('')}</div>
    <div class="calendars">${info.map(listing).join('\n')}</div>`,
);
page(
  '2016/1213/src',
  `${drillTitle}のソースコード`,
  `
    ${playCalendar(15)}
    <h1>${drillTitle}</h1>
    ${block('./isPrimeDrill.js', 'isPrimeDrill.js', read(drill), 'javascript')}`,
  {
    language: 'javascript',
    current: 'ソースコード',
    parent: { href: '../15/', title: drillTitle },
  },
);
