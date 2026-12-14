(() => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'site-home-button';
  button.dataset.siteHome = '';
  button.setAttribute('aria-label', 'All games');
  button.innerHTML = `
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" fill="currentColor"/>
    </svg>
    <span class="site-home-label">All games</span>`;

  const dialog = document.createElement('dialog');
  dialog.className = 'site-home-dialog';
  dialog.setAttribute('aria-labelledby', 'site-home-title');
  dialog.innerHTML = `
    <h2 id="site-home-title">Leave this game?</h2>
    <p>Go back to the list of games?</p>
    <div class="site-home-actions">
      <button type="button" class="site-home-keep">Keep playing</button>
      <a class="site-home-go" href="../">All games</a>
    </div>`;

  const keep = dialog.querySelector('.site-home-keep');
  const open = () => {
    if (typeof dialog.showModal !== 'function') {
      window.location.href = '../';
      return;
    }
    dialog.showModal();
    keep.focus();
  };

  button.addEventListener('click', open);
  keep.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => button.focus());
  document.body.append(button, dialog);
})();
