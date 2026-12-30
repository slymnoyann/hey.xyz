interface PinIconOutlineProps {
  className?: string;
}

export const PinIconOutline = ({ className }: PinIconOutlineProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M16 4.75H8A.75.75 0 0 0 7.25 5.5v5.18L4.86 13.9A.75.75 0 0 0 5.45 15h5.3v5.25a.75.75 0 0 0 1.5 0V15h6.3a.75.75 0 0 0 .59-1.1L16.75 10.68V5.5A.75.75 0 0 0 16 4.75Z"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
    />
  </svg>
);
