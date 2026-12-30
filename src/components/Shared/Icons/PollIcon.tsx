interface PollIconProps {
  className?: string;
}

/** Framed result bars; the bare text-lines glyph read as "align left". */
export const PollIcon = ({ className }: PollIconProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={1.5}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect height="16.5" rx="3" width="16.5" x="3.75" y="3.75" />
    <path d="M7.75 8.5h6M7.75 12h8.5M7.75 15.5h3.5" />
  </svg>
);
