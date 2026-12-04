// Three names and one sentence as the cards print them, and what the page's
// search shows for them. Run with `npm run test:data`.
//
// Item 012 prints its name in two words, AWAKENED SHARD. Quests 055 and 063
// print TARKOVSKY’S with the typographic apostrophe, like every other
// apostrophe in the card text. Item 002 prints "guile" with a small letter in
// "decrease your guile to 3", as item 013 does with "power".
//
// A visitor types the apostrophe of the keyboard, or none, and may have learnt
// the name of item 012 as one word, so the search is checked with those too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createIndex, searchIds } from "../src/search/textSearch.mjs";
import { nameSuggester, suggestIds } from "../src/suggest/suggest.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(`../src/assets/${name}`, import.meta.url)));
const cards = load("cards.json");
const mechs = load("mechs.json");

// The page's whole search with the panel at its defaults, as `show` in
// test/typo-search.test.mjs: the text index, and only when it finds nothing
// at all, the closest names (handleSearch in src/search/Search.jsx).
const index = createIndex();
[...cards, ...mechs].forEach((entry) => index.add(entry));
const entries = [...cards, ...mechs].sort((a, b) => a.id - b.id);
const typeOrder = { character: 0, companion: 0, item: 1, meteorite: 2, quest: 3, mech: 4 };
const order = (a, b) =>
  typeOrder[a.type] - typeOrder[b.type] || a.number - b.number || a.team - b.team || a.id - b.id;
const names = nameSuggester(entries);
const show = (text) => {
  const hits = searchIds(index, text);
  if (text && !hits.length) return suggestIds(names, text, () => true);
  return { ids: [...hits].sort((a, b) => order(entries[a], entries[b])), guess: false };
};

/** What the page lists for `text`, as "number name", and whether it says it guessed. */
const shown = (text) => {
  const { ids, guess } = show(text);
  return { cards: ids.map((id) => `${entries[id].number} ${entries[id].name}`), guess };
};

const byNumber = (number) => {
  const found = cards.filter((card) => card.number === number);
  assert.equal(found.length, 1, `cards with the number ${number}`);
  return found[0];
};

// Every start of `text`, as it is typed one key at a time.
const keyByKey = (text) => Array.from(text, (_, i) => text.slice(0, i + 1));

const SHARD = "012 Awakened Shard";
const QUESTS = ["055 Learn about Tarkovsky’s Expedition", "063 Track Tarkovsky’s Trail"];

test("item 012 is Awakened Shard, in two words", () => {
  assert.equal(byNumber("012").name, "Awakened Shard");
});

test("quests 055 and 063 have the printed apostrophe in their names", () => {
  assert.equal(byNumber("055").name, "Learn about Tarkovsky’s Expedition");
  assert.equal(byNumber("063").name, "Track Tarkovsky’s Trail");
});

test("item 002 says guile with a small letter, as item 013 says power", () => {
  assert.equal(byNumber("002").ability, "Whenever you have 10x[Guile], you may decrease your guile to 3 and gain $3.");
  assert.match(byNumber("013").ability, /decrease your power to 3/);
});

for (const text of ["awakened shard", "awakened", "shard", "awakenedshard"]) {
  test(`“${text}” shows item 012 and nothing else, without the guess note`, () => {
    assert.deepEqual(shown(text), { cards: [SHARD], guess: false });
  });
}

for (const text of ["tarkovsky's", "tarkovsky’s", "tarkovsky", "tarkovskys"]) {
  test(`“${text}” shows quests 055 and 063 and nothing else, without the guess note`, () => {
    assert.deepEqual(shown(text), { cards: QUESTS, guess: false });
  });
}

test("item 012 is on the list at every key, typed in two words or in one", () => {
  for (const text of [...keyByKey("awakened shard"), ...keyByKey("awakenedshard")]) {
    assert.ok(shown(text).cards.includes(SHARD), `“${text}” does not show item 012`);
  }
});

test("quests 055 and 063 are on the list at every key, with either apostrophe or none", () => {
  for (const text of [...keyByKey("tarkovsky's trail"), ...keyByKey("tarkovsky’s"), ...keyByKey("tarkovskys")]) {
    const list = shown(text).cards;
    // From the first letter of "trail" on, the text is the name of quest 063 alone.
    const wanted = text.includes(" t") ? QUESTS.slice(1) : QUESTS;
    for (const quest of wanted) assert.ok(list.includes(quest), `“${text}” does not show ${quest}`);
  }
});
