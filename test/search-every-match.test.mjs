// The text search shows every entry that holds the text (src/search/textSearch.mjs).
// FlexSearch hands back at most 100 matches for each field unless it is told
// a number, and a short text is in more entries than that: before the search
// named a number of its own, "e" showed 118 of the 122 entries the site had
// then, and "gain" 103 of 106: it left out Recon Drone, Repair a Damaged Mech and Mox (the entries
// with the ids 31, 71 and 103). Run with `npm run test:data`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createIndex, searchIds } from "../src/search/textSearch.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(`../src/assets/${name}`, import.meta.url)));
const entries = [...load("cards.json"), ...load("mechs.json")];
const FIELDS = ["name", "ability", "meld", "benefit", "number"];
const index = createIndex();
entries.forEach((entry) => index.add(entry));

// The entries with `text` in one of the searched fields, whatever the case.
const holding = (text) =>
  entries.filter((entry) => FIELDS.some((field) => String(entry[field] ?? "").toLowerCase().includes(text))).map((entry) => entry.id);

test("a short text is in more than 100 entries, so the cut-off would show", () => {
  assert.ok(holding("e").length > 100, `"e" is in ${holding("e").length} entries`);
});

for (const text of ["e", "t", "a", "o", "gain", "you", "0", "1"]) {
  test(`“${text}” shows every entry that holds it`, () => {
    const shown = new Set(searchIds(index, text));
    const missing = holding(text).filter((id) => !shown.has(id));
    assert.deepEqual(missing.map((id) => entries.find((entry) => entry.id === id).name), []);
  });
}
