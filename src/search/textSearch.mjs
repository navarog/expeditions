// The text search: a FlexSearch index over the name, ability, meld and benefit
// text and the number of every card and mech. Kept out of Search.jsx so that
// `npm run test:data` can run the very same search in Node
// (test/typo-search.test.mjs).
import FlexSearch from "flexsearch";

/** An empty index; Search.jsx fills it with the cards, then the mechs. */
export function createIndex() {
  return FlexSearch.Document({
    tokenize: "full",
    document: {
      id: "id",
      index: ["name", "ability", "meld", "benefit", "number"],
    },
  });
}

// FlexSearch hands back at most 100 matches for each field unless it is
// told a number. The site lists more entries than that, and a short text
// ("e", "gain") is in most of them: without a number of its own the list
// left some out. No list of this site comes near this one.
const EVERY_MATCH = 100000;

/** The ids of everything in `cardIndex` that matches `text`. */
export const searchIds = (cardIndex, text) => [
  ...new Set(
    cardIndex
      .search(text, { limit: EVERY_MATCH })
      .reduce((acc, item) => [...acc, ...item.result], [])
  ),
];
