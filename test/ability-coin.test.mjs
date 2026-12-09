// Which symbols of an item's ability are kept on the line of what follows
// them (src/card/lastWord.mjs). Run with `npm run test:data`.
//
// The coin lies on the lower right corner of an item's ability, and the
// text ends with room for it. Where the room does not fit behind the last
// word, the word goes to a new line with it. A browser may break a line
// behind a symbol's picture, so a symbol of the last word is kept with the
// mark behind it, and one that ends the text with the room: no full stop
// begins a line without its symbol, and the room stands on no line by
// itself. e2e/ability-coin.spec.mjs holds what the browser draws of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { keptWithNext } from "../src/card/lastWord.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const items = JSON.parse(read("src/assets/cards.json")).filter((card) => card.type === "item");

// A text as a card draws it (renderImagesInText in src/card/Card.jsx): cut
// at the symbols' brackets, the letters as strings and each symbol as a
// thing of its own.
const pieces = (text) => text.split(/\[(.*?)\]/g).map((part, index) => (index % 2 ? { symbol: part } : part));
/** The names of the symbols of `text` that are kept, in the text's order. */
const kept = (text) => {
  const drawn = pieces(text);
  return [...keptWithNext(drawn)].sort((a, b) => a - b).map((at) => drawn[at].symbol);
};

test("a symbol of the last word is kept with the mark behind it, and one that ends the text with the room", () => {
  // A full stop behind the last symbol.
  assert.deepEqual(kept("Whenever you gain a worker, also gain [Power]."), ["Power"]);
  // The text ends in the symbol: the room for the coin follows it.
  assert.deepEqual(kept("Whenever you Vanquish, gain [Guile]"), ["Guile"]);
  assert.deepEqual(kept("Whenever you Vanquish, gain [Guile] "), ["Guile"]);
  // Letters before the symbol in its word change nothing.
  assert.deepEqual(kept("you may gain 2x[Guile]."), ["Guile"]);
  // More than a mark behind it.
  assert.deepEqual(kept("gain [Power]!)"), ["Power"]);
  // A text that is one symbol.
  assert.deepEqual(kept("[Power]"), ["Power"]);
});

test("a symbol with another symbol behind it is left free, and so is every symbol before the last word", () => {
  // Two symbols and a full stop: a line may break between the two.
  assert.deepEqual(kept("also gain [Power][Guile]."), ["Guile"]);
  assert.deepEqual(kept("also gain [Power][Guile]"), ["Guile"]);
  // The last word holds no symbol.
  assert.deepEqual(kept("you may pay [Power][Guile] to gain $1."), []);
  assert.deepEqual(kept("Whenever you have 10x[Guile], you may decrease your guile to 3 and gain $3."), []);
  // A mark behind a symbol in the middle of the text is not the last word's.
  assert.deepEqual(kept("gain [Power], then [Guile]."), ["Guile"]);
  // A symbol's name is not read for its letters or its spaces.
  assert.deepEqual(kept("pay [Any Card] or gain [Meld-2]."), ["Meld-2"]);
});

test("a text without a symbol, an empty text and no text keep nothing", () => {
  assert.deepEqual(kept("Whenever you Meld, you may play a card."), []);
  assert.deepEqual(kept(""), []);
  assert.deepEqual([...keptWithNext([])], []);
  assert.deepEqual([...keptWithNext(null)], []);
  assert.deepEqual([...keptWithNext(undefined)], []);
});

test("every item's ability, in English and in each language's file: the last symbol is kept when nothing but marks follows it", () => {
  const texts = items.map((card) => [`${card.number} en`, card.ability]);
  for (const name of readdirSync(new URL("../public/i18n/", import.meta.url))) {
    if (!/^[a-z-]+\.js$/i.test(name) || name === "languages.js") continue;
    const file = JSON.parse(read(`public/i18n/${name}`).replace(/^export default /, "").replace(/;\n$/, ""));
    for (const card of items) if (file.cards?.[card.id]?.ability) texts.push([`${card.number} ${name}`, file.cards[card.id].ability]);
  }
  assert.ok(texts.length >= items.length);
  let ending = 0;
  for (const [where, text] of texts) {
    const symbols = [...text.matchAll(/\[(.*?)\]/g)];
    const last = symbols[symbols.length - 1];
    // What follows the last symbol: nothing but marks, or words.
    const behind = last ? text.slice(last.index + last[0].length) : "";
    const marksOnly = last && !/[\s\p{L}\p{N}$]/u.test(behind.trimEnd());
    if (marksOnly) ending++;
    assert.deepEqual(kept(text), marksOnly ? [last[1]] : [], `${where}: "${text}"`);
  }
  // The case is there: items whose text ends in a symbol and a full stop.
  assert.ok(ending > 0, "no item's ability ends in a symbol");
});
