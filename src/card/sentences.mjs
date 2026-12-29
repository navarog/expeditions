// The sentences of a piece of a meteorite's ability: the text between two
// of its symbols. A meteorite prints what it does when it is played and,
// behind a meld mark, what it does when it is melded; the card ends the
// line in front of that mark, behind the last sentence of the piece.
//
// The piece is cut at each end of a sentence, and every part after the
// first begins with the mark that was cut out. So the parts put together
// are the piece again, letter for letter: no full stop is lost, however
// many sentences a piece has ("Vanquish. If you do, gain $1. " has two).

/**
 * The parts of `piece`, in order, as `{ text, breaks }`. `end` is the one
 * character that ends a sentence in the text's language (`sentenceEnd` of
 * the lookup, src/i18n/i18n.mjs). `breaks` says that the line ends behind
 * the part: behind the last part alone, and only in a piece that holds the
 * end of a sentence.
 */
export function sentencesOf(piece, end) {
  const parts = piece.split(end);
  return parts.map((part, at) => ({ text: at ? end + part : part, breaks: at > 0 && at === parts.length - 1 }));
}
