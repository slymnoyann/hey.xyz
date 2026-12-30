interface DoubleCheckIconProps {
  className?: string;
}

/** Two ticks, "all of them", in the stroke of the icons beside it. */
export const DoubleCheckIcon = ({ className }: DoubleCheckIconProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={1.75}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m1.75 12.75 5 5 9-12" />
    <path d="m11.5 16.5 1.25 1.25 9.5-12" />
  </svg>
);
