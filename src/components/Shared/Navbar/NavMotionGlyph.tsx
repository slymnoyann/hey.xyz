import type { CSSProperties, SVGProps } from "react";
import BellIcon from "@/components/icons/animated/BellIcon";
import GearIcon from "@/components/icons/animated/GearIcon";
import type { NavRailIconKey } from "./navRailIconOptics";

type GlyphProps = SVGProps<SVGSVGElement>;

const partStyle = (origin: string): CSSProperties => ({
  transformBox: "view-box",
  transformOrigin: origin
});

const Glyph = ({ children, className }: GlyphProps) => (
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

const Part = ({
  children,
  name,
  origin
}: {
  children: SVGProps<SVGPathElement>["d"];
  name: string;
  origin: string;
}) => (
  <path
    d={children}
    data-part={name}
    style={partStyle(origin)}
    vectorEffect="non-scaling-stroke"
  />
);

interface NavMotionGlyphProps extends GlyphProps {
  iconKey: NavRailIconKey | "create";
}

const NavMotionGlyph = ({ className, iconKey }: NavMotionGlyphProps) => {
  if (iconKey === "home") {
    return (
      <Glyph className={className}>
        <Part name="roof" origin="12px 12px">
          m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12
        </Part>
        <Part name="walls" origin="12px 16px">
          M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75M14.25 21h4.125c.621
          0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25
        </Part>
        <Part name="door" origin="9.75px 21px">
          M9.75 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504
          1.125 1.125V21
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "search") {
    return (
      <Glyph className={className}>
        <g data-part="lens" style={partStyle("10.5px 10.5px")}>
          <path d="M21 21 15.803 15.803" vectorEffect="non-scaling-stroke" />
          <path
            d="M15.803 15.803A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </Glyph>
    );
  }

  if (iconKey === "notifications") {
    return <BellIcon className={className} />;
  }

  if (iconKey === "wallet") {
    return (
      <Glyph className={className}>
        {/* Hidden at rest; rises out of the open wallet on hover (motion.css). */}
        <circle
          cx={12}
          cy={10.5}
          data-part="coin"
          opacity={0}
          r={2.25}
          style={partStyle("12px 10.5px")}
          vectorEffect="non-scaling-stroke"
        />
        <Part name="body" origin="12px 15px">
          M21 12a2.25 2.25 0 0 0-2.25-2.25H15a3 3 0 1 1-6 0H5.25A2.25 2.25 0 0 0
          3 12m18 0v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6m18
          0V9M3 12V9m18 0a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 9
        </Part>
        <Part name="flap" origin="12px 9px">
          M21 9V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v3
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "bridge") {
    return (
      <Glyph className={className}>
        <Part name="arrow-bottom" origin="10px 16.5px">
          M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5
        </Part>
        <Part name="arrow-top" origin="14px 7.5px">
          M16.5 3 21 7.5m0 0L16.5 12M21 7.5H7.5
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "stock") {
    return (
      <Glyph className={className}>
        <path
          d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"
          data-part="line"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={0}
          style={partStyle("12px 12px")}
          vectorEffect="non-scaling-stroke"
        />
      </Glyph>
    );
  }

  if (iconKey === "premium") {
    return (
      <Glyph className={className}>
        <path
          d="M9 12.75 11.25 15 15 9.75"
          data-part="check"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={0}
          style={partStyle("12px 12px")}
          vectorEffect="non-scaling-stroke"
        />
        <Part name="badge" origin="12px 12px">
          M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296
          3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268
          0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0
          1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745
          3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0
          1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746
          3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "leaderboard") {
    return (
      <Glyph className={className}>
        <Part name="base" origin="12px 21px">
          M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3
        </Part>
        <Part name="cup" origin="12px 18.75px">
          M16.5 18.75v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5
          18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007
          0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0
          .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0
          7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25
          4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16
          6.75.47v1.516M7.73 9.728a6.726 6.726 0 0 0 2.748
          1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32
          46.32 0 0 1 2.916.52 6.003 6.003 0 0 1-5.395 4.972m0 0a6.726 6.726 0 0
          1-2.749 1.35m0 0a6.772 6.772 0 0 1-3.044 0
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "connect") {
    return (
      <Glyph className={className}>
        <Part name="plus" origin="18px 9px">
          M18 7.5v3m0 0v3m0-3h3m-3 0h-3
        </Part>
        <Part name="head" origin="9.375px 13px">
          M12.75 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3
          19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374
          21c-2.331 0-4.512-.645-6.374-1.766Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "groups") {
    return (
      <Glyph className={className}>
        <path
          d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197"
          vectorEffect="non-scaling-stroke"
        />
        <Part name="person-left" origin="5.25px 9.75px">
          M7.5 9.75a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z
        </Part>
        <Part name="person-mid" origin="12px 6.75px">
          M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z
        </Part>
        <Part name="person-right" origin="18.75px 9.75px">
          M21 9.75a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "bookmarks") {
    return (
      <Glyph className={className}>
        <Part name="ribbon" origin="12px 4px">
          M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5
          21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "messages") {
    return (
      <Glyph className={className}>
        {/* Heroicons' chat-bubble-left-right, split into its two bubbles. */}
        <Part name="bubble-back" origin="18px 18px">
          M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98
          2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354
          0-2.694-.055-4.02-.163a2.115 2.115 0 0 1-.825-.242m9.345-8.334a2.126
          2.126 0 0 0-.476-.095 48.64 48.64 0 0 0-8.048 0c-1.131.094-1.976
          1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951
        </Part>
        <Part name="bubble-front" origin="7px 20px">
          M20.25 8.511V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0 0
          11.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76
          3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14
          1.74.194V21l4.155-4.155
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "login") {
    return (
      <Glyph className={className}>
        <Part name="avatar" origin="12px 12px">
          M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982
          2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12
          21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "profile") {
    return (
      <Glyph className={className}>
        <Part name="avatar" origin="12px 12px">
          M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5
          7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676
          0-5.216-.584-7.499-1.632Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "settings") {
    return <GearIcon className={className} />;
  }

  return (
    <Glyph className={className}>
      <Part name="plus" origin="12px 12px">
        M12 4.5v15m-7.5-7.5h15
      </Part>
    </Glyph>
  );
};

export default NavMotionGlyph;
