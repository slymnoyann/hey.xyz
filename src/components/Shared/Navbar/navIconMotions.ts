import { SETTINGS_ICON_MOTIONS } from "@/components/Settings/settingsIconMotions";

/** Same curve as the rail's `--nav-ease`: eases out, no overshoot. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Back-and-forth gestures (a ring, a nod, a scan) swing evenly. */
const RING = "cubic-bezier(0.42, 0, 0.58, 1)";

interface PartMotion {
  delay?: number;
  duration: number;
  ease?: string;
  frames: Keyframe[];
  part: string;
}

export type NavIconMotionName =
  | "bookmarks"
  | "bridge"
  | "connect"
  | "create"
  | "groups"
  | "home"
  | "leaderboard"
  | "messages"
  | "notifications"
  | "premium"
  | "profile"
  | "search"
  | "settings"
  | "stock"
  | "wallet";

const motion = (
  part: string,
  frames: Keyframe[],
  duration: number,
  delay = 0,
  ease = EASE
): PartMotion => ({ delay, duration, ease, frames, part });

const pose = (values: string[]): Keyframe[] =>
  values.map((transform) => ({ transform }));

/** A small hop: up 2px, a hair past rest, settle. */
const HOP = pose([
  "translateY(0)",
  "translateY(-2px)",
  "translateY(0.3px)",
  "translateY(0)"
]);

export const NAV_ICON_ACTIVE_PART: Partial<
  Record<NavIconMotionName, { origin: string; part: string }>
> = {
  bookmarks: { origin: "12px 4px", part: "ribbon" },
  bridge: { origin: "14px 7.5px", part: "arrow-top" },
  connect: { origin: "18px 9px", part: "plus" },
  create: { origin: "12px 12px", part: "plus" },
  groups: { origin: "12px 12px", part: "person-mid" },
  home: { origin: "12px 12px", part: "roof" },
  leaderboard: { origin: "12px 12px", part: "cup" },
  messages: { origin: "7px 20px", part: "bubble-front" },
  notifications: { origin: "12px 4px", part: "bell" },
  premium: { origin: "12px 12px", part: "badge" },
  profile: { origin: "center", part: "avatar" },
  search: { origin: "10.5px 10.5px", part: "lens" },
  settings: { origin: "12px 12px", part: "gear" },
  stock: { origin: "12px 12px", part: "line" },
  wallet: { origin: "12px 14px", part: "body" }
};

/**
 * One-shot versions of the rail's hover gestures (motion.css), for surfaces
 * without hover: the mobile tab bar plays them when a tab is tapped, the
 * compose button and settings rows when pressed. Same Lens-docs manner as the
 * rail — each icon acts out what it stands for once, by a few degrees or
 * pixels, in under a second, and comes back to rest; a pose the rail holds
 * while hovered is visited and left here.
 */
export const NAV_ICON_MOTIONS: Record<NavIconMotionName, PartMotion[]> = {
  bookmarks: [
    motion(
      "ribbon",
      pose([
        "scaleY(1) rotate(0deg)",
        "scaleY(1.08) rotate(-5deg)",
        "scaleY(1.04) rotate(2.5deg)",
        "scaleY(1) rotate(0deg)"
      ]),
      500
    )
  ],
  bridge: [
    motion(
      "arrow-top",
      pose([
        "translateX(0)",
        "translateX(2.5px)",
        "translateX(-0.4px)",
        "translateX(0)"
      ]),
      600
    ),
    motion(
      "arrow-bottom",
      pose([
        "translateX(0)",
        "translateX(-2.5px)",
        "translateX(0.4px)",
        "translateX(0)"
      ]),
      600
    )
  ],
  connect: [
    motion(
      "plus",
      pose(["rotate(0deg)", "rotate(90deg)", "rotate(90deg)", "rotate(0deg)"]),
      700
    ),
    motion(
      "head",
      pose(["rotate(0deg)", "rotate(10deg)", "rotate(-6deg)", "rotate(0deg)"]),
      600,
      60,
      RING
    )
  ],
  create: [
    motion(
      "plus",
      pose(["rotate(0deg)", "rotate(90deg)", "rotate(90deg)", "rotate(0deg)"]),
      600
    )
  ],
  groups: [
    motion("person-left", HOP, 450),
    motion("person-mid", HOP, 450, 80),
    motion("person-right", HOP, 450, 160)
  ],
  home: [
    motion("roof", HOP, 450),
    motion("door", pose(["scaleX(1)", "scaleX(0.6)", "scaleX(1)"]), 450, 60)
  ],
  leaderboard: [
    motion(
      "cup",
      pose([
        "translateY(0) rotate(0deg)",
        "translateY(-2px) rotate(-5deg)",
        "translateY(-2px) rotate(2.5deg)",
        "translateY(0) rotate(0deg)"
      ]),
      600
    )
  ],
  messages: [
    motion(
      "bubble-front",
      pose([
        "translateY(0) rotate(0deg)",
        "translateY(-1px) rotate(-6deg)",
        "translateY(0) rotate(0deg)"
      ]),
      500
    ),
    motion("bubble-back", HOP, 450, 120)
  ],
  notifications: [
    motion(
      "bell",
      pose([
        "rotate(0deg)",
        "rotate(-12deg)",
        "rotate(9deg)",
        "rotate(-5deg)",
        "rotate(2deg)",
        "rotate(0deg)"
      ]),
      700,
      0,
      RING
    ),
    motion(
      "clapper",
      pose([
        "translateX(0)",
        "translateX(-1.2px)",
        "translateX(1px)",
        "translateX(-0.5px)",
        "translateX(0)"
      ]),
      700,
      40,
      RING
    )
  ],
  premium: [
    motion(
      "badge",
      pose(["rotate(0deg)", "rotate(15deg)", "rotate(15deg)", "rotate(0deg)"]),
      700
    ),
    motion(
      "check",
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      450,
      120
    )
  ],
  profile: [
    motion(
      "avatar",
      pose(["scale(1)", "scale(1.05)", "scale(0.99)", "scale(1)"]),
      450
    )
  ],
  search: [
    motion(
      "lens",
      pose([
        "translate(0, 0) rotate(0deg)",
        "translate(1px, -0.5px) rotate(-10deg)",
        "translate(-1px, 0.5px) rotate(-10deg)",
        "translate(0, 0) rotate(0deg)"
      ]),
      700,
      0,
      RING
    )
  ],
  settings: [
    motion(
      "gear",
      pose(["rotate(0deg)", "rotate(90deg)", "rotate(90deg)", "rotate(0deg)"]),
      900
    )
  ],
  stock: [
    motion("line", [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 600)
  ],
  wallet: [
    motion(
      "flap",
      pose([
        "translateY(0) rotate(0deg)",
        "translateY(-1.5px) rotate(-8deg)",
        "translateY(0) rotate(0deg)"
      ]),
      600
    ),
    motion(
      "coin",
      [
        { opacity: 0, transform: "translateY(0)" },
        { opacity: 1, transform: "translateY(-4px)" },
        { opacity: 0, transform: "translateY(0)" }
      ],
      600
    ),
    motion(
      "body",
      pose([
        "scale(1, 1)",
        "scale(1.04, 0.95)",
        "scale(0.99, 1.02)",
        "scale(1, 1)"
      ]),
      400,
      60
    )
  ]
};

export const playNavIconMotion = (
  root: ParentNode,
  name: string
): Animation[] => {
  const recipe =
    NAV_ICON_MOTIONS[name as NavIconMotionName] ??
    SETTINGS_ICON_MOTIONS[name as keyof typeof SETTINGS_ICON_MOTIONS];

  if (!recipe) {
    return [];
  }

  return recipe.flatMap((step) =>
    [...root.querySelectorAll(`[data-part="${step.part}"]`)].flatMap(
      (target) => {
        if (
          !(target instanceof Element) ||
          typeof target.animate !== "function"
        ) {
          return [];
        }

        for (const running of target.getAnimations()) {
          running.cancel();
        }

        return [
          target.animate(step.frames, {
            delay: step.delay ?? 0,
            duration: step.duration,
            easing: step.ease ?? EASE,
            fill: "none"
          })
        ];
      }
    )
  );
};
