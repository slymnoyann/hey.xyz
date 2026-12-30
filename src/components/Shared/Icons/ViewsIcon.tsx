interface ViewsIconProps {
  className?: string;
}

export const ViewsIcon = ({ className }: ViewsIconProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeWidth={1.5}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M4.75 20.25v-6.5M9.58 20.25V3.75M14.42 20.25v-8.5M19.25 20.25V7.75" />
  </svg>
);
