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

/** The ids of everything in `cardIndex` that matches `text`. */
export const searchIds = (cardIndex, text) => [
  ...new Set(
    cardIndex
      .search(text)
      .reduce((acc, item) => [...acc, ...item.result], [])
  ),
];
