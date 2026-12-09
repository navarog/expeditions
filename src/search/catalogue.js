// What the site lists, in the language shown: the cards and mechs with the
// language's texts laid over the English ones by the card's id, and, for a
// language other than English, a text index and a name guesser made from
// those, so the search finds what is on screen. App hands this to
// handleSearch as its state.
import cards from "../assets/cards.json";
import mechs from "../assets/mechs.json";
import { layOver } from "../i18n/i18n.mjs";
import { withNote } from "../i18n/provenance.mjs";
import { nameSuggester } from "../suggest/suggest.mjs";
import { createIndex, searchIds } from "./textSearch.mjs";

// Cards are looked up by id, so ids must match positions in this list.
const everything = [...cards, ...mechs].sort((a, b) => a.id - b.id);

const english = { allCards: everything };

// The texts of a card a language can replace. What an item gives is a text;
// what a quest gives is a list of symbols, so only an item's `benefit` is
// one. Everything else stays as the English card has it.
const TEXTS = ["name", "ability", "meld", "note"];
const textsOf = (card) => (card.type === "item" ? [...TEXTS, "benefit"] : TEXTS);

// What a card's note about its translation calls each of those texts
// (src/i18n/provenance.mjs), by the key a language's file has it under.
// A card has at most one text besides its name and its ability: what a
// meteorite gives when melded, a mech's note, or what an item gives.
const CARD_TEXTS = { name: "name", ability: "ability", meld: "text", note: "text" };
const ITEM_TEXTS = { name: "name", ability: "ability", benefit: "text" };

// A name stays English on this site, and nothing says of a name that it is
// English. Any other text a language does not carry is another matter: the
// page draws it as the English page does and says that it is English
// (src/i18n/provenance.mjs).
const NAMES = ["name"];

// The card in a language, with what the language says of where its texts
// came from kept for the note, and which of them it left in English.
const withItsNote = (card, over) =>
  withNote(card, layOver(card, over, textsOf(card)), over, {
    kinds: card.type === "item" ? ITEM_TEXTS : CARD_TEXTS,
    text: (entry, key) => entry[key],
    title: card.name,
    lay: (rest) => layOver(card, rest, textsOf(card)),
    names: NAMES,
  });

const made = new WeakMap();

/** The catalogue for a language's file; the English one when there is none. */
export function catalogueIn(file) {
  if (!file) return english;
  if (!made.has(file)) {
    const over = file.cards || {};
    const allCards = everything.map((card) => withItsNote(card, over[card.id]));
    const index = createIndex();
    allCards.forEach((card) => index.add(card));
    made.set(file, {
      allCards,
      searchText: (text) => searchIds(index, text),
      names: nameSuggester(allCards),
    });
  }
  return made.get(file);
}
