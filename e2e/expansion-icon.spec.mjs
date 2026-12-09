// The expansion's icon on its card (".expansion-icon" in src/card/Card.css).
// Every card and mech mat that is not of the base game draws its
// expansion's icon, "GC" for Gears of Corruption. The icon is a part that is
// placed on the card, so it stands where the card's own box says, and it
// has one place on every entry: at the right edge, under the type symbol.
//
// For English and for every language the site ships (the list of
// e2e/languages.site.mjs, so a language that is added later is looked at
// too), on the list with the expansion alone, each entry of the expansion
// has one icon, inside its own card, with nothing of the card on it; its box
// keeps a pixel from the box of every other symbol of the card (the worker,
// the type symbol, the coin, the symbols in a text), from every line of
// every text, and from the mark of the note about a translation. No icon
// lies anywhere else on the page. A language's texts are of other lengths
// than the English ones, which is why each language is looked at.
//
// Each test ends by showing that the check sees. With the icon in the
// card's lower left corner it finds it on the last line of each mech mat's
// text and on the worker symbol of a card; and in English, where a card
// stands in the list by itself, a card that is not the box its parts are
// placed against has its icon on the page and not on the card.
import { readFileSync } from "node:fs";
import { test, expect, expectHealthyPage, pageAtRest } from "./fixtures.mjs";
import ships from "./languages.site.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
// The entries that draw an icon: those that are not of the base game.
const OF_AN_EXPANSION = [...JSON.parse(read("src/assets/cards.json")), ...JSON.parse(read("src/assets/mechs.json"))].filter(
  (entry) => entry.expansion !== "core"
);
// The tag a language's page has (`language` in its file, which is data and no code).
const tagOf = (code) => JSON.parse(read(`public/i18n/${code}.js`).replace(/^export default /, "").replace(/;\n$/, "")).language;
const LANGUAGES = [{ code: "en", tag: "en" }, ...ships.languages.map(({ code }) => ({ code, tag: tagOf(code) }))];

const cards = (page) => page.locator(".cards-container .card");

/**
 * In the page: what is wrong with the icon of each card, as a list of
 * { name, mat, what }: the card's name, whether it is a mech mat, and a
 * sentence. An empty list when every icon stands well.
 */
function faults() {
  const CLEAR = 1;
  const found = [];
  const px = (number) => `${Math.round(number * 10) / 10}px`;
  const box = (element) => element.getBoundingClientRect();
  // How far two boxes are apart; 0 or less where they lie on each other.
  const apart = (a, b) => Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
  for (const card of document.querySelectorAll(".cards-container .card")) {
    const name = card.querySelector(".name").textContent;
    const say = (what) => found.push({ name, mat: card.classList.contains("mech-card"), what });
    const icons = card.querySelectorAll("img.expansion-icon");
    if (icons.length !== 1) {
      say(`${icons.length} icons`);
      continue;
    }
    const icon = icons[0];
    const mine = box(icon);
    if (!icon.naturalWidth || mine.width < 1 || mine.height < 1) say("the icon is not drawn");

    // Inside the card, its border left out.
    const frame = box(card);
    const style = getComputedStyle(card);
    const inner = {
      left: frame.left + parseFloat(style.borderLeftWidth),
      top: frame.top + parseFloat(style.borderTopWidth),
      right: frame.right - parseFloat(style.borderRightWidth),
      bottom: frame.bottom - parseFloat(style.borderBottomWidth),
    };
    const out = Math.max(inner.left - mine.left, inner.top - mine.top, mine.right - inner.right, mine.bottom - inner.bottom);
    if (out > 0.01) say(`the icon is not inside its card, by ${px(out)}`);

    // Clear of every other symbol of the card.
    for (const symbol of card.querySelectorAll("img")) {
      if (symbol === icon) continue;
      const gap = apart(mine, box(symbol));
      if (gap < CLEAR) say(`the icon is ${px(gap)} from the symbol "${symbol.alt}" (${symbol.className})`);
    }

    // Clear of every line of every text of the card.
    const texts = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      if (!text.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const gap = Math.min(...[...range.getClientRects()].map((line) => apart(mine, line)));
      if (gap < CLEAR) say(`the icon is ${px(gap)} from the text "${text.textContent.trim().slice(0, 30)}"`);
    }

    // Clear of the mark of the note about a translation, which stands under the card.
    const mark = card.parentElement.querySelector(":scope > .translation-note-mark");
    if (mark && apart(mine, box(mark)) < CLEAR) say(`the icon is ${px(apart(mine, box(mark)))} from the mark of the note`);

    // Nothing of the card lies on it: the icon is what is at its own middle.
    card.scrollIntoView({ block: "center" });
    const now = box(icon);
    const top = document.elementFromPoint(now.left + now.width / 2, now.top + now.height / 2);
    if (top && top !== icon && top.matches("img.expansion-icon")) say("another card's icon lies on the icon");
    else if (top !== icon) say(`at the icon's middle lies ${top ? `${top.tagName.toLowerCase()}.${top.className}` : "nothing of the page"}`);
  }
  // No icon anywhere but in a card.
  const loose = [...document.querySelectorAll("img.expansion-icon")].filter((icon) => !icon.closest(".cards-container .card")).length;
  if (loose) found.push({ name: "(the page)", mat: false, what: `${loose} icons that are in no card` });
  return found;
}

const sentences = (found) => found.map(({ name, what }) => `${name}: ${what}`);

for (const { code, tag } of LANGUAGES)
  test(`${code}: every entry of the expansion has its icon on its own card, clear of the card's symbols and texts`, async ({ page }) => {
    await page.goto(`./?expansion=gears${code === "en" ? "" : `&lang=${code}`}`);
    await expect(page.locator("html")).toHaveAttribute("lang", tag);
    await expect(cards(page)).toHaveCount(OF_AN_EXPANSION.length);
    await expect(page.locator("img.expansion-icon")).toHaveCount(OF_AN_EXPANSION.length);
    await page.evaluate(() => document.fonts.ready);
    await pageAtRest(page);

    expect(sentences(await page.evaluate(faults)), "icons that do not stand well").toEqual([]);

    // The check sees. The icon in the card's lower left corner lies on the
    // last line of each mech mat's text, and on a card's worker symbol.
    const corner = await page.addStyleTag({ content: ".expansion-icon { top: auto; right: auto; bottom: 0; left: 0; }" });
    const inTheCorner = await page.evaluate(faults);
    const mats = OF_AN_EXPANSION.filter((entry) => entry.type === "mech").length;
    expect(new Set(inTheCorner.filter(({ mat, what }) => mat && what.includes("from the text")).map(({ name }) => name)).size, "mech mats whose icon in the corner lies on a text").toBe(mats);
    expect(sentences(inTheCorner.filter(({ mat, what }) => !mat && what.includes("(worker)"))), "cards whose icon in the corner lies on the worker symbol").not.toEqual([]);
    await corner.evaluate((style) => style.remove());

    // A card that is not the box its parts are placed against. In English
    // no box round a card is one either, so no icon is inside its card.
    if (code === "en") {
      await page.addStyleTag({ content: ".card { position: static; }" });
      const notPlaced = await page.evaluate(faults);
      expect(new Set(notPlaced.filter(({ what }) => what.startsWith("the icon is not inside its card")).map(({ name }) => name)).size, "icons that are not inside a card that is not placed").toBe(OF_AN_EXPANSION.length);
    }

    expectHealthyPage(page);
  });
