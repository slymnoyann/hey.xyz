import type { CSSProperties, SVGProps } from "react";
import type { SettingsIconKey } from "./settingsIconMotions";

type GlyphProps = SVGProps<SVGSVGElement>;

const origin = (value: string): CSSProperties => ({
  transformBox: "view-box",
  transformOrigin: value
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
  pivot
}: {
  children: string;
  name: string;
  pivot: string;
}) => (
  <path
    d={children}
    data-part={name}
    style={origin(pivot)}
    vectorEffect="non-scaling-stroke"
  />
);

const Draw = ({ children, name }: { children: string; name: string }) => (
  <path
    d={children}
    data-part={name}
    pathLength={1}
    strokeDasharray="1 1"
    strokeDashoffset={0}
    vectorEffect="non-scaling-stroke"
  />
);

interface SettingsMotionGlyphProps extends GlyphProps {
  iconKey: SettingsIconKey;
}

const SettingsMotionGlyph = ({
  className,
  iconKey
}: SettingsMotionGlyphProps) => {
  if (iconKey === "personalize") {
    return (
      <Glyph className={className}>
        <Part name="brush" pivot="6px 18px">
          M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0
          0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0
          3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42
          3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0
          0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42
          3.42a6.776 6.776 0 0 0-3.42-3.42
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "monetize") {
    return (
      <Glyph className={className}>
        <Part name="ring" pivot="12px 12px">
          M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z
        </Part>
        <Part name="mark" pivot="12px 12px">
          M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879
          1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725
          0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006
          0l.415.33
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "username") {
    return (
      <Glyph className={className}>
        <Part name="mark" pivot="12px 12px">
          M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm0 0c0 1.657 1.007 3 2.25
          3S21 13.657 21 12a9 9 0 1 0-2.636 6.364M16.5 12V8.25
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "manager") {
    return (
      <Glyph className={className}>
        <Draw name="print">
          M7.864 4.243A7.5 7.5 0 0 1 19.5 10.5c0 2.92-.556 5.709-1.568
          8.268M5.742 6.364A7.465 7.465 0 0 0 4.5 10.5a7.464 7.464 0 0 1-1.15
          3.993m1.989 3.559A11.209 11.209 0 0 0 8.25 10.5a3.75 3.75 0 1 1 7.5
          0c0 .527-.021 1.049-.064 1.565M12 10.5a14.94 14.94 0 0 1-3.6
          9.75m6.633-4.596a18.666 18.666 0 0 1-2.485 5.33
        </Draw>
      </Glyph>
    );
  }

  if (iconKey === "sessions") {
    return (
      <Glyph className={className}>
        <Part name="globe" pivot="12px 12px">
          M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0
          1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485
          0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12
          3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12
          10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0
          .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162
          0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113
          1.157-4.418
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "language") {
    return (
      <Glyph className={className}>
        <Draw name="script">
          m10.5 21 5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 0 1
          6-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176
          10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147
          2.666.257m-4.589 8.495a18.023 18.023 0 0 1-3.827-5.802
        </Draw>
      </Glyph>
    );
  }

  if (iconKey === "analytics") {
    return (
      <Glyph className={className}>
        <Part name="bar-left" pivot="5.25px 21px">
          M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125
          1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3
          19.875v-6.75Z
        </Part>
        <Part name="bar-mid" pivot="12px 21px">
          M9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125
          1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0
          1-1.125-1.125V8.625Z
        </Part>
        <Part name="bar-right" pivot="18.75px 21px">
          M16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21
          4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0
          1-1.125-1.125V4.125Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "referral") {
    return (
      <Glyph className={className}>
        <Part name="link-a" pivot="10px 14px">
          M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0
          1-6.364-6.364l1.757-1.757
        </Part>
        <Part name="link-b" pivot="14px 10px">
          M18.675 11.689l1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5
          0 0 0 1.242 7.244
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "blocked") {
    return (
      <Glyph className={className}>
        <Part name="ring" pivot="12px 12px">
          M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636
          5.636
        </Part>
        <Draw name="slash">M18.364 18.364 5.636 5.636</Draw>
      </Glyph>
    );
  }

  if (iconKey === "muted") {
    return (
      <Glyph className={className}>
        <Part name="speaker" pivot="8px 12px">
          M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0
          1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0
          0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51
          8.25H6.75Z
        </Part>
        <Part name="mark" pivot="19.5px 12px">
          M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "alert") {
    return (
      <Glyph className={className}>
        <Part name="bell" pivot="12px 4px">
          M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18
          9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56
          1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0
        </Part>
        <Part name="clapper" pivot="12px 17px">
          M15.571 17.082a3 3 0 1 1-5.714 0
        </Part>
        <Part name="waves" pivot="12px 8px">
          M3.124 7.5A8.969 8.969 0 0 1 5.292 3M18.708 3a8.969 8.969 0 0 1 2.168
          4.5
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "developer") {
    return (
      <Glyph className={className}>
        <Part name="bracket-right" pivot="20px 12px">
          M17.25 6.75 22.5 12l-5.25 5.25
        </Part>
        <Part name="bracket-left" pivot="4px 12px">
          M6.75 17.25 1.5 12l5.25-5.25
        </Part>
        <Part name="slash" pivot="12px 12px">
          M14.25 3.75l-4.5 16.5
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "theme-light") {
    return (
      <Glyph className={className}>
        <g data-part="rays" style={origin("12px 12px")}>
          <path
            d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <Part name="disc" pivot="12px 12px">
          M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "theme-dark") {
    return (
      <Glyph className={className}>
        <Part name="moon" pivot="12px 12px">
          M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75
          0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21
          12.75 21a9.753 9.753 0 0 0 9.002-5.998Z
        </Part>
      </Glyph>
    );
  }

  if (iconKey === "system") {
    return (
      <Glyph className={className}>
        <Part name="stand" pivot="12px 19px">
          M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15
          18.257V17.25
        </Part>
        <Part name="screen" pivot="12px 10px">
          M21 5.25V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3
          15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18
          0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25
        </Part>
      </Glyph>
    );
  }

  return (
    <Glyph className={className}>
      <Part name="door" pivot="12px 12px">
        M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25
        2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15
      </Part>
      <Part name="arrow" pivot="15px 12px">
        M18.75 15 21.75 12m0 0-3-3m3 3H9
      </Part>
    </Glyph>
  );
};

export default SettingsMotionGlyph;
