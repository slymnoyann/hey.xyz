const SPRING = "cubic-bezier(0.22, 1, 0.36, 1)";
const SWING = "linear";

interface SettingsPartMotion {
  delay?: number;
  duration: number;
  ease?: string;
  frames: Keyframe[];
  part: string;
}

export type SettingsIconKey =
  | "alert"
  | "analytics"
  | "blocked"
  | "developer"
  | "language"
  | "logout"
  | "manager"
  | "monetize"
  | "muted"
  | "personalize"
  | "referral"
  | "sessions"
  | "system"
  | "theme-dark"
  | "theme-light"
  | "username";

const step = (
  part: string,
  frames: Keyframe[],
  duration: number,
  delay = 0,
  ease = SPRING
): SettingsPartMotion => ({ delay, duration, ease, frames, part });

const settle = (transform: string[]): Keyframe[] =>
  transform.map((value) => ({ transform: value }));

export const SETTINGS_ICON_MOTIONS: Record<
  SettingsIconKey,
  SettingsPartMotion[]
> = {
  alert: [
    step(
      "bell",
      settle([
        "rotate(0deg)",
        "rotate(-14deg)",
        "rotate(10deg)",
        "rotate(-4deg)",
        "rotate(0deg)"
      ]),
      620,
      0,
      SWING
    ),
    step(
      "clapper",
      settle([
        "rotate(0deg)",
        "rotate(-10deg)",
        "rotate(8deg)",
        "rotate(0deg)"
      ]),
      560,
      50,
      SWING
    ),
    step("waves", settle(["scale(0.86)", "scale(1.08)", "scale(1)"]), 480, 40)
  ],
  analytics: [
    step("bar-left", settle(["scaleY(1)", "scaleY(0.55)", "scaleY(1)"]), 420),
    step(
      "bar-mid",
      settle(["scaleY(1)", "scaleY(0.55)", "scaleY(1)"]),
      420,
      60
    ),
    step(
      "bar-right",
      settle(["scaleY(1)", "scaleY(0.55)", "scaleY(1)"]),
      420,
      120
    )
  ],
  blocked: [
    step("slash", [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 420)
  ],
  developer: [
    step(
      "bracket-left",
      settle(["translateX(0)", "translateX(-1.5px)", "translateX(0)"]),
      460
    ),
    step(
      "bracket-right",
      settle(["translateX(0)", "translateX(1.5px)", "translateX(0)"]),
      460
    )
  ],
  language: [
    step("script", [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 620)
  ],
  logout: [
    step(
      "arrow",
      settle(["translateX(0)", "translateX(2px)", "translateX(0)"]),
      460
    )
  ],
  manager: [
    step("print", [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 640)
  ],
  monetize: [
    step(
      "mark",
      settle([
        "translateY(0)",
        "translateY(-1.5px)",
        "translateY(0.35px)",
        "translateY(0)"
      ]),
      480
    )
  ],
  muted: [
    step("mark", settle(["scale(1)", "scale(1.18)", "scale(1)"]), 420),
    step(
      "speaker",
      settle(["translateX(0)", "translateX(-1px)", "translateX(0)"]),
      420
    )
  ],
  personalize: [
    step(
      "brush",
      settle([
        "rotate(0deg)",
        "rotate(-12deg)",
        "rotate(4deg)",
        "rotate(0deg)"
      ]),
      520,
      0,
      SWING
    )
  ],
  referral: [
    step(
      "link-a",
      settle(["translate(0, 0)", "translate(-1.5px, 1px)", "translate(0, 0)"]),
      480
    ),
    step(
      "link-b",
      settle(["translate(0, 0)", "translate(1.5px, -1px)", "translate(0, 0)"]),
      480
    )
  ],
  sessions: [
    step(
      "globe",
      settle([
        "rotate(0deg)",
        "rotate(16deg)",
        "rotate(-3deg)",
        "rotate(0deg)"
      ]),
      620,
      0,
      SWING
    )
  ],
  system: [
    step("screen", settle(["scale(1)", "scale(0.94)", "scale(1)"]), 440)
  ],
  "theme-dark": [
    step(
      "moon",
      settle([
        "rotate(0deg)",
        "rotate(-14deg)",
        "rotate(2deg)",
        "rotate(0deg)"
      ]),
      520,
      0,
      SWING
    )
  ],
  "theme-light": [
    step(
      "rays",
      settle(["rotate(0deg)", "rotate(22deg)", "rotate(0deg)"]),
      560,
      0,
      SWING
    )
  ],
  username: [
    step(
      "mark",
      settle([
        "rotate(0deg)",
        "rotate(14deg)",
        "rotate(-3deg)",
        "rotate(0deg)"
      ]),
      520,
      0,
      SWING
    )
  ]
};
