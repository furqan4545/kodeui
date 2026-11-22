/** The voice buttons' icons, drawn for KodeUI on a 24 px grid. */

export function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <rect x="9.2" y="3.4" width="5.6" height="10.2" rx="2.8" />
      <path d="M6.2 11.2a5.8 5.8 0 0 0 11.6 0" />
      <path d="M12 17v3.4M9.4 20.4h5.2" />
    </svg>
  );
}

export function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="7.3" y="7.3" width="9.4" height="9.4" rx="2.3" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M7.6 7.6l8.8 8.8M16.4 7.6l-8.8 8.8" />
    </svg>
  );
}
