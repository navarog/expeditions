// This site's part of e2e/translation-note.spec.mjs: the made-up language
// with what a language's file says of where its texts came from
// (src/i18n/provenance.mjs), and the cards the tests look at. Every other
// card has the made-up texts with nothing said of them, which is how a
// file gives the texts of a printed edition: such a card has no note.
import { readdirSync, readFileSync } from "node:fs";
import { languageFile, madeUp, madeUpCardText } from "./made-up-language.mjs";

const readJson = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const cards = [...readJson("src/assets/cards.json"), ...readJson("src/assets/mechs.json")];

// Where the texts of a few cards came from, by the card's id.
const FROM = {
  0: { m: ["name", "ability"] },
  1: { m: ["ability"] },
  2: { c: { name: "Wikidata" } },
  4: { c: { ability: "Tuesday table" } },
  12: { m: ["benefit"] },
  37: { m: ["ability", "meld"] },
  62: { m: ["name"] },
  115: { m: ["note"] },
};

const cardTexts = Object.fromEntries(
  cards.map((card) => [
    card.id,
    {
      name: madeUp(card.name),
      ability: madeUpCardText(card.ability),
      ...(card.meld && { meld: madeUpCardText(card.meld) }),
      ...(card.note && { note: madeUpCardText(card.note) }),
      ...(card.type === "item" && { benefit: madeUpCardText(card.benefit) }),
      ...FROM[card.id],
    },
  ])
);

const file = languageFile({
  // A symbol is named by its file in src/assets/icons.
  symbols: readdirSync(new URL("../src/assets/icons", import.meta.url)).map((name) => name.replace(/\.\w+$/, "")),
  cards: cardTexts,
});

const card = (id) => cards.find((entry) => entry.id === id);
// A card stands in the list by itself, and in a place of its own where it has a note.
const places = (page) => page.locator(".cards-container > *");
const exactly = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
// A card's place, by the name it is shown under (in capitals).
const named = (id) => (page) => places(page).filter({ has: page.locator(".name", { hasText: exactly(madeUp(card(id).name)) }) });
const NAME = ".middle-column .name";
const ABILITY = ".lower-container .ability";

export default {
  file,
  // The picture of a note: the first cards.
  shot: "",
  places,
  // The cards' own boxes, in the list's order.
  faces: (page) => page.locator(".cards-container .card"),
  // Nothing else hangs on a card's corner here.
  otherMarks: "",
  // How many of the first cards of the list have a note: the cards 0, 1, 2 and 4.
  inTheList: { view: "", notes: 4, among: 5 },
  cards: [
    {
      name: "a character whose name and ability a machine translated",
      view: "",
      place: named(0),
      id: 0,
      title: "Akiko",
      rows: [
        { key: "name", kind: "Name", from: "machine translation", at: NAME, current: madeUp(card(0).name) },
        { key: "ability", kind: "Ability", from: "machine translation", at: ABILITY, current: madeUpCardText(card(0).ability) },
      ],
      printed: [],
    },
    {
      name: "a character whose name is credited to Wikidata and whose ability is printed",
      view: "",
      place: named(2),
      id: 2,
      title: "Matthew",
      rows: [{ key: "name", kind: "Name", from: "the species' usual name in this language, from Wikidata", at: NAME, current: madeUp(card(2).name) }],
      printed: [ABILITY],
    },
    {
      name: "a character whose ability players put into words and whose name is printed",
      view: "",
      place: named(4),
      id: 4,
      title: "Anna",
      rows: [{ key: "ability", kind: "Ability", from: "translated by players ({name})", values: { name: "Tuesday table" }, at: ABILITY, current: madeUpCardText(card(4).ability) }],
      printed: [NAME],
    },
    {
      name: "a companion whose ability a machine translated",
      view: "",
      place: named(1),
      id: 1,
      title: "Jiro",
      rows: [{ key: "ability", kind: "Ability", from: "machine translation", at: ABILITY, current: madeUpCardText(card(1).ability) }],
      printed: [NAME],
    },
    {
      name: "an item, of which a machine translated what it gives",
      view: "kind=item",
      place: named(12),
      id: 12,
      title: "Scythe",
      rows: [{ key: "benefit", kind: "Card text", from: "machine translation", at: ".benefit", current: madeUpCardText(card(12).benefit) }],
      printed: [NAME, ABILITY],
    },
    {
      name: "a meteorite whose ability and melded text a machine translated",
      view: "kind=meteorite",
      place: named(37),
      id: 37,
      title: "Mindstone",
      rows: [
        { key: "ability", kind: "Ability", from: "machine translation", at: ABILITY, current: madeUpCardText(card(37).ability) },
        { key: "meld", kind: "Card text", from: "machine translation", at: ".meld", current: madeUpCardText(card(37).meld) },
      ],
      printed: [NAME],
    },
    {
      name: "a quest whose name a machine translated",
      view: "kind=quest",
      place: named(62),
      id: 62,
      title: "Clear the Blockaded Bridge",
      rows: [{ key: "name", kind: "Name", from: "machine translation", at: NAME, current: madeUp(card(62).name) }],
      printed: [ABILITY],
    },
    {
      name: "a mech whose note a machine translated",
      view: "kind=mech",
      place: named(115),
      id: 115,
      title: "Tatanka",
      rows: [{ key: "note", kind: "Card text", from: "machine translation", at: ".mech-note", current: madeUpCardText(card(115).note) }],
      printed: [NAME, ".mech-ability > div:first-child"],
    },
  ],
  // A card that is printed throughout: no note.
  printed: { view: "", place: named(3) },
};
