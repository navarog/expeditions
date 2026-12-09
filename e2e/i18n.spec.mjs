// The site in another language (src/i18n, README "Languages"). The language
// here is made up and lives in the tests, whatever languages the site ships
// (e2e/languages.spec.mjs tries those): e2e/made-up-language.mjs builds it
// from the site's own texts and cards and answers the browser's requests
// for its files. What is tested is the plumbing: every text of the
// interface goes through the lookup, the cards' texts are laid over the
// English ones, `lang` in the address follows the rules, Google's tag
// learns nothing of the language, and a visit in English asks for no
// language's file. Runs at 1280x800 and 390x844; the count chips are tried
// at 1000x800 as well.
import { readdirSync, readFileSync } from "node:fs";
import * as fixtures from "./fixtures.mjs";
import { CODE, SENTENCE_END, languageFile, languageTests, madeUp, madeUpCardText, speak } from "./made-up-language.mjs";

const { test, expect, openFilters, pageAtRest } = fixtures;

const readJson = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const cards = [...readJson("src/assets/cards.json"), ...readJson("src/assets/mechs.json")];

// The language's texts for every card and mech, by its id: name, ability,
// what a meteorite gives when melded, a mech's note, and what an item gives
// (src/search/catalogue.js). What a quest gives is a list of symbols.
const cardTexts = Object.fromEntries(
  cards.map((card) => [
    card.id,
    {
      name: madeUp(card.name),
      ability: madeUpCardText(card.ability),
      ...(card.meld && { meld: madeUpCardText(card.meld) }),
      ...(card.note && { note: madeUpCardText(card.note) }),
      ...(card.type === "item" && { benefit: madeUpCardText(card.benefit) }),
    },
  ])
);

const file = languageFile({
  // A symbol is named by its file in src/assets/icons.
  symbols: readdirSync(new URL("../src/assets/icons", import.meta.url)).map((name) => name.replace(/\.\w+$/, "")),
  cards: cardTexts,
});

const shown = (page) => page.locator(".cards-container .card");
const searchBox = (page) => page.getByRole("textbox");
const inTheLanguage = async (page, address) => {
  await speak(page, { file });
  await page.goto(`./?lang=${CODE}&${address}`);
  await expect(page.locator("html")).toHaveAttribute("lang", CODE);
  await expect(shown(page).first()).toBeVisible();
};
const find = (text) => `find=${encodeURIComponent(text)}`;

languageTests(fixtures, {
  file,
  ready: (page) => shown(page).first(),
  searchBox,
  word: "vanquish",
  short: "kind=mech",
  views: [
    { name: "the first cards, with the panel open and the question shown", address: "", open: openFilters },
    { name: "the meteorites", address: "kind=meteorite" },
    { name: "the quests", address: "kind=quest" },
    {
      name: "the mechs, down to the footer",
      address: "kind=mech",
      open: (page) => expect(page.getByRole("contentinfo")).toBeVisible(),
    },
    {
      name: "the closest names for a misspelt one",
      address: find(madeUp("tatnka")),
      open: (page) => expect(page.locator(".suggestion-note")).toContainText(madeUp("Nothing matches")),
    },
  ],
  // What stays English, by name: a team's number, which the cards print in
  // Roman numerals.
  allow: { selectors: [".team-number"] },
});

// The place that used to read English as a pattern.

test("a meteorite's ability is cut where the language ends a sentence", async ({ page }) => {
  // The lines of each meteorite's ability, as the page breaks them.
  const lines = () => shown(page).locator(".ability").evaluateAll((list) => list.map((ability) => ability.querySelectorAll("br").length));
  await page.goto("./?kind=meteorite");
  await expect(shown(page).first()).toBeVisible();
  const english = await lines();
  expect(Math.max(...english)).toBeGreaterThan(0);
  await pageAtRest(page);

  await inTheLanguage(page, "kind=meteorite");
  expect(await lines()).toEqual(english);
  await expect(shown(page).locator(".ability span").first()).toHaveText(new RegExp(`^${SENTENCE_END}`));
});

// A text the language's file does not carry is the English one, and the
// page draws it as the English page does: cut where English ends a
// sentence, with its symbols named in English, and its element says that it
// is English (src/i18n/provenance.mjs). The made-up language here leaves
// out the ability of one meteorite and has no part for another.
const cut = cards.filter((card) => card.type === "meteorite" && card.ability.split(".").length > 2 && /\[\w/.test(card.ability));
const [lacking, carried, absent] = cut;
const leaving = {
  ...file,
  cards: Object.fromEntries(
    Object.entries(cardTexts)
      .filter(([id]) => Number(id) !== absent.id)
      .map(([id, { ability, ...rest }]) => [id, Number(id) === lacking.id ? rest : { ...rest, ability }])
  ),
};
// How the one card on screen draws its ability, and what its texts' elements say of their language.
const drawn = (page) =>
  shown(page).evaluate((card) => {
    const says = (selector) => {
      const element = card.querySelector(selector);
      return { lang: element.getAttribute("lang"), dir: element.getAttribute("dir"), noted: element.hasAttribute("data-translation") };
    };
    const ability = card.querySelector(".ability");
    return {
      ability: says(".ability"),
      name: says(".name"),
      meld: says(".meld"),
      lines: ability.querySelectorAll("br").length,
      symbols: [...ability.querySelectorAll("img")].map((symbol) => symbol.alt),
      html: ability.innerHTML,
    };
  });
const NOTHING_SAID = { lang: null, dir: null, noted: false };
const ENGLISH_TEXT = { lang: "en", dir: "ltr", noted: false };

test("an ability the language does not carry is drawn as the English page draws it and says that it is English, and one it carries is not", async ({ page }) => {
  // The English page: the ability cut at its full stops, and no word about a language on any element.
  const english = {};
  for (const card of [lacking, carried, absent]) {
    await page.goto(`./?${find(card.name)}&kind=meteorite`);
    await expect(shown(page)).toHaveCount(1);
    english[card.id] = await drawn(page);
    expect([english[card.id].ability, english[card.id].name, english[card.id].meld]).toEqual([NOTHING_SAID, NOTHING_SAID, NOTHING_SAID]);
    expect(english[card.id].lines).toBeGreaterThan(0);
    expect(english[card.id].symbols.length).toBeGreaterThan(0);
  }
  await pageAtRest(page);

  await speak(page, { file: leaving });
  const inTheLanguageOf = async (address) => {
    await page.goto(`./?lang=${CODE}&${address}&kind=meteorite`);
    await expect(page.locator("html")).toHaveAttribute("lang", CODE);
    await expect(shown(page)).toHaveCount(1);
    return drawn(page);
  };

  // The ability the file leaves out: English, drawn to the letter as on the English page.
  const left = await inTheLanguageOf(find(madeUp(lacking.name)));
  expect(left.ability).toEqual(ENGLISH_TEXT);
  expect(left.lines).toBe(english[lacking.id].lines);
  expect(left.symbols).toEqual(english[lacking.id].symbols);
  expect(left.html).toBe(english[lacking.id].html);
  // The texts the file has for that card are the language's, as they were.
  expect([left.name, left.meld]).toEqual([NOTHING_SAID, NOTHING_SAID]);
  await expect(shown(page).locator(".name")).toHaveText(madeUp(lacking.name.toUpperCase()));

  // An ability the file carries: cut where the language ends a sentence, its symbols named in the language.
  const whole = await inTheLanguageOf(find(madeUp(carried.name)));
  expect(whole.ability).toEqual(NOTHING_SAID);
  expect(whole.lines).toBe(english[carried.id].lines);
  await expect(shown(page).locator(".ability span").first()).toHaveText(new RegExp(`^${SENTENCE_END}`));
  expect(whole.symbols.every((name) => !/[A-Za-z]/.test(name))).toBe(true);

  // A card the file has no part for: its ability and what it gives when melded are English;
  // its name stays English and nothing is said of it, as of every name on this site.
  const none = await inTheLanguageOf(find(absent.name));
  expect([none.ability, none.meld, none.name]).toEqual([ENGLISH_TEXT, ENGLISH_TEXT, NOTHING_SAID]);
  expect(none.html).toBe(english[absent.id].html);

  // None of the three has a note: the file says of no text that it is not the printed edition's.
  await expect(page.locator("[data-translation]")).toHaveCount(0);
});

test("the search looks in the language's texts, and finds as many as the English one", async ({ page }) => {
  const counters = () => page.locator(".search-count").evaluateAll((list) => list.map((counter) => parseInt(counter.innerText, 10)));
  await page.goto(`./?${find("vanquish")}`);
  await expect(shown(page).first()).toBeVisible();
  const english = await counters();
  await pageAtRest(page);

  await inTheLanguage(page, find(madeUp("vanquish")));
  expect(await counters()).toEqual(english);
  // A name is printed in capitals, by the language's own rules.
  const mech = cards.find((card) => card.type === "mech");
  await searchBox(page).fill(madeUp(mech.name));
  await expect(shown(page)).toHaveCount(1);
  await expect(shown(page).locator(".name")).toHaveText(madeUp(mech.name.toUpperCase()));
  // The English word finds nothing in it.
  await searchBox(page).fill("vanquish");
  await expect(shown(page)).toHaveCount(0);
});
