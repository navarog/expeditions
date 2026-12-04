// What the site lists, in the language shown: the cards and mechs with the
// language's texts laid over the English ones by the card's id, and, for a
// language other than English, a text index and a name guesser made from
// those, so the search finds what is on screen. App hands this to
// handleSearch as its state.
import cards from "../assets/cards.json";
import mechs from "../assets/mechs.json";
import { layOver } from "../i18n/i18n.mjs";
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

const made = new WeakMap();

/** The catalogue for a language's file; the English one when there is none. */
export function catalogueIn(file) {
  if (!file) return english;
  if (!made.has(file)) {
    const over = file.cards || {};
    const allCards = everything.map((card) => layOver(card, over[card.id], textsOf(card)));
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
