// The sentences of a meteorite's ability (src/card/sentences.mjs). Run
// with `npm run test:data`.
//
// A meteorite card draws its ability sentence by sentence and ends the line
// in front of the meld mark. The rule it had put the full stop back in
// front of every second sentence only: a piece of two sentences, "Vanquish.
// If you do, gain $1. " on meteorite 107, was drawn without its second full
// stop. Every card until then had one sentence in front of its meld mark.
//
// Held here: the parts of a piece put together are the piece, letter for
// letter, for made-up pieces and for every meteorite's ability in English
// and in every language file; the line ends once, behind the last part;
// and the card's own code draws its sentences by this function.
// e2e/duel-of-meloch.spec.mjs reads the cards in the browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sentencesOf } from "../src/card/sentences.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const meteorites = JSON.parse(read("src/assets/cards.json")).filter((card) => card.type === "meteorite");
// A language's file is data and no code: `export default {…};`.
const languages = readdirSync(new URL("../public/i18n/", import.meta.url))
  .filter((name) => /^[a-z-]+\.js$/i.test(name) && name !== "languages.js")
  .map((name) => ({ code: name.replace(/\.js$/, ""), file: JSON.parse(read(`public/i18n/${name}`).replace(/^export default /, "").replace(/;\n$/, "")) }));

const texts = (parts) => parts.map(({ text }) => text);
const breaks = (parts) => parts.map((part) => part.breaks);
/** The rule the card had: the mark in front of every second part only. */
const before = (piece, end) => piece.split(end).map((part, at) => (at % 2 === 1 ? end + part : part));

test("the parts of a piece are the piece again, and the line ends behind the last of them", () => {
  // One sentence in front of the meld mark, as every meteorite of the base game has.
  assert.deepEqual(sentencesOf("Gather OR discard a card to Boast. ", "."), [
    { text: "Gather OR discard a card to Boast", breaks: false },
    { text: ". ", breaks: true },
  ]);
  // Two sentences: both full stops, one end of the line.
  assert.deepEqual(sentencesOf("Vanquish. If you do, gain $1. ", "."), [
    { text: "Vanquish", breaks: false },
    { text: ". If you do, gain $1", breaks: false },
    { text: ". ", breaks: true },
  ]);
  // The end of the text.
  assert.deepEqual(texts(sentencesOf(" Trash a map to gain its bonus.", ".")), [" Trash a map to gain its bonus", "."]);
  assert.deepEqual(breaks(sentencesOf(" Trash a map to gain its bonus.", ".")), [false, true]);
  // No end of a sentence: one part, and the line goes on.
  assert.deepEqual(sentencesOf(" If you trash a worker, gain ", "."), [{ text: " If you trash a worker, gain ", breaks: false }]);
  assert.deepEqual(sentencesOf("", "."), [{ text: "", breaks: false }]);
  // A piece that does not end with its last sentence's mark.
  assert.deepEqual(texts(sentencesOf("One. Two. Three", ".")), ["One", ". Two", ". Three"]);
  assert.deepEqual(breaks(sentencesOf("One. Two. Three", ".")), [false, false, true]);
  // Another language's mark.
  assert.deepEqual(texts(sentencesOf("一。二。", "。")), ["一", "。二", "。"]);
  for (const piece of ["Vanquish. If you do, gain $1. ", "One. Two. Three", "...", ". ", "a.b.c.d.e"]) assert.equal(texts(sentencesOf(piece, ".")).join(""), piece);
});

test("no meteorite's ability loses a letter or a mark, in English and in every language file", () => {
  let pieces = 0;
  let longer = 0;
  const all = [{ code: "en", texts: meteorites.map((card) => [card, card.ability]) }, ...languages.map(({ code, file }) => ({ code, texts: meteorites.map((card) => [card, file.cards?.[card.id]?.ability]).filter(([, text]) => text) }))];
  for (const { code, texts: list } of all) {
    const end = code === "en" ? "." : languages.find((one) => one.code === code).file.sentenceEnd ?? ".";
    for (const [card, text] of list) {
      // The text between the symbols, as the card cuts it.
      for (const piece of text.split(/\[(.*?)\]/g).filter((_, at) => at % 2 === 0)) {
        const parts = sentencesOf(piece, end);
        pieces += 1;
        if (parts.length > 2) longer += 1;
        assert.equal(texts(parts).join(""), piece, `${code}, ${card.number} ${card.name}`);
        assert.equal(breaks(parts).filter(Boolean).length, parts.length > 1 ? 1 : 0, `${code}, ${card.number} ${card.name}`);
        assert.equal(breaks(parts).lastIndexOf(true), parts.length > 1 ? parts.length - 1 : -1, `${code}, ${card.number} ${card.name}`);
      }
    }
  }
  assert.ok(pieces > meteorites.length);
  // The cards have a piece of more than one sentence: the case is not made up.
  assert.ok(longer > 0);
});

test("the control: the rule the card had lost the second full stop of meteorite 107", () => {
  const card = meteorites.find((one) => one.number === "107");
  const piece = card.ability.split(/\[(.*?)\]/g)[0];
  assert.equal(piece, "Vanquish. If you do, gain $1. ");
  assert.equal(before(piece, ".").join(""), "Vanquish. If you do, gain $1 ");
  assert.equal(texts(sentencesOf(piece, ".")).join(""), piece);
  // And for a piece of one sentence the two rules draw the same.
  assert.deepEqual(texts(sentencesOf("Gather OR discard a card to Boast. ", ".")), before("Gather OR discard a card to Boast. ", "."));
});

test("the card draws its sentences by this function, and a meteorite keeps its last symbol with the mark behind it", () => {
  const card = read("src/card/Card.jsx");
  assert.ok(card.includes("sentencesOf(part, t.sentenceEnd)"));
  assert.ok(!card.includes(".split(t.sentenceEnd)"));
  const meteorite = read("src/card/MeteoriteCard.jsx");
  assert.ok(meteorite.includes("keptWithNext("));
  assert.ok(meteorite.includes('className="keeps-next"'));
});
