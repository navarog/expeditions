// An item's ability and the coin that lies on the lower right corner of
// its box (`.coin-room` and `.keeps-next` in src/card/Card.css,
// src/card/lastWord.mjs). A last line that reached the box's right end ran
// under the coin and its number. The text now ends with room for the coin:
// where the last word and the room do not fit behind the words before
// them, the word begins a new line and takes the room along, with the
// symbol and the full stop written against it.
//
// Held here at 1280x800 and 390x844, by the layout, for every item in
// English and in every language of e2e/languages.site.mjs, each with its
// own file: no line and no symbol of the ability is in the coin's box or
// in the box of its number, none is outside the ability's box or the card,
// and none is on another part of the card. One measure says all of it
// (`abilitiesOf`). A line's box is as wide as its letters and as high as
// the line about the letters' middle; a symbol's box is its own, as drawn.
// (The box a browser gives a letter is higher than the line and lies over
// the lines above and below.)
//
// Four more cases have texts in made-up words: up to twice as long as the
// longest ability that ships, ending in a symbol, ending in a symbol and a
// full stop, and ending at the right end of the ability's box. In each,
// one text has a short word more at its end than the one before, so the
// last lines end at every place along the box. Each case first shows its
// ground: with the room taken away the texts lie under the coin, and with
// a symbol let go of what follows it the room, or the full stop, goes to a
// line of its own.
//
// The word joiners that hold the room and a symbol's mark are there for
// the lines alone: the last case holds that assistive technology is handed
// none of them.
//
// What it does not see: the ink of a letter that reaches over its line's
// box (the foot of a "g" in the line above the coin), a window of another
// size than those it opens, and another browser.
import { readFileSync } from "node:fs";
import * as fixtures from "./fixtures.mjs";
import ships from "./languages.site.mjs";
import { CODE, languageFile, speak } from "./made-up-language.mjs";

const { test, expect, expectHealthyPage, pageAtRest } = fixtures;

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
// What a language's file exports: data and no code (test/language-files.test.mjs holds that).
const data = (path) => JSON.parse(read(path).replace(/^export default /, "").replace(/;\n$/, ""));
const ITEMS = JSON.parse(read("src/assets/cards.json")).filter((card) => card.type === "item");
const files = new Map(ships.languages.map(({ code }) => [code, data(`public/i18n/${code}.js`)]));
// The longest ability an item ships with, in letters, in English or a language's file.
const LONGEST = Math.max(...ITEMS.flatMap((card) => [card.ability, ...[...files.values()].map((file) => file.cards[card.id]?.ability ?? "")]).map((text) => text.length));

// How far a line or a symbol may be in another's box, across and down, in px.
const OVER = 0.5;
// How far two measures of one length may lie apart, in px.
const NEAR = 0.05;
// What does not begin a line: a mark that is written against the word before it.
const MARK = /^[.,;:!?…)\]»”’。、]/;
// A word joiner (U+2060) with an empty text for assistive technology, as a stylesheet's `content` is read back.
const JOINER = '"\u2060" / ""';

const shown = (page) => page.locator(".cards-container .card");
/** A text as the card shows its letters: without the symbols. */
const letters = (text) => text.replace(/\[[^\]]*\]/g, "");

/**
 * The whole list on the page: it shows its first cards and adds the rest
 * near its end, so a list longer than that is scrolled to its end first,
 * and back to its top.
 */
async function wholeList(page, count) {
  if ((await shown(page).count()) === count) return;
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await shown(page).count()).toBe(count);
  }).toPass();
  await page.evaluate(() => window.scrollTo(0, 0));
}

/**
 * The ability of every item on the page, by the layout, in px of the
 * window: its lines (each as wide as its letters and as high as the line
 * about their middle, with what it begins with), its symbols, the room for
 * the coin, the coin and its number, the ability's box, the card, and the
 * card's other parts.
 */
async function abilitiesOf(page, count = ITEMS.length) {
  await wholeList(page, count);
  await page.evaluate(() => document.fonts.ready);
  await pageAtRest(page);
  return page.evaluate(() => {
    const box = (element) => {
      const r = element.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    };
    return [...document.querySelectorAll(".cards-container .card")].map((card) => {
      const ability = card.querySelector(".ability");
      const text = ability.firstElementChild;
      const height = parseFloat(getComputedStyle(text).lineHeight);
      // Every letter and every symbol, where the browser put it.
      const things = [];
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      const one = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        for (let at = 0; at < node.length; at++) {
          if (/\s/.test(node.data[at])) continue;
          one.setStart(node, at);
          one.setEnd(node, at + 1);
          const place = box(one);
          if (place.right > place.left) things.push({ letter: node.data[at], ...place, middle: (place.top + place.bottom) / 2 });
        }
      const symbols = [...text.querySelectorAll("img")].map((img) => ({ symbol: img.alt, ...box(img) }));
      for (const symbol of symbols) things.push({ ...symbol, middle: (symbol.top + symbol.bottom) / 2 });
      // The lines: what stands at one height, from the left.
      const rows = [];
      for (const thing of things.sort((a, b) => a.middle - b.middle)) {
        const row = rows.find((other) => Math.abs(other.middle - thing.middle) < height / 2);
        if (row) row.things.push(thing);
        else rows.push({ middle: thing.middle, things: [thing] });
      }
      const lines = rows.map((row) => {
        row.things.sort((a, b) => a.left - b.left);
        const written = row.things.filter((thing) => thing.letter);
        // A line of symbols alone has the symbols' own height.
        const middle = written.length ? written.reduce((sum, thing) => sum + thing.middle, 0) / written.length : row.middle;
        return {
          left: row.things[0].left,
          right: Math.max(...row.things.map((thing) => thing.right)),
          top: middle - height / 2,
          bottom: middle + height / 2,
          begins: row.things[0].letter ?? null,
          holds: row.things.map((thing) => thing.letter ?? "□").join(""),
          // The same without its symbols: a symbol is held by its own box.
          letters: written.length ? { left: written[0].left, right: Math.max(...written.map((thing) => thing.right)), top: middle - height / 2, bottom: middle + height / 2 } : null,
        };
      });
      const room = card.querySelector(".coin-room");
      const parts = {};
      for (const [name, selector] of Object.entries({
        "the worker": ".worker",
        "the card's number": ".card-id",
        "the name": ".name",
        "the type": ".type",
        "the type's symbol": ".type-icon",
        "the core's symbol": ".core-icon",
        "the benefit": ".benefit",
        "the expansion's icon": ".expansion-icon",
      })) {
        const part = card.querySelector(selector);
        if (part) parts[name] = box(part);
      }
      const style = getComputedStyle(card);
      return {
        number: card.querySelector(".card-id").textContent.trim(),
        name: card.querySelector(".name").textContent.trim(),
        text: ability.textContent,
        lines,
        symbols,
        // The room's own box, where it has one, and the height of its middle.
        room: room && room.getClientRects().length ? { ...box(room), middle: (box(room).top + box(room).bottom) / 2 } : null,
        // What ends a kept symbol's box and what the room holds, as the stylesheet says it.
        joiners: [...text.querySelectorAll(".keeps-next")].map((kept) => getComputedStyle(kept, "::after").content).concat(room ? [getComputedStyle(room, "::before").content] : []),
        kept: text.querySelectorAll(".keeps-next").length,
        coin: box(card.querySelector(".coin-icon")),
        value: box(card.querySelector(".coin-value")),
        box: box(ability),
        // How far the coin reaches into the text's lines: from its left edge to the inner right end of the ability's box.
        reach: box(ability).right - parseFloat(getComputedStyle(ability).borderRightWidth) - box(card.querySelector(".coin-icon")).left,
        card: box(card),
        parts,
        height,
        width: card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      };
    });
  });
}

const px = (length) => `${length.toFixed(1)} px`;
const said = (items, wrong, what) => items.filter(wrong).map((item) => `${item.number} ${item.name}: ${what(item)} ("${item.text}")`);
/** How far `a` is in `b`: the smaller of across and down, where both are over 0. */
const into = (a, b) => {
  const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return across > 0 && down > 0 ? Math.min(across, down) : 0;
};
/** What the ability is drawn of: the letters of each line, and each symbol. */
const drawn = (item) => [...item.lines.filter((line) => line.letters).map((line) => ({ what: `the line "${line.holds}"`, ...line.letters })), ...item.symbols.map((symbol) => ({ what: `the symbol ${symbol.symbol}`, ...symbol }))];
/** The furthest any of them is in the coin's box or its number's, with what it is. */
const reach = (item) =>
  drawn(item)
    .flatMap((thing) => [
      { far: into(thing, item.coin), where: `${thing.what} in the coin's box` },
      { far: into(thing, item.value), where: `${thing.what} in the box of the coin's number` },
    ])
    .reduce((most, one) => (one.far > most.far ? one : most), { far: 0, where: "" });

/** The items with a line or a symbol of the ability under the coin or its number. */
const underCoin = (items) =>
  said(
    items,
    (item) => reach(item).far > OVER,
    (item) => `${px(reach(item).far)} of ${reach(item).where}`
  );
/** What of an item's ability is not in its place: outside the ability's box or the card, or on another part of the card. */
const misplaced = (item) =>
  drawn(item).flatMap((thing) => [
    ...[
      ["the ability's box", item.box],
      ["the card", item.card],
    ]
      .map(([name, within]) => [name, Math.max(within.left - thing.left, thing.right - within.right, within.top - thing.top, thing.bottom - within.bottom)])
      .filter(([, out]) => out > NEAR)
      .map(([name, out]) => `${thing.what} is ${px(out)} outside ${name}`),
    ...Object.entries(item.parts)
      .filter(([, part]) => into(thing, part) > OVER)
      .map(([name, part]) => `${thing.what} is ${px(into(thing, part))} in the box of ${name}`),
  ]);
/** The items with something of the ability outside its box or the card, or on another part of the card. */
const outOfPlace = (items) =>
  said(
    items,
    (item) => misplaced(item).length > 0,
    (item) => misplaced(item).join("; ")
  );
/** The items whose room for the coin stands on a line by itself: at the height of no line of the text. */
const roomAlone = (items) =>
  said(
    items,
    (item) => item.room && !item.lines.some((line) => item.room.middle > line.top && item.room.middle < line.bottom),
    () => "the room for the coin is on a line that holds nothing else"
  );
/** The items whose last line begins with a mark: a full stop without the symbol it is written against. */
const markFirst = (items) =>
  said(
    items,
    (item) => MARK.test(item.lines[item.lines.length - 1].begins ?? ""),
    (item) => `its last line holds "${item.lines[item.lines.length - 1].holds}"`
  );
// The air between a text's end and the coin, in letters of the text.
const AIR = 0.1;
/** How far the room reaches behind the end of the line it stands on, in px; nothing where it stands on no line. */
const behind = (item) => item.room.right - Math.max(...item.lines.filter((line) => item.room.middle > line.top && item.room.middle < line.bottom).map((line) => line.right), -Infinity);
/** The items without the room, or with one that does not reach as far behind the text as the coin reaches into the text's lines, and the air. */
const withoutRoom = (items) =>
  said(
    items,
    (item) => !item.room || !(behind(item) - item.reach >= AIR * item.height - NEAR),
    (item) => (item.room ? `the room reaches ${px(behind(item))} behind the text; the coin reaches ${px(item.reach)} into the text's lines, and the air is ${px(AIR * item.height)}` : "no room")
  );

/** Everything that holds of an item's ability, whatever its text. */
function expectClearOfCoin(items) {
  expect(underCoin(items)).toEqual([]);
  expect(outOfPlace(items)).toEqual([]);
  expect(roomAlone(items)).toEqual([]);
  expect(markFirst(items)).toEqual([]);
  expect(withoutRoom(items)).toEqual([]);
}

/** Adds rules to the page; gives a way to take them out again. */
async function withRules(page, rules) {
  const style = await page.addStyleTag({ content: rules });
  return () => style.evaluate((element) => element.remove());
}
// The mend, taken away piece by piece: the room, and what keeps a symbol with what follows it.
const NO_ROOM = ".coin-room { display: none; }";
const NOTHING_KEPT = ".keeps-next { white-space: normal; }";

/**
 * The controls of the measure: it finds a coin that lies on the texts, and
 * a text that is moved onto the worker and out of its box.
 */
async function measureSees(page, count = ITEMS.length) {
  let undo = await withRules(page, ".coin-wrapper { right: 30cqw !important; }");
  expect(underCoin(await abilitiesOf(page, count)).length, "items found under a coin that was moved onto their texts").toBeGreaterThan(0);
  await undo();
  undo = await withRules(page, ".ability > div { position: relative; left: -35cqw; }");
  const found = outOfPlace(await abilitiesOf(page, count));
  expect(found.length, "items found with a text that was moved to the left").toBe(count);
  expect(found.filter((line) => line.includes("in the box of the worker")).length, "of them, on the worker").toBe(count);
  await undo();
}

// ---- English

test("English: no item's ability lies under the coin or its number, and each is in its box, clear of the card's other parts", async ({ page }) => {
  await page.goto("./?kind=item");
  const items = await abilitiesOf(page);
  expect(Object.fromEntries(items.map((item) => [item.number, item.text]))).toEqual(Object.fromEntries(ITEMS.map((card) => [card.number, letters(card.ability)])));
  expectClearOfCoin(items);
  await measureSees(page);
  expectHealthyPage(page);
});

// ---- The languages the site ships

for (const { code } of ships.languages)
  test(`${code}: no item's ability lies under the coin or its number, and each is in its box, clear of the card's other parts`, async ({ page }) => {
    const file = files.get(code);
    await page.goto(`./?lang=${code}&kind=item`);
    await expect(page.locator("html")).toHaveAttribute("lang", file.language);
    const items = await abilitiesOf(page);
    // The texts are the language's own, where its file has one.
    expect(Object.fromEntries(items.map((item) => [item.number, item.text]))).toEqual(Object.fromEntries(ITEMS.map((card) => [card.number, letters(file.cards[card.id]?.ability ?? card.ability)])));
    expectClearOfCoin(items);
    await measureSees(page);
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
// A short word. With a space it is narrower than the coin reaches into a
// line, and twenty-nine of them are wider than a line. So of thirty texts,
// each with one more short word at its end than the one before, the last
// lines end at steps finer than the coin's reach, along more than a whole
// line: some at the coin, one within a short word of the box's right end.
const SHORT = "ti";
/** Thirty texts, one for each item: `stem`, one more short word behind it from text to text, and `end`. */
const sweep = (stem, end) => new Map(ITEMS.map((card, index) => [card.id, `${stem}${` ${SHORT}`.repeat(index)}${end}`]));
const fileOf = (texts) => languageFile({ symbols: ["Power", "Guile"], cards: Object.fromEntries([...texts].map(([id, ability]) => [id, { ability }])) });

/** Shows the items with `texts` for their abilities, in the made-up language. */
async function showMadeUp(page, texts) {
  await speak(page, { file: fileOf(texts) });
  await page.goto(`./?lang=${CODE}&kind=item`);
  await expect(page.locator("html")).toHaveAttribute("lang", CODE);
  const items = await abilitiesOf(page);
  expect(Object.fromEntries(items.map((item) => [item.number, item.text]))).toEqual(Object.fromEntries(ITEMS.map((card) => [card.number, letters(texts.get(card.id))])));
  return items;
}

/** The ground of a case: without the room for the coin, texts lie under it. Gives the items as they are then. */
async function underCoinWithoutRoom(page) {
  const undo = await withRules(page, NO_ROOM);
  const bare = await abilitiesOf(page);
  expect(underCoin(bare).length, "texts under the coin without the room for it").toBeGreaterThan(0);
  await undo();
  return bare;
}

test("made-up texts up to twice as long as the longest that ships end before the coin, in their box and in the card", async ({ page }) => {
  // From about one and a half times the longest ability to twice as long.
  const texts = sweep(words(2 * LONGEST - (ITEMS.length - 1) * (SHORT.length + 1) - 1), ".");
  expect(Math.max(...[...texts.values()].map((text) => text.length))).toBeGreaterThanOrEqual(2 * LONGEST);
  expect(Math.min(...[...texts.values()].map((text) => text.length))).toBeGreaterThan(LONGEST);
  const items = await showMadeUp(page, texts);
  const bare = await underCoinWithoutRoom(page);
  // They are longer than any text that ships, each in a box that is higher
  // than the worker beside it: the coin lies on the box's own corner.
  expect(bare.filter((item) => item.box.bottom - item.box.top > item.parts["the worker"].bottom - item.parts["the worker"].top).length, "texts in a box higher than the worker").toBe(ITEMS.length);
  expectClearOfCoin(items);
  expectHealthyPage(page);
});

test("a made-up text that ends in a symbol ends before the coin, and the room for the coin stays on the symbol's line", async ({ page }) => {
  const items = await showMadeUp(page, sweep(words(60), " [Power]"));
  // The ground: without the room, the last symbol lies under the coin.
  const bare = await underCoinWithoutRoom(page);
  expect(bare.filter((item) => into(item.symbols[item.symbols.length - 1], item.coin) > OVER).length, "texts whose last symbol is under the coin without the room").toBeGreaterThan(0);
  expectClearOfCoin(items);
  // Every text's last symbol is kept with what follows it, by a box that ends in a word joiner.
  expect(items.map((item) => item.kept)).toEqual(items.map(() => 1));
  // And the ground of that: let go, the room goes to a line of its own
  // where the symbol fits behind the words and the room does not.
  const undo = await withRules(page, NOTHING_KEPT);
  expect(roomAlone(await abilitiesOf(page)).length, "texts whose room is on a line of its own once the symbol is let go").toBeGreaterThan(0);
  await undo();
  expectClearOfCoin(await abilitiesOf(page));
  expectHealthyPage(page);
});

test("a made-up text that ends in a symbol and a full stop ends before the coin, and the full stop stays on its symbol's line", async ({ page }) => {
  const items = await showMadeUp(page, sweep(words(60), " [Power][Guile]."));
  const bare = await underCoinWithoutRoom(page);
  expect(bare.filter((item) => into(item.symbols[item.symbols.length - 1], item.coin) > OVER).length, "texts whose last symbol is under the coin without the room").toBeGreaterThan(0);
  expectClearOfCoin(items);
  // The symbol before the full stop is kept with it; the one before that symbol is free.
  expect(items.map((item) => item.kept)).toEqual(items.map(() => 1));
  // Chromium keeps the two together by the box alone. A browser that asks
  // the box round both things whether a line may break between them (CSS
  // Text 3, 5.1) finds the joiners: one ends the symbol's box, one begins the room.
  expect(items.flatMap((item) => item.joiners)).toEqual(items.flatMap(() => [JOINER, JOINER]));
  // The ground: let go, the full stop begins a line without its symbol
  // where the symbol fits behind the words and the full stop with the room does not.
  const undo = await withRules(page, NOTHING_KEPT);
  expect(markFirst(await abilitiesOf(page)).length, "texts whose full stop begins a line once the symbol is let go").toBeGreaterThan(0);
  await undo();
  expectClearOfCoin(await abilitiesOf(page));
  expectHealthyPage(page);
});

test("a made-up text whose last line ends at the right end of its box ends before the coin, on one more line", async ({ page }) => {
  const items = await showMadeUp(page, sweep(words(60), "."));
  // The ground: without the room, a text's last line ends within a letter's
  // height of the box's right end, and lies under the coin.
  const bare = await underCoinWithoutRoom(page);
  const last = (item) => item.lines[item.lines.length - 1];
  expect(Math.min(...bare.map((item) => item.box.right - last(item).right)), "px from the nearest end of a last line to the box's right end, without the room").toBeLessThan(bare[0].height);
  expectClearOfCoin(items);
  // A text that lay under the coin has one more line, its last word. A
  // text whose last line ended well before the coin has the lines it had.
  const before = new Map(bare.map((item) => [item.number, item]));
  const under = (item) => reach(before.get(item.number)).far > OVER;
  const wellBefore = (item) => item.coin.left - last(before.get(item.number)).right > item.width * 0.01 + 1;
  expect(
    said(
      items,
      (item) => (under(item) && item.lines.length !== before.get(item.number).lines.length + 1) || (wellBefore(item) && item.lines.length !== before.get(item.number).lines.length),
      (item) => `${item.lines.length} lines, ${before.get(item.number).lines.length} without the room`
    )
  ).toEqual([]);
  expect(items.filter(under).length, "texts with one more line").toBeGreaterThan(0);
  expect(items.filter(wellBefore).length, "texts with the lines they had").toBeGreaterThan(0);
  expectHealthyPage(page);
});

// ---- What assistive technology is handed

/** How many word joiners are in what the list of cards hands to assistive technology. */
const joinersRead = async (page) => (await page.locator(".cards-container").ariaSnapshot()).split("⁠").length - 1;

test("assistive technology is handed no word joiner of a room or of a kept symbol", async ({ page }) => {
  await page.goto("./?kind=item");
  const items = await abilitiesOf(page);
  // The joiners are there: one in every room and one behind every kept symbol.
  const kept = items.reduce((sum, item) => sum + item.kept, 0);
  expect(kept, "kept symbols in the list").toBeGreaterThan(0);
  expect(items.flatMap((item) => item.joiners)).toEqual(Array(ITEMS.length + kept).fill(JOINER));
  expect(await joinersRead(page)).toBe(0);
  // The ground: written without the empty text, every one of them is handed over as a text of its own.
  const undo = await withRules(page, '.coin-room::before, .keeps-next::after { content: "\\2060"; }');
  expect(await joinersRead(page), "joiners handed over once they have no empty text").toBe(ITEMS.length + kept);
  await undo();
  expect(await joinersRead(page)).toBe(0);
  expectHealthyPage(page);
});
