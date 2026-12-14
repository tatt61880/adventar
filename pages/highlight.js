// 読み込み中やオフラインでも元の pre で本文を読めるようにする。
(async () => {
  const ace = await window.loadKuinAce?.();
  if (!ace) return;
  for (const code of document.querySelectorAll('code.kuin')) {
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
  }
})();
