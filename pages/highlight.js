// 読み込み中やオフラインでも元の pre で本文を読めるようにする。
(async () => {
  const ace = await window.loadKuinAce?.();
  if (!ace) return;
  for (const code of document.querySelectorAll('code.kuin')) {
    const listing = code.closest('.listing');
    const wrap = listing.querySelector('.wrap-option input');
    const copyArea = listing.querySelector('.code-copy');
    const host = document.createElement('div');
    host.textContent = code.textContent;
    code.closest('pre').replaceWith(host);
    const editor = ace.edit(host);
    editor.setOptions({
      mode: 'ace/mode/kuin',
      theme: 'ace/theme/kuin',
      fontSize: 16,
      readOnly: true,
      showPrintMargin: false,
      highlightActiveLine: false,
      maxLines: Infinity,
    });
    // 折り返す前の表示桁数を使い、全角文字やタブ、行番号の幅も含めて Copy との重なりを判定する。
    const columns = editor.session.getScreenLastRowColumn(0);
    const { renderer } = editor;
    renderer.on('afterRender', () => {
      const width = Math.ceil(renderer.gutterWidth + columns * renderer.characterWidth);
      copyArea.style.setProperty('--first-line-width', `${width + 8}px`);
    });

    // Ace の読み込み前に変更された状態も引き継ぐ。
    const updateWrap = () => editor.session.setUseWrapMode(wrap.checked);
    updateWrap();
    wrap.addEventListener('change', updateWrap);
  }
})();
