/** A sheet of paper with its corner folded, drawn as one thread that runs on past the page. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true">
        <path d="M31 21H8a4 4 0 0 1-4-4V2h10l6 6v6a3 3 0 0 1-3 3H9" />
        <path d="M14 2v6h6" />
      </svg>
      PaperTrail
    </span>
  );
}
