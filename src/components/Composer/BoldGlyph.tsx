/**
 * Bold glyph sized to match Heroicons italic/strikethrough (`size-icon-md`, 18px)
 * with an optically heavier stroke so Bold visibly reads as bold next to I and S.
 */
const BoldGlyph = () => (
  <svg
    aria-hidden
    className="size-icon-md"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2.2}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <title>Bold</title>
    <path d="M7 4.25v15.5M7 4.25h5.5a3.625 3.625 0 0 1 0 7.25H7m0 0h6.25a4.125 4.125 0 0 1 0 8.25H7" />
  </svg>
);

export default BoldGlyph;
