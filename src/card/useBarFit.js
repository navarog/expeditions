// The text that runs up a meteorite card's bar, in a language whose text
// is longer than the English one. The bar and the emblem at its head are one
// picture, and the text has the strip under the emblem for its room
// (`.meld-fit` in Card.css says where the room ends). A text too long for
// it used to run on, up over the emblem. Here it is drawn smaller, by as
// much as it is too long: the printed design, the text up the bar on one
// line, in a letter as large as the room allows.
//
// The text is set on one line in its full letter and the whole line is then
// drawn smaller (`scale`), not set again in a smaller letter: a browser
// that draws every letter a whole number of pixels wide (Chrome on Linux)
// does not make a text shorter by as much as its letter is made smaller,
// and a line drawn smaller is shorter by exactly that much.
//
// A text that is drawn smaller is also set with its letters at parts of a
// pixel (`text-rendering: geometricPrecision`). Where the browser sets
// letters on whole pixels, the gaps between them are uneven once the line
// is drawn smaller; a text that has its room is left as the browser sets
// it, and so is every English one.
//
// The stylesheet has the smallest size a text is drawn in. A text too long
// even for that is left to break into lines, as every text too long for
// the bar did before, and is drawn in that smallest size: it ends under the
// emblem all the same.
//
// English is not touched: its texts are as printed, and the element that
// holds one gets neither the room's end nor this fit (MeteoriteCard.jsx).
import { useLayoutEffect, useRef } from "react";

// What the fit writes on the element.
const WRITTEN = ["--meld-fit", "--meld-over", "text-rendering", "white-space"];

/** How long the text of `element` is as it is drawn now, along the bar. */
function lengthOf(element) {
  const text = document.createRange();
  text.selectNodeContents(element);
  return text.getBoundingClientRect().height;
}

/**
 * Fits the text of `element` (a `.meld-fit`) to its room: sets `--meld-fit`,
 * the share of its full size the line is drawn in, keeps it on one line with
 * its letters at parts of a pixel, and says by how much the text is longer
 * than its box (`--meld-over`). A text that has its room as it is gets none
 * of these, and one too long for the smallest size keeps the share and
 * breaks into lines. Returns how long the text is drawn, or null for a text
 * on more than one line.
 */
export function fitToBar(element) {
  const style = element.style;
  for (const name of WRITTEN) style.removeProperty(name);
  // On one line, to see how long the text is in its full letter.
  style.whiteSpace = "nowrap";
  // The room is the box without its padding. (The box is drawn turned by
  // half a turn, which leaves its size as it is.) The text runs along the
  // box's height.
  const own = getComputedStyle(element);
  const under = parseFloat(own.paddingBottom);
  const room = element.getBoundingClientRect().height - parseFloat(own.paddingTop) - under;
  const full = lengthOf(element);
  if (!(room > 0 && full > room)) {
    // It has its room as it is.
    style.removeProperty("white-space");
    return full;
  }
  style.textRendering = "geometricPrecision";
  const length = lengthOf(element);
  // As much smaller as makes it the room's length, and never a hair more than the room.
  const fit = Math.min(1, Math.floor((room / length) * 1e5) / 1e5);
  style.setProperty("--meld-fit", String(fit));
  // The stylesheet draws nothing smaller than its smallest size. A text
  // that needs less is broken into lines again, and drawn in that size.
  if (parseFloat(getComputedStyle(element).scale) > fit + 0.0001) {
    style.removeProperty("white-space");
    return null;
  }
  const over = Math.ceil((length - room - under) * 100) / 100;
  if (over > 0) style.setProperty("--meld-over", `${over}px`);
  return length * fit;
}

// The promise that fonts have loaded, asked for once for all the cards that
// are fitted in one go and after the last of them: a font they are the
// first to need is on its way by then, and Chrome lays the page out each
// time it is asked for that promise.
let asked = null;
function fontsLoaded() {
  if (!asked && document.fonts?.ready)
    asked = Promise.resolve().then(() => {
      asked = null;
      return document.fonts.ready;
    });
  return asked;
}

/**
 * A ref for the element that holds the bar's text. While `on`, the text is
 * fitted when it is drawn, when `text` changes, when the card's column
 * changes its size, and when fonts have loaded and the text is not as long
 * as it was fitted.
 */
export default function useBarFit(text, on) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!on || !element) return undefined;
    let alive = true;
    let drawn = null;
    const fit = () => {
      drawn = fitToBar(element);
    };
    fit();
    // The column, not the text's own box: the fit is not to bring itself
    // about.
    let seen = null;
    const column =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(([entry]) => {
            const size = `${entry.contentRect.width} ${entry.contentRect.height}`;
            // The first report is of the size the text was just fitted to.
            if (seen !== null && seen !== size) fit();
            seen = size;
          })
        : null;
    column?.observe(element.parentElement);
    // A font that arrives after the card is drawn makes the text longer or
    // shorter than it was fitted. The browser says that fonts have loaded
    // by an event and by a promise; both are asked, because not every
    // browser sends the event for a font of the stylesheet. A text that is
    // as long as it was fitted is left alone, so the second of the two, and
    // the promise of a page whose fonts were there, cost one look.
    const letters = () => {
      if (alive && (drawn === null || Math.abs(lengthOf(element) - drawn) > 0.05)) fit();
    };
    const fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", letters);
    fontsLoaded()?.then(letters);
    return () => {
      alive = false;
      column?.disconnect();
      fonts?.removeEventListener?.("loadingdone", letters);
      for (const name of WRITTEN) element.style.removeProperty(name);
    };
  }, [text, on]);
  return ref;
}
