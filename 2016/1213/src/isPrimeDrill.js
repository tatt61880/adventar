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
const logs = document.querySelector('.logs');
const updatedLogs = new Set();
const overall = { correct: 0, total: 0 };
const byType = {
  prime: { correct: 0, total: 0 },
  composite: { correct: 0, total: 0 },
};
let targetNum = 1213;

function showQuestion() {
  question.textContent = `「${targetNum}」は、`;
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
  const prime = isPrime(targetNum);
  const correct = answer === prime;
  const detail = prime ? 'is a prime number.' : `= ${primeFactorizationNotation(targetNum)}`;
  const result = `${correct ? '○' : '✕'}: ${targetNum} ${detail}\n`;
  const byAnswer = correct ? 'correct-results' : 'incorrect-results';
  const type = prime ? 'prime' : 'composite';
  for (const id of ['textarea-results', byAnswer, `${type}-results`]) addResult(id, result);
  score.textContent = `正答数 / 回答数 = ${recordAnswer(overall, correct)}`;
  document.getElementById(`${type}-score`).textContent = recordAnswer(byType[type], correct);
  showLatestResults();

  targetNum = nextNumber();
  showQuestion();
}

function answerWithArrowKey(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.defaultPrevented || event.isComposing || !window.getSelection().isCollapsed) return;
  // 履歴の切り替えやテキストの選択には通常の矢印キー操作を残す。
  if (event.target !== document.body && event.target !== yes && event.target !== no) return;
  const rect = question.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;

  event.preventDefault();
  if (event.repeat) return;
  if (event.key === 'ArrowLeft') yes.click();
  else no.click();
}

for (const log of document.querySelectorAll('.drill textarea')) log.value = '';
showQuestion();
yes.addEventListener('click', () => judge(true));
no.addEventListener('click', () => judge(false));
document.querySelector('.answers').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') event.preventDefault();
});
document.addEventListener('keydown', answerWithArrowKey);
logs.addEventListener('change', showLatestResults);
logs.addEventListener('click', (event) => {
  // マウスで履歴を切り替えた後は、そのまま矢印キーで回答できるようにする。
  if (event.target.matches('input:not(:focus-visible)')) event.target.blur();
});
yes.disabled = false;
no.disabled = false;
