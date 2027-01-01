'use strict';

for (const area of document.querySelectorAll('.code-copy')) {
  const button = area.querySelector('button');
  // Ace が pre を置き換える前に、行番号などを含まない原文を取得する。
  const text = area.closest('.listing').querySelector('code').textContent;
  area.dataset.firstLine = text.split('\n', 1)[0];
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied!';
      button.classList.add('copied');
    } catch (error) {
      console.error(error);
      button.textContent = 'Failed';
      button.classList.remove('copied');
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = 'Copy';
      button.classList.remove('copied');
    }, 1000);
  });
  area.hidden = false;
}
