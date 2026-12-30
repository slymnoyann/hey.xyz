import type { CSSProperties, ReactNode, SVGProps } from "react";

export const partOrigin = (origin: string): CSSProperties => ({
  transformBox: "view-box",
  transformOrigin: origin
});

type IconSvgProps = SVGProps<SVGSVGElement> & { children: ReactNode };

const IconSvg = ({ children, className }: IconSvgProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={1.5}
    style={{ overflow: "visible" }}
    viewBox="0 0 24 24"
  >
    {children}
  </svg>
);

export default IconSvg;
