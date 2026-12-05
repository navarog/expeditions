// What e2e/count-chips.spec.mjs and test/count-chips.test.mjs need to know of
// this site: its count chips in the order they are drawn, with the words the
// page says for each and its name in the address, and searches to try them
// with. The spec and the test are the same in wyrmsearch, finsearch and
// expeditions; this file is each site's own. No Playwright in here, so the
// data test can read it too.
import { readFileSync } from "node:fs";
import { defaultQuery, fromSearchParams, toSearchParams } from "../src/search/address.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const entries = [...read("../src/assets/cards.json"), ...read("../src/assets/mechs.json")];
// The team chip counts the character and the companion cards together.
const kindOf = (entry) =>
  entry.type === "character" || entry.type === "companion" ? "team" : entry.type;

export default {
  // The parameter of the address that lists the kinds in the list.
  param: "kind",
  kinds: [
    { key: "team", address: "team", one: "character or companion card", many: "character and companion cards" },
    { key: "item", address: "item", one: "item card", many: "item cards" },
    { key: "meteorite", address: "meteorite", one: "meteorite card", many: "meteorite cards" },
    { key: "quest", address: "quest", one: "quest card", many: "quest cards" },
    { key: "mech", address: "mech", one: "mech", many: "mechs", tip: "mechs (mech mats, not cards)" },
  ].map((kind) => ({ ...kind, total: entries.filter((entry) => kindOf(entry) === kind.key).length })),

  /** The kind of every entry on screen, in the order of the list. */
  kindsOnScreen: (page) =>
    page.locator(".cards-container .card .type").evaluateAll((types) =>
      types.map(
        (type) =>
          ({ character: "team", companion: "team", "mech mat": "mech" })[type.textContent] ||
          type.textContent
      )
    ),

  // A text that finds one entry, and the kind of that entry.
  one: { text: "Akiko", kind: "team" },
  // A misspelt name: a kind that holds the closest name, and one that holds
  // no name near it.
  typo: { text: "tatnka", kind: "mech", without: "item" },

  // The view's own functions, for the data test: the selection of kinds
  // as the address writes it and reads it back.
  toSearch: (selection) => toSearchParams({ ...defaultQuery(), type: selection }),
  fromSearch: (search) => fromSearchParams(search).type,
  defaultSelection: () => defaultQuery().type,
};
