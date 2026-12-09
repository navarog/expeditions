// The last word of an item's ability: what follows the text's last white
// space, with the symbols and marks written against it ("[Power][Guile].",
// "$3.").
//
// The coin lies on the lower right corner of the ability's box, and the
// text ends with room for it (`.coin-room` in Card.css). That room goes to
// a new line only together with the last word. A browser may break a line
// behind a picture whatever is written there, so the card keeps a symbol
// of the last word on the line of what follows it (`.keeps-next`): a full
// stop never begins a line without its symbol, and the room never stands
// on a line by itself.

/**
 * Which symbols of the last word are kept on the line of what follows
 * them: each symbol that has letters or a mark behind it, and one that
 * ends the text (the room follows it). A symbol with another symbol
 * behind it is left free, and so is every symbol before the last word.
 *
 * `pieces` is the text as the card draws it (`renderImagesInText` in
 * Card.jsx): its letters as strings, each symbol as anything else. Gives
 * the places of those symbols in `pieces`.
 */
export function keptWithNext(pieces) {
  const kept = new Set();
  const last = (pieces?.length ?? 0) - 1;
  for (let at = last; at >= 0; at--) {
    const piece = pieces[at];
    if (typeof piece === "string") {
      // The last word begins behind the last white space; white space at
      // the text's very end is not it.
      if (/\s/.test(at === last ? piece.trimEnd() : piece)) break;
    } else {
      // What follows the symbol: the next piece that is not empty.
      const next = pieces.slice(at + 1).find((one) => one !== "");
      if (next === undefined || typeof next === "string") kept.add(at);
    }
  }
  return kept;
}
