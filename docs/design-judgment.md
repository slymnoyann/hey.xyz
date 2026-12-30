# Design Judgment (Irreducible)

Automated token/interaction rules live in `script/check-design-standard.mjs` and `src/styles.css`. Only non-automated judgment calls live here:

- **Surfaces:** Panels use `SURFACE_CARD_CLASS` (hairline border, no shadow). Recessed blocks inside a card use `SURFACE_WELL_CLASS` / `SURFACE_WELL_FRAMED_CLASS` (`rounded-well`); loading placeholders use `WELL_SHIMMER_CLASS` + `<Skeleton>`. Border or shadow — never both on one element.
- **Touch targets:** Standalone controls are 44px (`size-11` / `min-h-11` / `ICON_TOUCH_TARGET_CLASS`). Smaller painted chrome gets an invisible `::before` hit pad (`relative before:absolute before:-inset-1 before:content-['']`).
- **Typography & figures:** Use `NUMERIC_CLASS` (`tabular-nums`) / `STAT_TILE_*` on any count, price, or percentage that can change in place.
- **Avatars:** Profile photos always use `rounded-avatar` (28% squircle), never `rounded-full`. Community logos sit on `surface-group-icon`.
- **Motion:** Pick a recipe in `src/motion.css` and read JS durations from `motionMs()`. One entrance per navigation; never animate layout or LCP.
- **Moving between screens:** On phones a page opened over the feed slides in from the right (`pageSlide.ts`) and every tab keeps its own place (`feedTabPlace.ts`): nothing else scrolls the column or resets it on a tab change.
- **Stand-ins:** A skeleton is exactly as tall as what replaces it, in every language (`TextBars` wraps the real words, unseen). A lazy part that opens on a tap is handed over ready with `keepFirstScreenModule`: React holds back what replaces a stand-in it has just shown for 300 ms.
