// Copy buttons on code blocks. They stay hidden without this script.
for (const b of document.querySelectorAll('.copy')) {
  b.hidden = false;
  const label = b.textContent;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.parentElement.querySelector('code').innerText); b.textContent = 'Copied'; }
    catch { b.textContent = 'Press ⌘C'; getSelection().selectAllChildren(b.parentElement.querySelector('code')); }
    setTimeout(() => { b.textContent = label; }, 1500);
  });
}
