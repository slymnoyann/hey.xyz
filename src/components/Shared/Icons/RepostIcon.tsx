interface RepostIconProps {
  className?: string;
}

const REPOST_PATH =
  "M4.5 3.88l4.432 4.14-1.938 1.84L5.5 7.55V15c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.791-4-4V7.55L1.969 9.96.031 8.122 4.5 3.88zM19.5 20.12l-4.432-4.14 1.938-1.84L18.5 16.45V9c0-1.1-.896-2-2-2H11V5h5.5c2.209 0 4 1.791 4 4v6.45l2.531-2.41 1.938 1.84-4.432 4.14z";

export const RepostIcon = ({ className }: RepostIconProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d={REPOST_PATH} />
  </svg>
);
