function isPrime(num) {
  if (num < 2) return false;
  for (let i = 2; i * i <= num; i++) {
    if (num % i === 0) return false;
  }
  return true;
}
// ↑素数かどうかを判定する関数はたったの7行です。ね、簡単でしょう？

function toSuperscript(num) {
  return String(num).replace(/\d/g, (digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digit]);
}

function primeFactorizationNotation(num) {
  const factors = [];
  for (let i = 2; i * i <= num; i++) {
    let count = 0;
    while (num % i === 0) {
      num /= i;
      count++;
    }
    if (count > 0) factors.push(count === 1 ? i : `${i}${toSuperscript(count)}`);
  }
  if (num > 1) factors.push(num);
  return factors.join(' × ');
}

const lastCards = [1, 3, 7, 9, 11, 13];
const suitNames = { s: 'スペード', h: 'ハート', d: 'ダイヤ', c: 'クラブ' };
const rankNames = ['JOKER', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

// 同じ数を別の3枚で作れるため、出題時の札をそのまま復習にも使う。
function deal(ranks) {
  const cards = [];
  for (const rank of ranks) {
    const choices = Object.keys(suitNames).filter(
      (suit) => !cards.some((card) => card.rank === rank && card.suit === suit),
    );
    const suit = rank === 0 ? '' : choices[Math.floor(Math.random() * choices.length)];
    cards.push({ rank, suit });
  }
  return { num: Number(ranks.join('')), cards };
}

function nextHand() {
  const first = Math.floor(Math.random() * 13) + 1;
  const second = Math.floor(Math.random() * 14);
  const third = lastCards[Math.floor(Math.random() * lastCards.length)];
  return deal([first, second, third]);
}

// ランクとスートは上の定数から選ぶ。マークと絵札の原画は記事内の SVG を参照する。
function playingCard({ rank, suit }) {
  const name = rank === 0 ? 'ジョーカー' : suitNames[suit] + 'の' + rankNames[rank];
  const turn = (art) => `<g transform="rotate(180 50 70)">${art}</g>`;
  const mark = (x, y, scale = 1) =>
    `<use href="#card-${suit}" transform="translate(${x} ${y}) scale(${scale})"/>`;
  const corner = rank === 0
    ? `<text x="10 10 10 10 10" y="17 31 45 59 73" text-anchor="middle" font-size="16" font-weight="bold">${rankNames[rank]}</text>`
    : `<g transform="translate(13 0)">
    <text y="24" text-anchor="middle" font-size="25" font-weight="bold" transform="scale(${rank === 10 ? 0.68 : 1} 1)">${rankNames[rank]}</text>
    ${mark(0, 37, 0.77)}</g>`;
  let face;
  if (rank === 0) {
    face = '<use href="#card-joker"/>';
  } else if (rank === 1) {
    face = mark(50, 70, 2.4);
  } else if (rank >= 11) {
    const direction = suit === 'c' || suit === 'd' ? 'translate(100 0) scale(-1 1)' : '';
    const cloth = { s: '#de263f', h: '#265fc1', d: '#147466', c: '#b62c40' };
    const portrait = `<use href="#card-${rankNames[rank]}" transform="${direction}" color="${cloth[suit]}"/>${mark(50, 63, 0.44)}`;
    face = portrait + turn(portrait);
  } else {
    const columns = rank < 4 ? [50] : [33, 67];
    const size = rank >= 9 ? 0.86 : 1;
    const rows = rank < 6 ? [22, 118] : rank < 9 ? [22, 70, 118] : [22, 54, 86, 118];
    face = columns.map((x) => rows.map((y) => mark(x, y, y > 70 ? -size : size)).join('')).join('');
    if ([3, 5, 9].includes(rank)) face += mark(50, 70, size);
    if (rank === 7 || rank === 8) face += mark(50, 46);
    if (rank === 8) face += mark(50, 94, -1);
    if (rank === 10) face += mark(50, 38, size) + mark(50, 102, -size);
  }
  const ink = suit === 'h' || suit === 'd' ? '#d51c36' : '#132035';
  return `<svg class="playing-card" data-rank="${rank}" data-suit="${suit}" role="img" aria-label="${name}"
    viewBox="0 0 100 140" fill="${ink}" font-family="Arial, sans-serif">
    ${corner}${turn(corner)}${face}</svg>`;
}

const cardRow = document.getElementById('playing-cards');
const question = document.getElementById('span-target-num');
const score = document.getElementById('span-results');
const yes = document.getElementById('button-yes');
const no = document.getElementById('button-no');
const answers = document.querySelector('.answers');
const logs = document.querySelector('.logs');
const practicePanel = document.getElementById('practice');
const reviewPanel = document.getElementById('review');
const progress = document.getElementById('review-progress');
const reviewScore = document.getElementById('review-score');
const start = document.getElementById('start-review');
const retry = document.getElementById('retry-review');
const mistakes = new Map();
const updatedLogs = new Set();
const overall = { correct: 0, total: 0 };
const byType = {
  prime: { correct: 0, total: 0 },
  composite: { correct: 0, total: 0 },
};
let practiceHand = deal([1, 2, 13]);
let review = null;

function currentHand() {
  return review ? review.hands[review.total] : practiceHand;
}

function showQuestion() {
  const hand = currentHand();
  const finished = hand === undefined;
  cardRow.hidden = finished;
  cardRow.innerHTML = finished ? '' : hand.cards.map(playingCard).join('');
  question.textContent = finished ? '復習完了！' : `「${hand.num}」は、`;
  answers.hidden = finished;
  progress.hidden = !review || finished;
  if (!review) return;
  if (!finished) progress.textContent = `復習 ${review.total + 1} / ${review.hands.length}`;
  retry.hidden = !finished || review.mistakes.length === 0;
  if (!retry.hidden) retry.textContent = `もう一度復習（${review.mistakes.length}問）`;
}

function setReview(session) {
  // 非表示になるボタンにフォーカスが残ると、直後の矢印キーで回答できない。
  document.querySelector('.review-button:focus')?.blur();
  review = session;
  practicePanel.hidden = review !== null;
  reviewPanel.hidden = review === null;
  showQuestion();
  document.querySelector('.question').scrollIntoView({ block: 'nearest' });
}

function startReview(missed) {
  const hands = [...missed];
  for (let i = hands.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [hands[i], hands[j]] = [hands[j], hands[i]];
  }
  reviewScore.textContent = '回答数 0問';
  document.getElementById('review-results').value = '';
  setReview({ hands, correct: 0, total: 0, mistakes: [] });
}

function addResult(id, result) {
  const log = document.getElementById(id);
  log.value = result + log.value;
  updatedLogs.add(log);
}

function showLatestResults() {
  // 非表示の欄は、表示方法を切り替えたときに先頭に戻す。
  for (const log of updatedLogs) {
    if (!log.offsetHeight) continue;
    log.scrollTop = 0;
    updatedLogs.delete(log);
  }
}

function recordAnswer(stats, correct) {
  stats.total++;
  if (correct) stats.correct++;
  const percent = Math.round((stats.correct * 10000) / stats.total) / 100;
  return `${stats.correct} / ${stats.total} = ${percent}%`;
}

function judge(answer) {
  const hand = currentHand();
  if (hand === undefined) return;
  const { num } = hand;
  const prime = isPrime(num);
  const correct = answer === prime;
  const detail = prime ? 'is a prime number.' : `= ${primeFactorizationNotation(num)}`;
  const result = `${correct ? '⭕' : '❌'}: ${num} ${detail}\n`;
  if (review) {
    addResult('review-results', result);
    reviewScore.textContent = `正答数 / 回答数 = ${recordAnswer(review, correct)}`;
    if (!correct) review.mistakes.push(hand);
  } else {
    const byAnswer = correct ? 'correct-results' : 'incorrect-results';
    const type = prime ? 'prime' : 'composite';
    for (const id of ['textarea-results', byAnswer, `${type}-results`]) addResult(id, result);
    score.textContent = `正答数 / 回答数 = ${recordAnswer(overall, correct)}`;
    document.getElementById(`${type}-score`).textContent = recordAnswer(byType[type], correct);
    if (!correct) {
      mistakes.set(num, hand);
      start.disabled = false;
      start.textContent = `不正解を復習（${mistakes.size}問）`;
    }
    practiceHand = nextHand();
  }
  showLatestResults();
  showQuestion();
}

function answerWithArrowKey(event) {
  if (answers.hidden || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.defaultPrevented || event.isComposing || !window.getSelection().isCollapsed) return;
  // 履歴の切り替えやテキストの選択には通常の矢印キー操作を残す。
  if (event.target !== document.body && event.target !== yes && event.target !== no) return;
  const rect = question.getBoundingClientRect();
  // 固定ヘッダーやピンチ拡大で問題が一部でも隠れているときは回答しない。
  const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  if (rect.top < Math.max(headerBottom, top) || rect.bottom > top + (viewport?.height ?? window.innerHeight)) return;
  if (rect.left < left || rect.right > left + (viewport?.width ?? window.innerWidth)) return;

  event.preventDefault();
  if (event.repeat) return;
  if (event.key === 'ArrowLeft') yes.click();
  else no.click();
}

for (const log of document.querySelectorAll('.drill textarea')) log.value = '';
showQuestion();
yes.addEventListener('click', () => judge(true));
no.addEventListener('click', () => judge(false));
answers.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') event.preventDefault();
});
document.addEventListener('keydown', answerWithArrowKey);
logs.addEventListener('change', showLatestResults);
document.querySelector('.drill').addEventListener('focusin', (event) => {
  const field = event.target;
  if (!field.matches('input:focus-visible, textarea:focus-visible')) return;
  // ラジオボタンは非表示なので、代わりにフォーカス枠が付くラベルを表示する。
  const target = field.type === 'radio' ? field.labels[0] : field;
  target.scrollIntoView({ block: 'nearest' });
});
logs.addEventListener('click', (event) => {
  const radio = event.target.control;
  if (radio?.type !== 'radio' || event.detail === 0) return;
  // ラベルからは選択だけを切り替え、矢印キーは引き続き回答に使えるようにする。
  event.preventDefault();
  radio.click();
});
start.addEventListener('click', () => startReview(mistakes.values()));
retry.addEventListener('click', () => startReview(review.mistakes));
document.getElementById('end-review').addEventListener('click', () => setReview(null));
yes.disabled = false;
no.disabled = false;
