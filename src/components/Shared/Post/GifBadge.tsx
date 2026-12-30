interface GifBadgeProps {
  label: string;
}

const GifBadge = ({ label }: GifBadgeProps) => (
  <span
    aria-hidden
    className="pointer-events-none absolute bottom-2 left-2 z-sticky rounded-control bg-black/70 px-1.5 py-0.5 font-semibold text-white text-xs leading-none tracking-wide backdrop-blur-sm"
  >
    {label}
  </span>
);

export default GifBadge;
