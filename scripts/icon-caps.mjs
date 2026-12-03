// Size limits for the icons in src/assets/icons. Read by scripts/shrink-icons.mjs, which makes
// the icons, and by test/icon-budget.test.mjs, which checks them.
//
// A cap is the most pixels an icon keeps on its longest edge: three times the most CSS pixels
// it is ever drawn at, so that it stays sharp on a 3x phone screen. Icons are largest when a
// card is at its widest, about 450 px, which happens in the single-column layout on a window
// about 505 px wide.

// Icons in the ability text are drawn at 1.1em, at most 43 CSS px, and the icons down the
// side of a quest card at most 58 CSS px. 192 px covers 64 CSS px.
export const DEFAULT_CAP = 192;

// Icons drawn larger than 64 CSS px. The masters of all of these except MeteoriteBar are
// already smaller than their cap, so they are only re-encoded, not scaled.
export const CAPS = {
  // Core icon at the top left of a card: up to 127 CSS px.
  "Power-v2": 384,
  "Guile-v2": 384,
  // Type icons at the top right: up to 127 CSS px.
  "Team-X": 384,
  Item: 384,
  Quest: 384,
  // Worker at the bottom left: up to 112 CSS px.
  "WorkerBlue-v2": 384,
  "WorkerGreen-v2": 384,
  "WorkerPurple-v2": 384,
  "WorkerRed-v2": 384,
  "WorkerYellow-v2": 384,
  // Fills the right column of a meteorite card from top to bottom: up to 489 CSS px tall,
  // more than its 804 px master even at 2x. It is never scaled down.
  MeteoriteBar: 804,
};

// No single icon may be larger than this. The largest one is about 15 kB.
export const MAX_BYTES = 20 * 1024;

export const capFor = (name) => CAPS[name] ?? DEFAULT_CAP;
