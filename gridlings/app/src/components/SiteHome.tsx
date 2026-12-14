import { useEffect, useRef, useState } from 'react';

export function SiteHome() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [open]);

  return (
    <>
      <a
        className="site-home-button"
        data-site-home
        href="../"
        aria-label="All games"
        onClick={(event) => {
          if (!window.location.hash.startsWith('#/play/')) return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
          <path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" fill="currentColor" />
        </svg>
        <span className="site-home-label">All games</span>
      </a>
      <dialog
        ref={dialog}
        className="site-home-dialog"
        aria-labelledby="site-home-title"
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
      >
        <h2 id="site-home-title">Leave this game?</h2>
        <p>Your finished stages stay saved.</p>
        <div className="site-home-actions">
          <button type="button" className="site-home-keep" autoFocus onClick={() => dialog.current?.close()}>
            Keep playing
          </button>
          <a className="site-home-go" href="../">
            All games
          </a>
        </div>
      </dialog>
    </>
  );
}
