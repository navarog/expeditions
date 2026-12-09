// A card's number and the emblem it is printed on (`.worker:has(+ .card-id)`
// in src/card/Card.css). An item, a quest and a meteorite print their number
// in white digits in the lower left corner, on the lower rim of the round
// emblem with the worker. The number hangs from the lower edge of the row
// that holds the emblem and the ability's box, and the emblem stood in the
// middle of that row. So where the box was higher than the emblem (an
// ability of four lines or more) the emblem stood above the row's lower
// edge, by half of what the box was higher, and the number did not follow:
// its digits stood under the emblem, on the card's picture and on the
// ability's light box and its white border, white on beige. The emblem of
// a card with a number now stands on the row's lower edge whatever the
// box's height, and the number on its rim as on a card with a low box.
//
// Held here at 1280x800 and 390x844, by the layout, for every card that
// prints a number, in English and in every language of
// e2e/languages.site.mjs: the emblem's lower edge is the row's; the number's
// box ends 2cqw under it and begins 10cqw from the emblem's left edge, as
// `.card-id` says; each to half a pixel. One measure says all of it
// (`numbersOf`). Each of these tests ends by showing that the measure sees:
// a number 3 px lower and an emblem 3 px higher are found on every card.
//
// Two more cases have abilities in made-up words on the items: of four
// lines and of five. Each first shows its ground: every box is higher than
// its emblem, and with the rule taken away every emblem stands above the
// row's lower edge and every number too far under its emblem.
//
// What it does not see: what is drawn behind the digits. It reads boxes and
// no pixel, so an emblem with a lighter rim or a card with a lighter
// picture passes. Nor a window of another size than those it opens, another
// browser, or a browser that does not know `:has()`, where the emblem
// stands where it stood. A starting card has no number: its emblem stays
// in the middle of its row, and is not looked at.
import { readFileSync } from "node:fs";
import * as fixtures from "./fixtures.mjs";
import ships from "./languages.site.mjs";
import { CODE, languageFile, speak } from "./made-up-language.mjs";

const { test, expect, expectHealthyPage, pageAtRest } = fixtures;

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const CARDS = JSON.parse(read("src/assets/cards.json"));
// The cards that print a number: the items, the quests and the meteorites.
const NUMBERED = CARDS.filter((card) => card.number);
const ITEMS = CARDS.filter((card) => card.type === "item");
// The list with those three kinds alone.
const VIEW = "kind=item,meteorite,quest";
// The tag a language's page has (`language` in its file, which is data and no code).
const tagOf = (code) => JSON.parse(read(`public/i18n/${code}.js`).replace(/^export default /, "").replace(/;\n$/, "")).language;
const LANGUAGES = [{ code: "en", tag: "en" }, ...ships.languages.map(({ code }) => ({ code, tag: tagOf(code) }))];

// How far a box may stand from its place, in px.
const OVER = 0.5;
// Where `.card-id` puts the number, in hundredths of the width of the
// card's inside (cqw): its lower edge under the lower edge of the row, and
// its left edge from the row's left edge. The emblem begins at the row's
// left edge and, by the rule held here, ends at its lower edge.
const UNDER = 2;
const ACROSS = 10;

const shown = (page) => page.locator(".cards-container .card");

/**
 * Every card on the page that prints a number, by the layout, in px of the
 * window: the row with the emblem and the ability, the emblem, the
 * ability's box and the number's box, the lines of the ability, and the
 * width of the card's inside. The list is first scrolled to its end, since
 * it grows as it is scrolled.
 */
async function numbersOf(page, count) {
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await shown(page).count()).toBe(count);
  }).toPass();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await pageAtRest(page);
  return page.evaluate(() => {
    const box = (element) => {
      const r = element.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, height: r.height };
    };
    return [...document.querySelectorAll(".cards-container .card")]
      .filter((card) => card.querySelector(".card-id"))
      .map((card) => {
        const row = card.querySelector(".lower-container");
        const ability = row.querySelector(".ability");
        const text = ability.firstElementChild;
        const height = parseFloat(getComputedStyle(text).lineHeight);
        // The lines: the letters and symbols that stand at one height.
        const middles = [...text.querySelectorAll("img")].map((img) => (box(img).top + box(img).bottom) / 2);
        const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
        const one = document.createRange();
        for (let node = walker.nextNode(); node; node = walker.nextNode())
          for (let at = 0; at < node.length; at++) {
            if (/\s/.test(node.data[at])) continue;
            one.setStart(node, at);
            one.setEnd(node, at + 1);
            const place = box(one);
            if (place.right > place.left) middles.push((place.top + place.bottom) / 2);
          }
        const lines = [];
        for (const middle of middles.sort((a, b) => a - b)) if (!lines.some((other) => Math.abs(other - middle) < height / 2)) lines.push(middle);
        const style = getComputedStyle(card);
        return {
          number: card.querySelector(".card-id").textContent.trim(),
          name: card.querySelector(".name").textContent.trim(),
          text: ability.textContent,
          lines: lines.length,
          emblems: row.querySelectorAll(".worker").length,
          numbers: card.querySelectorAll(".card-id").length,
          row: box(row),
          emblem: box(row.querySelector(".worker")),
          box: box(ability),
          id: box(card.querySelector(".card-id")),
          // The width of the card's inside: 100cqw.
          width: box(card).right - box(card).left - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth) - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
        };
      });
  });
}

const px = (length) => `${length.toFixed(1)} px`;
const said = (cards, wrong, what) => cards.filter(wrong).map((card) => `${card.number} ${card.name}: ${what(card)}`);
/** How far the emblem's lower edge is above the row's. */
const up = (card) => card.row.bottom - card.emblem.bottom;
/** How far the number's box is from its place against the emblem: down and across. */
const off = (card) => ({
  down: card.id.bottom - card.emblem.bottom - (UNDER * card.width) / 100,
  across: card.id.left - card.emblem.left - (ACROSS * card.width) / 100,
});
/** The cards whose box is higher than the emblem. */
const high = (cards) => cards.filter((card) => card.box.height > card.emblem.height);

/** The cards whose emblem does not stand on the row's lower edge. */
const emblemOffEdge = (cards) =>
  said(
    cards,
    (card) => Math.abs(up(card)) > OVER,
    (card) => `the emblem's lower edge is ${px(up(card))} above the row's (${card.lines} lines, the box ${px(card.box.height)} high, the emblem ${px(card.emblem.height)})`
  );
/** The cards whose number does not stand on its emblem where `.card-id` puts it. */
const numberOffEmblem = (cards) =>
  said(
    cards,
    (card) => Math.abs(off(card).down) > OVER || Math.abs(off(card).across) > OVER,
    (card) => `the number's box ends ${px(card.id.bottom - card.emblem.bottom)} under the emblem's lower edge and begins ${px(card.id.left - card.emblem.left)} from its left edge; its place is ${px((UNDER * card.width) / 100)} under and ${px((ACROSS * card.width) / 100)} from the left (${card.lines} lines)`
  );

/** Everything that holds of a card's number and its emblem, whatever the ability. */
function expectNumberOnEmblem(cards) {
  expect(cards.filter((card) => card.emblems !== 1 || card.numbers !== 1).map((card) => `${card.number} ${card.name}`), "cards without one emblem and one number").toEqual([]);
  expect(emblemOffEdge(cards)).toEqual([]);
  expect(numberOffEmblem(cards)).toEqual([]);
}

/** Adds rules to the page; gives a way to take them out again. */
async function withRules(page, rules) {
  const style = await page.addStyleTag({ content: rules });
  return () => style.evaluate((element) => element.remove());
}
// The mend, taken away: the emblem in the middle of its row, as it stood.
const IN_THE_MIDDLE = ".worker:has(+ .card-id) { margin-bottom: auto; }";

/** The controls of the measure: it finds a number that is 3 px lower and an emblem that is 3 px higher, on every card. */
async function measureSees(page, count) {
  let undo = await withRules(page, ".card-id { translate: 0 3px; }");
  let cards = await numbersOf(page, count);
  expect(numberOffEmblem(cards).length, "cards found with a number that was moved down by 3 px").toBe(cards.length);
  expect(emblemOffEdge(cards), "and no emblem off its edge for that").toEqual([]);
  await undo();
  undo = await withRules(page, ".worker { translate: 0 -3px; }");
  cards = await numbersOf(page, count);
  expect(emblemOffEdge(cards).length, "cards found with an emblem that was moved up by 3 px").toBe(cards.length);
  expect(numberOffEmblem(cards).length, "of them, with the number too far under it").toBe(cards.length);
  await undo();
}

// ---- English and the languages the site ships

for (const { code, tag } of LANGUAGES)
  test(`${code}: every card's number stands on the lower rim of its emblem, and the emblem on the lower edge of its row`, async ({ page }) => {
    await page.goto(`./?${VIEW}${code === "en" ? "" : `&lang=${code}`}`);
    await expect(page.locator("html")).toHaveAttribute("lang", tag);
    const cards = await numbersOf(page, NUMBERED.length);
    // Every card that prints a number is looked at: the items, the quests and the meteorites.
    expect(cards.map((card) => card.number).sort()).toEqual(NUMBERED.map((card) => card.number).sort());
    expectNumberOnEmblem(cards);
    await measureSees(page, NUMBERED.length);
    expectNumberOnEmblem(await numbersOf(page, NUMBERED.length));
    expectHealthyPage(page);
  });

// ---- Made-up texts

// Words of no language, in the letters the shipped languages are written in.
const WORDS = "zarvun tel mirka dovash, prin ulket so brandovi nolt varesh, olmek ruvi spanthe del gundar".split(" ");
/** A text of made-up words, `length` letters long or a word longer. */
const words = (length) => {
  let text = "";
  for (let index = 0; text.length < length; index++) text += `${text ? " " : ""}${WORDS[index % WORDS.length]}`;
  return `${text[0].toUpperCase()}${text.slice(1)}`;
};
// A short word. From text to text there is one more of them behind the
// stem, up to five, so the last lines end at several places along the box.
const SHORT = "ti";
/** Thirty texts, one for each item: `stem`, up to five short words, and a full stop. */
const texts = (stem) => new Map(ITEMS.map((card, index) => [card.id, `${stem}${` ${SHORT}`.repeat(index % 6)}.`]));
const fileOf = (abilities) => languageFile({ cards: Object.fromEntries([...abilities].map(([id, ability]) => [id, { ability }])) });

// The length of the stem, in letters, that gives an ability of so many lines
// with none to five short words behind it, at both window sizes: texts of
// 121 to 136 letters and of 163 to 178. (In these words four lines are
// 116 to 142 letters at least, and five are 158 to 194.)
const STEMS = { 4: 120, 5: 162 };

for (const [lines, name] of [
  [4, "four"],
  [5, "five"],
])
  test(`made-up abilities of ${name} lines: the emblem stays on the lower edge of its row, and the number on its rim`, async ({ page }) => {
    const abilities = texts(words(STEMS[lines]));
    await speak(page, { file: fileOf(abilities) });
    await page.goto(`./?lang=${CODE}&kind=item`);
    await expect(page.locator("html")).toHaveAttribute("lang", CODE);
    const cards = await numbersOf(page, ITEMS.length);
    expect(Object.fromEntries(cards.map((card) => [card.number, card.text]))).toEqual(Object.fromEntries(ITEMS.map((card) => [card.number, abilities.get(card.id)])));
    // The ground: every ability has that many lines, in a box higher than the emblem beside it.
    expect(cards.map((card) => card.lines)).toEqual(cards.map(() => lines));
    expect(high(cards).length, "abilities in a box higher than the emblem").toBe(ITEMS.length);
    // And with the rule taken away, every emblem stands in the middle of its
    // row, above the row's lower edge, and every number too far under it.
    const undo = await withRules(page, IN_THE_MIDDLE);
    const before = await numbersOf(page, ITEMS.length);
    expect(emblemOffEdge(before).length, "emblems above the row's lower edge without the rule").toBe(ITEMS.length);
    expect(numberOffEmblem(before).length, "numbers too far under their emblem without the rule").toBe(ITEMS.length);
    await undo();
    expectNumberOnEmblem(cards);
    expectNumberOnEmblem(await numbersOf(page, ITEMS.length));
    expectHealthyPage(page);
  });
