// What e2e/kept-in-browser.spec.mjs needs to know of this site. The spec is
// the same in wyrmsearch, finsearch and expeditions; this file is each
// site's own.
export default {
  // A word that many entries hold, for a search.
  word: "gain",
  // Searches that narrow the list to one entry or to a few: a character by
  // name, and a word of a few abilities.
  finds: ["Akiko", "Vanquish"],
  // The count chips that show one kind alone, by their place in the row:
  // the items, the mechs.
  kindsAlone: [1, 4],
  // The site never named the search text `q`: in an address it is a
  // parameter of others.
  oldLinks: false,
  // Nothing hangs on a card of this site that opens on a press.
  opens: [],
};
