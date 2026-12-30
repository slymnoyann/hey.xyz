interface PinIconFilledProps {
  className?: string;
}

export const PinIconFilled = ({ className }: PinIconFilledProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M16 3.75H8A1.25 1.25 0 0 0 6.75 5v5.05L4.3 13.4A1.25 1.25 0 0 0 5.3 15.5h5.45V21a1.25 1.25 0 1 0 2.5 0v-5.5H18.7a1.25 1.25 0 0 0 1-2.1L17.25 10.05V5A1.25 1.25 0 0 0 16 3.75Z" />
  </svg>
);
