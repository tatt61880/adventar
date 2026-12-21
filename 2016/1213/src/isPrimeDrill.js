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

function nextNumber() {
  const lastCards = [1, 3, 7, 9, 11, 13];
  const first = Math.floor(Math.random() * 13) + 1;
  const second = Math.floor(Math.random() * 14);
  const third = lastCards[Math.floor(Math.random() * lastCards.length)];
  return Number(`${first}${second}${third}`);
}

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
const mistakes = new Set();
const updatedLogs = new Set();
const overall = { correct: 0, total: 0 };
const byType = {
  prime: { correct: 0, total: 0 },
  composite: { correct: 0, total: 0 },
};
let targetNum = 1213;
let review = null;

function currentNumber() {
  return review ? review.numbers[review.total] : targetNum;
}

function showQuestion() {
  const num = currentNumber();
  const finished = num === undefined;
  question.textContent = finished ? '復習完了！' : `「${num}」は、`;
  answers.hidden = finished;
  progress.hidden = !review || finished;
  if (!review) return;
  if (!finished) progress.textContent = `復習 ${review.total + 1} / ${review.numbers.length}`;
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
  const numbers = [...missed];
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }
  reviewScore.textContent = '回答数 0問';
  document.getElementById('review-results').value = '';
  setReview({ numbers, correct: 0, total: 0, mistakes: [] });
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
  const num = currentNumber();
  if (num === undefined) return;
  const prime = isPrime(num);
  const correct = answer === prime;
  const detail = prime ? 'is a prime number.' : `= ${primeFactorizationNotation(num)}`;
  const result = `${correct ? '⭕' : '❌'}: ${num} ${detail}\n`;
  if (review) {
    addResult('review-results', result);
    reviewScore.textContent = `正答数 / 回答数 = ${recordAnswer(review, correct)}`;
    if (!correct) review.mistakes.push(num);
  } else {
    const byAnswer = correct ? 'correct-results' : 'incorrect-results';
    const type = prime ? 'prime' : 'composite';
    for (const id of ['textarea-results', byAnswer, `${type}-results`]) addResult(id, result);
    score.textContent = `正答数 / 回答数 = ${recordAnswer(overall, correct)}`;
    document.getElementById(`${type}-score`).textContent = recordAnswer(byType[type], correct);
    if (!correct) {
      mistakes.add(num);
      start.disabled = false;
      start.textContent = `不正解を復習（${mistakes.size}問）`;
    }
    targetNum = nextNumber();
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
  // WebKitではラベルのクリック処理後にラジオボタンへフォーカスが移る。
  // ラベルを押したときだけフォーカスを外し、キーボードでの履歴切り替えは妨げない。
  const radio = event.target.control;
  if (radio?.type === 'radio' && event.detail > 0) setTimeout(() => radio.blur(), 0);
});
start.addEventListener('click', () => startReview(mistakes));
retry.addEventListener('click', () => startReview(review.mistakes));
document.getElementById('end-review').addEventListener('click', () => setReview(null));
yes.disabled = false;
no.disabled = false;
