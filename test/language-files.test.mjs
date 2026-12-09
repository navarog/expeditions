// The languages this site ships (README, "Languages"): the file of each
// language of public/i18n/languages.js, held against the site's own cards,
// mechs and texts. Every file is a machine translation that nobody has
// read, made outside the repository; these tests do not judge a wording.
// They hold what the site relies on: that a file is what the browser can
// load, that it gives texts only where the site has one, that it says of
// every card text where the text came from, and that the list says of each
// language what its file is. Run with `npm run test:data`;
// e2e/languages.spec.mjs opens each language in a browser.
//
// This file is the site's own. test/languages.test.mjs, which is the same
// on every card search, holds the list against e2e/languages.site.mjs and
// the folder against the list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { languageCode } from "../src/i18n/i18n.mjs";
import { provenanceOf } from "../src/i18n/provenance.mjs";
import { interfaceTexts } from "../scripts/i18n-texts.mjs";

const url = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(url(path), "utf8");
const readJson = (path) => JSON.parse(read(path));
// A file of public/i18n as the browser's import() reads it: what it exports.
const load = async (path) => (await import(`data:text/javascript,${encodeURIComponent(read(path))}`)).default;

// ---- This site: its entries, and the texts of each that a language can
// replace (src/search/catalogue.js)

const ENTRIES = [...readJson("src/assets/cards.json"), ...readJson("src/assets/mechs.json")];
// The site has no rulings.
const RULING_IDS = null;
// What an item gives is a text; what a quest gives is a list of symbols.
// `note` is what the card's note about its translation calls the text. A
// name stays English on this site: no file gives one.
const textsOf = (entry) =>
  [
    { key: "name", note: "name", name: true },
    { key: "ability", note: "ability" },
    { key: "meld", note: "text" },
    { key: "note", note: "text" },
    ...(entry.type === "item" ? [{ key: "benefit", note: "text" }] : []),
  ].map((text) => ({ ...text, kind: text.key, english: entry[text.key] }));
// The text a language's part for a card (`over`) gives for one of them.
const given = (over, text) => over?.[text.key];
// Which key of `m` and `c` names the text under `key`.
const namedBy = (key) => key;
// No text of this site has a credit: a file has no `c`.
const CREDITS = {};
// The texts of the interface that stay English on purpose, in every
// language: who the game belongs to, and that the site is not official.
const STAY_ENGLISH = [
  "This is not an official Stonemaier Games app and has no official connection to {game}",
  "This site is a fan-made card search for {game}. {game} and its card names, text and art belong to Stonemaier Games; see the <page>{game} page on stonemaiergames.com</page>.",
];
// The texts of the interface that no file has yet: each was written after
// the files were made, and is shown in English until they are made again
// (the files are not edited here). A file that has one fails the test below
// until the text is taken off this list.
const NOT_YET = [
  // The footer, on what is kept for a language (src/footer/Footer.jsx).
  "A language you choose is kept nowhere but in this browser, and the site sends it to no one else. Clearing this site's data in the browser removes what was kept.",
];

// ---- The list and the files

const list = await load("public/i18n/languages.js");
const files = new Map();
for (const entry of list) files.set(entry.code, await load(`public/i18n/${languageCode(entry.code)}.js`));
const byId = new Map(ENTRIES.map((entry) => [String(entry.id), entry]));
const has = (value) => typeof value === "string" && value.trim() !== "";

test("each language of the list has a file that is one default export and says which language it is", () => {
  assert.ok(list.length > 0, "the list has a language");
  for (const entry of list) {
    const text = read(`public/i18n/${entry.code}.js`);
    // One statement: `export default { … };` and nothing that runs.
    assert.match(text, /^export default \{\n[\s\S]*\n\};\n$/, entry.code);
    assert.equal(text.match(/^(export|import)\b/gm).length, 1, `${entry.code}: one export, no import`);
    assert.doesNotThrow(() => JSON.parse(text.replace(/^export default /, "").replace(/;\n$/, "")), `${entry.code}: data and no code`);
    const file = files.get(entry.code);
    // The entry's code but for case ("pt-BR" in pt-br.js), or that code with a script after it ("sr-Latn" in sr.js).
    assert.ok(
      file.language.toLowerCase() === entry.code || new RegExp(`^${entry.code}-[A-Z][a-z]{3}$`).test(file.language),
      `${entry.code}: its file says it is ${file.language}`
    );
    // Only what the README names.
    for (const key of Object.keys(file)) assert.ok(["language", "dir", "sentenceEnd", "texts", "symbols", "cards", "machine"].includes(key), `${entry.code}: ${key}`);
    // Its interface is a machine's translation: the footer says so only then.
    assert.equal(file.machine, true, `${entry.code}: machine`);
  }
});

test("every text of the interface in a file is one the site's code asks for, and a text with a count has the language's forms", () => {
  const asked = interfaceTexts();
  assert.deepEqual(asked.problems, []);
  const plain = new Set(asked.texts.filter((entry) => entry.kind !== "plural").map((entry) => entry.text));
  const counted = new Map(asked.texts.filter((entry) => entry.kind === "plural").map((entry) => [entry.text, entry.one]));
  const ones = new Set(counted.values());
  for (const [code, file] of files) {
    const forms = new Intl.PluralRules(file.language).resolvedOptions().pluralCategories;
    for (const [key, value] of Object.entries(file.texts)) {
      assert.ok(plain.has(key) || counted.has(key) || ones.has(key), `${code}: the site asks for no text "${key}"`);
      if (counted.has(key)) {
        assert.deepEqual(Object.keys(value).sort(), [...forms].sort(), `${code}: the forms of "${key}"`);
        for (const form of Object.values(value)) assert.ok(has(form), `${code}: a form of "${key}"`);
      } else assert.ok(has(value), `${code}: "${key}"`);
    }
    // What the site asks for and the file leaves out is shown in English:
    // the sentences that stay English on purpose and the ones no file has
    // yet, and no other.
    const left = [...plain, ...counted.keys(), ...ones].filter((key) => file.texts[key] === undefined);
    assert.deepEqual(left.sort(), [...STAY_ENGLISH, ...NOT_YET].sort(), `${code}: texts of the interface without a translation`);
    // A symbol is named by its picture's file.
    const icons = new Set(readdirSync(url("src/assets/icons")).map((name) => name.replace(/\.\w+$/, "")));
    for (const [name, word] of Object.entries(file.symbols)) assert.ok(icons.has(name) && has(word), `${code}: the symbol ${name}`);
  }
});

// No file holds a text of a printed edition: every text a file gives a card
// is a machine's and is named in the card's `m`. So every card with a text
// in a language has the ⓘ, its box names each of its texts, and no box says
// "The other texts on this card are from the printed edition." The day a
// printed edition's texts come into a file, those texts are in neither
// list, and this test changes with them.
test("every text a file gives a card is the site's card's and is named in the card's `m`: none is from a printed edition", () => {
  for (const [code, file] of files) {
    for (const [id, over] of Object.entries(file.cards)) {
      const entry = byId.get(id);
      assert.ok(entry, `${code}: the site has no entry ${id}`);
      const texts = textsOf(entry);
      const m = over.m ?? [];
      const c = over.c ?? {};
      for (const key of Object.keys(over)) {
        if (key === "m" || key === "c") continue;
        const text = texts.find((one) => one.key === key);
        assert.ok(text && has(text.english), `${code}, ${id}: the site's entry has no text "${key}" to replace`);
        assert.ok(has(given(over, text)), `${code}, ${id}: "${key}" is no text`);
        // A name stays English here.
        assert.ok(!text.name, `${code}, ${id}: a name`);
        assert.ok(m.includes(namedBy(key)) || namedBy(key) in c, `${code}, ${id}: "${key}" is in neither \`m\` nor \`c\``);
      }
      // And nothing is named that the file does not give.
      for (const key of [...m, ...Object.keys(c)]) assert.ok(texts.some((text) => namedBy(text.key) === key && has(given(over, text))), `${code}, ${id}: \`m\` or \`c\` names "${key}"`);
      assert.equal(new Set(m).size, m.length, `${code}, ${id}: \`m\` names a text twice`);
      assert.deepEqual(c, CREDITS[id]?.[code] ?? {}, `${code}, ${id}: a credit`);
      assert.equal("c" in over, false, `${code}, ${id}: no text of this site has a credit`);
      // As the site reads it (src/i18n/provenance.mjs): every text the
      // note can name is named, and none is left for the printed edition.
      const kinds = Object.fromEntries(texts.map((text) => [text.key, text.note]));
      const { named, printed } = provenanceOf(over, kinds);
      assert.equal(printed, false, `${code}, ${id}: a text that the note would call the printed edition's`);
      assert.deepEqual(named.map((row) => row.from), named.map(() => "machine"), `${code}, ${id}`);
      assert.ok(named.length > 0, `${code}, ${id}: a card with a text and no note`);
    }
  }
});

test("an entry of the list offers its language in a sentence of its own, and names no printed edition and no reader", () => {
  for (const entry of list) {
    for (const key of Object.keys(entry)) assert.ok(["code", "name", "english", "rulings", "state", "offer", "dir"].includes(key), `${entry.code}: ${key}`);
    for (const key of ["name", "english", "offer"]) assert.ok(has(entry[key]), `${entry.code}: ${key}`);
    // The sentence is whole: no value is left to be put in.
    assert.doesNotMatch(entry.offer, /[{}]/, entry.code);
    // Nobody has read a file and none holds a printed text, so no language
    // is shown by itself: `edition` and `read` are facts for the owner to set.
    assert.equal("edition" in entry || "read" in entry, false, `${entry.code}: edition or read`);
    // The site has no rulings, so no language has a rulings file.
    assert.equal(entry.rulings, RULING_IDS !== null && existsSync(url(`public/i18n/${entry.code}.rulings.js`)), `${entry.code}: rulings`);
    assert.equal(entry.rulings, false, entry.code);
  }
});

// ---- The state, by count

// A language ships while at most 2 in 100 of the card texts that have a
// word are left in English by its file; over that it is listed: in the
// picker with the tag "partly translated", and neither shown nor offered to
// a browser that asks for it. Each English text counts once, however many
// cards have it. A name does not count (names stay English here), and
// neither does a text of symbols only, which has no word to translate.
const LIMIT = 2;
const hasAWord = (english) => /\p{L}/u.test(String(english).replace(/\[[^[\]]{1,30}\]/g, " "));
function countOf(file) {
  const worded = new Map();
  for (const entry of ENTRIES)
    for (const text of textsOf(entry)) {
      if (text.name || !has(text.english) || !hasAWord(text.english)) continue;
      const id = `${text.kind}\n${text.english}`;
      worded.set(id, (worded.get(id) ?? true) && has(given(file.cards[entry.id], text)));
    }
  return { worded: worded.size, english: [...worded.values()].filter((inFile) => !inFile).length };
}
const stateOf = ({ worded, english }) => (100 * english > LIMIT * worded ? "listed" : "shipped");

test("a language is shipped while at most 2 in 100 of its card texts are left in English, and listed over that", () => {
  assert.deepEqual([stateOf({ worded: 100, english: 2 }), stateOf({ worded: 100, english: 3 }), stateOf({ worded: 171, english: 3 }), stateOf({ worded: 171, english: 4 })], ["shipped", "listed", "shipped", "listed"]);
  for (const entry of list) {
    const count = countOf(files.get(entry.code));
    assert.equal(entry.state, stateOf(count), `${entry.code}: ${count.english} of ${count.worded} card texts are left in English`);
  }
  // The count itself: the same file with the abilities of every tenth
  // entry taken out is over the line.
  const [first] = list;
  const cardsLeft = Object.fromEntries(Object.entries(files.get(first.code).cards).map(([id, over], index) => [id, index % 10 ? over : { ...over, ability: undefined }]));
  const thinned = countOf({ cards: cardsLeft });
  assert.ok(thinned.english > countOf(files.get(first.code)).english + 5);
  assert.equal(stateOf(thinned), "listed");
});

// ---- What the README and NOTICE say of them

// A language's file holds the publisher's card texts in translation, which
// the MIT licence does not cover: NOTICE and the README's licence section
// name each file with the game's content.
test("NOTICE and the README's licence section name each language's file with the game's content", () => {
  const notice = read("NOTICE");
  const section = read("README.md").split(/^## Licence and credits$/m)[1] ?? "";
  const named = (text) => [...text.matchAll(/public\/i18n\/([\w.-]+\.js)/g)].map(([, name]) => name).sort();
  const expected = list.flatMap((entry) => [`${entry.code}.js`, ...(entry.rulings ? [`${entry.code}.rulings.js`] : [])]).sort();
  assert.deepEqual(named(notice), expected, "NOTICE");
  assert.deepEqual(named(section), expected, "README");
  for (const text of [notice, section]) assert.match(text, /machine translation that no person has read/);
});

test("the README's table of languages says of each what the list and the count say", () => {
  const rows = [...read("README.md").matchAll(/^\| ([^|]+) \| ([^|]+) \| `([\w-]+)` \| (shipped|listed) \| (\d+) of (\d+) \|$/gm)].map(([, name, english, code, state, left, worded]) => ({
    name,
    english,
    code,
    state,
    count: { worded: Number(worded), english: Number(left) },
  }));
  assert.deepEqual(
    rows,
    list.map((entry) => ({ name: entry.name, english: entry.english, code: entry.code, state: entry.state, count: countOf(files.get(entry.code)) }))
  );
});
