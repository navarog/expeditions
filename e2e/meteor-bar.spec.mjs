// The text that runs up a meteorite card's bar, in English and in every
// language the site ships (src/card/useBarFit.js, `.meld-fit` in
// src/card/Card.css; README, "Languages"). The bar and the emblem at its
// head are one picture, and the text has the strip under the emblem for its
// room. The English texts are as long as that strip at most. A longer text
// in another language used to run on, up over the emblem, or to break into
// a second line beside the bar; it is now drawn smaller by as much as it is
// too long, on one line, and ends under the emblem, no nearer to it than the
// English texts end: the design leaves a gap there. A text drawn smaller
// has its letters set at parts of a pixel: letters on whole pixels, as
// Chrome sets them on Linux, stand at uneven gaps once the line is drawn
// smaller. And no text reaches out of its own box, which a card's open note
// tints.
//
// Held here at 1280x800 and 390x844, by the layout: the boxes the browser
// gives the text's lines, turned and made smaller as they are drawn,
// against the emblem's lower edge and the strip's sides, which are read
// from the bar's picture (the lowest row with a purple pixel of the flame;
// the picture's opaque columns at half its height), and against the box of
// the card's ability, under which no text may begin. The languages are read
// from e2e/languages.site.mjs, each with its own file. Two more cases have
// texts in made-up words, from half as long as the longest text a language
// ships to twice as long: one changes the window's width under them, one
// holds the site's font back until the cards are drawn, once as the browser
// tells of the font by itself and once with its event kept from the page.
// Both ask for what a page loaded as it then is draws. And one asks a
// card's note for the English text, which is drawn as on the English page.
//
// What it does not see: the ink of a letter that reaches over its own box,
// and a window of another size than those it opens.
import { readFileSync } from "node:fs";
import * as fixtures from "./fixtures.mjs";
import ships from "./languages.site.mjs";
import { CODE, languageFile, speak } from "./made-up-language.mjs";

const { test, expect, expectHealthyPage, pageAtRest } = fixtures;

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
// What a language's file exports: data and no code (test/language-files.test.mjs holds that).
const data = (path) => JSON.parse(read(path).replace(/^export default /, "").replace(/;\n$/, ""));
const METEORITES = JSON.parse(read("src/assets/cards.json")).filter((card) => card.type === "meteorite");
const files = new Map(ships.languages.map(({ code }) => [code, data(`public/i18n/${code}.js`)]));
// The longest text a language ships for a bar, in letters; where none ships, the longest English one.
const LONGEST = Math.max(...METEORITES.flatMap((card) => [card.meld, ...[...files.values()].map((file) => file.cards[card.id]?.meld ?? "")]).map((text) => text.length));

// A letter's size is said in hundredths of the card's width, as the
// stylesheet says it (cqw). The smallest the bar's text is drawn in
// (`.meld-fit` in Card.css); no letter of a card's text is smaller than a
// mech's notes, which the last test reads from the page.
const SMALLEST = 5;
// How far two measures of one length may lie apart, in px and in hundredths of the card's width.
const NEAR = 0.05;
// How much nearer to the emblem than the highest English text another text
// may end, in px. Its room ends where the longest English text does, a
// little under or over, as the browser sets the English letters.
const OVER_ENGLISH = 2;

const shown = (page) => page.locator(".cards-container .card");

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
 * Every meteorite's bar on the page, by the layout, in px of the window: the
 * boxes of the text's lines, the emblem's lower edge and the strip's two
 * sides (from the bar's picture), the card's box, and the letter the text
 * is drawn in.
 */
async function barsOf(page) {
  await wholeList(page, METEORITES.length);
  await page.evaluate(() => document.fonts.ready);
  await pageAtRest(page);
  const bars = await page.evaluate(() => {
    // The picture, read once: the share of its height at which the flame's
    // purple ends, and the shares of its width between which the strip is
    // opaque at half the picture's height.
    const pictures = new Map();
    const pictureOf = (img) => {
      if (pictures.has(img.currentSrc)) return pictures.get(img.currentSrc);
      const canvas = document.createElement("canvas");
      const [width, height] = [img.naturalWidth, img.naturalHeight];
      Object.assign(canvas, { width, height });
      const context = canvas.getContext("2d");
      context.drawImage(img, 0, 0);
      const { data: rgba } = context.getImageData(0, 0, width, height);
      const at = (x, y) => rgba.subarray((y * width + x) * 4, (y * width + x) * 4 + 4);
      const purple = ([r, g, b, a]) => a >= 128 && b - g >= 50 && r - g >= 10;
      let last = -1;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (purple(at(x, y))) last = y;
      const half = Math.floor(height / 2);
      const opaque = [...Array(width).keys()].filter((x) => at(x, half)[3] >= 128);
      const picture = { emblem: (last + 1) / height, strip: [opaque[0] / width, (opaque[opaque.length - 1] + 1) / width] };
      pictures.set(img.currentSrc, picture);
      return picture;
    };
    return [...document.querySelectorAll(".cards-container .card")].map((card) => {
      const text = card.querySelector(".meld");
      const img = card.querySelector(".meteorite-bar");
      const picture = pictureOf(img);
      const bar = img.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(text);
      const lines = [...range.getClientRects()].filter((line) => line.width > 0 && line.height > 0);
      const box = card.getBoundingClientRect();
      const style = getComputedStyle(card);
      const width = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      // The letter as drawn: the size the text is set in, times the share of its own size the text's box is drawn in.
      const letter = (parseFloat(getComputedStyle(text).fontSize) * text.getBoundingClientRect().height) / text.offsetHeight;
      // How long each letter is before the line is made smaller, along the bar.
      const share = parseFloat(getComputedStyle(text).scale) || 1;
      const letters = [...text.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .flatMap((node) =>
          [...Array(node.length).keys()].map((index) => {
            const one = document.createRange();
            one.setStart(node, index);
            one.setEnd(node, index + 1);
            return one.getBoundingClientRect().height / share;
          })
        )
        .filter((length) => length > 0);
      return {
        number: card.querySelector(".card-id").textContent.trim(),
        name: card.querySelector(".name").textContent.trim(),
        text: text.textContent,
        english: text.getAttribute("lang") === "en",
        lines: lines.length,
        top: Math.min(...lines.map((line) => line.top)),
        bottom: Math.max(...lines.map((line) => line.bottom)),
        left: Math.min(...lines.map((line) => line.left)),
        right: Math.max(...lines.map((line) => line.right)),
        emblem: bar.top + picture.emblem * bar.height,
        emblemShare: picture.emblem,
        strip: picture.strip.map((share) => bar.left + share * bar.width),
        bar: { left: bar.left, top: bar.top, bottom: bar.bottom },
        box: { top: text.getBoundingClientRect().top, bottom: text.getBoundingClientRect().bottom },
        ability: card.querySelector(".ability").getBoundingClientRect().top,
        card: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
        letter: (letter / width) * 100,
        // The share of its letters that are a whole number of px long.
        whole: letters.filter((length) => Math.abs(length - Math.round(length)) < 0.005).length / letters.length,
      };
    });
  });
  // The picture was read: the flame ends in the upper third of the bar, and the strip is a part of the picture's width.
  for (const bar of bars) {
    expect(bar.emblemShare, "where the bar's picture says its emblem ends").toBeGreaterThan(0.05);
    expect(bar.emblemShare, "where the bar's picture says its emblem ends").toBeLessThan(0.34);
    expect(bar.strip[1] - bar.strip[0], "the strip's width in the bar's picture").toBeGreaterThan(0);
  }
  return bars;
}

const px = (length) => `${length.toFixed(1)} px`;
const said = (bars, wrong, what) => bars.filter(wrong).map((bar) => `${bar.number} ${bar.name}: ${what(bar)} ("${bar.text}")`);

/** The cards whose text reaches the emblem: its highest box is above the emblem's lower edge. */
const onEmblem = (bars) =>
  said(
    bars,
    (bar) => bar.top < bar.emblem,
    (bar) => `${px(bar.emblem - bar.top)} above the emblem's lower edge`
  );
/** How far under the emblem's lower edge the highest of these texts ends, in px. */
const gapOf = (bars) => Math.min(...bars.map((bar) => bar.top - bar.emblem));
/** The cards whose text ends nearer to the emblem than the English texts do, which leave `gap` px under it. */
const nearerThanEnglish = (bars, gap) =>
  said(
    bars,
    (bar) => bar.top - bar.emblem < gap - OVER_ENGLISH,
    (bar) => `ends ${px(bar.top - bar.emblem)} under the emblem's lower edge, the highest English text ${px(gap)}`
  );
/** The cards whose text is not on one line. */
const broken = (bars) =>
  said(
    bars,
    (bar) => bar.lines !== 1,
    (bar) => `${bar.lines} lines`
  );
/** The cards whose text is not in its place: between the strip's sides, from the bar's foot or the top of the ability's box up, inside the card. */
const outOfPlace = (bars) =>
  said(
    bars,
    (bar) =>
      bar.left < bar.strip[0] - NEAR ||
      bar.right > bar.strip[1] + NEAR ||
      bar.bottom > bar.bar.bottom + NEAR ||
      bar.bottom > bar.ability + NEAR ||
      bar.left < bar.card.left ||
      bar.right > bar.card.right ||
      bar.top < bar.card.top ||
      bar.bottom > bar.card.bottom,
    (bar) => `its lines lie from ${px(bar.left - bar.strip[0])} to ${px(bar.right - bar.strip[0])} from the strip's side, which is ${px(bar.strip[1] - bar.strip[0])} wide, and begin ${px(bar.bar.bottom - bar.bottom)} above the bar's foot and ${px(bar.ability - bar.bottom)} above the ability's box`
  );
/** The cards whose text reaches out of its own box along the bar: a card's open note tints the box, and so the text to its end. */
const outOfBox = (bars) =>
  said(
    bars,
    (bar) => bar.top < bar.box.top - NEAR || bar.bottom > bar.box.bottom + NEAR,
    (bar) => `${px(Math.max(bar.box.top - bar.top, bar.bottom - bar.box.bottom))} out of its box`
  );
/** The cards whose text is drawn in a letter smaller than the smallest. */
const tooSmall = (bars) =>
  said(
    bars,
    (bar) => bar.letter < SMALLEST - NEAR,
    (bar) => `a letter of ${bar.letter.toFixed(2)} hundredths of the card's width`
  );
/** The cards whose text is drawn smaller than `full` with its letters set on whole pixels. */
const onWholePixels = (bars, full) =>
  said(
    bars,
    (bar) => bar.letter < full - NEAR && bar.whole > 0.5,
    (bar) => `drawn at ${bar.letter.toFixed(2)} of ${full.toFixed(2)}, and ${Math.round(bar.whole * 100)} in 100 of its letters are a whole number of px long before that`
  );
/** Of the cards whose text is drawn smaller on one line: how far apart their upper ends lie under the emblem, in px. A text made smaller fills its room, so they end at one height. */
const spread = (bars, full) => {
  const ends = bars.filter((bar) => bar.lines === 1 && bar.letter < full - NEAR && bar.letter > SMALLEST + NEAR).map((bar) => bar.top - bar.emblem);
  return ends.length ? Math.max(...ends) - Math.min(...ends) : 0;
};
/** Where a card's text lies against its own bar, and its letter: the same wherever the card stands on the page. */
const placeOf = (bar) => ({
  top: bar.top - bar.bar.top,
  bottom: bar.bottom - bar.bar.top,
  left: bar.left - bar.bar.left,
  right: bar.right - bar.bar.left,
  letter: bar.letter,
});
/** The cards of `now` whose text is not drawn as in `then`: another text, other lines, or a place or a letter that is not the same. */
const drawnOtherwise = (now, then) => {
  const was = new Map(then.map((bar) => [bar.number, bar]));
  const moved = (bar) => Object.entries(placeOf(bar)).filter(([key, value]) => Math.abs(value - placeOf(was.get(bar.number))[key]) > NEAR);
  return said(
    now,
    (bar) => !was.has(bar.number) || bar.text !== was.get(bar.number).text || bar.lines !== was.get(bar.number).lines || moved(bar).length > 0,
    (bar) =>
      was.has(bar.number)
        ? `${bar.lines} lines for ${was.get(bar.number).lines}; ${moved(bar)
            .map(([key, value]) => `${key} ${value.toFixed(2)} for ${placeOf(was.get(bar.number))[key].toFixed(2)}`)
            .join(", ")}`
        : "not there before"
  );
};

async function english(page) {
  await page.goto("./?kind=meteorite");
  const bars = await barsOf(page);
  expect(bars.map((bar) => bar.text).sort()).toEqual(METEORITES.map((card) => card.meld).sort());
  return bars;
}

// ---- English

test("English: every meteorite's text is on one line in the strip of its bar, in one letter, and ends under the emblem", async ({ page }) => {
  const bars = await english(page);
  expect(onEmblem(bars)).toEqual([]);
  expect(broken(bars)).toEqual([]);
  expect(outOfPlace(bars)).toEqual([]);
  // The printed texts of the base game are not fitted: all are in the
  // letter of the first.
  const full = bars[0].letter;
  expect(full).toBeGreaterThan(SMALLEST);
  const ofBase = new Set(METEORITES.filter((card) => card.expansion === "core").map((card) => card.number));
  expect(ofBase.has(bars[0].number)).toBe(true);
  expect(
    said(
      bars.filter((bar) => ofBase.has(bar.number)),
      (bar) => Math.abs(bar.letter - full) > NEAR / 10,
      (bar) => `a letter of ${bar.letter.toFixed(2)}, not ${full.toFixed(2)}`
    )
  ).toEqual([]);
  // A later set prints texts that are longer than the strip in that
  // letter. Those are drawn smaller, no smaller than the smallest, and the
  // others of the set in the full letter.
  const later = bars.filter((bar) => !ofBase.has(bar.number));
  expect(tooSmall(later)).toEqual([]);
  expect(
    said(
      later,
      (bar) => bar.letter > full + NEAR / 10,
      (bar) => `a letter of ${bar.letter.toFixed(2)}, over ${full.toFixed(2)}`
    )
  ).toEqual([]);
  expect(later.filter((bar) => bar.letter < full - NEAR).length, "texts of a later set that are drawn smaller").toBeGreaterThan(0);
  expect(later.filter((bar) => Math.abs(bar.letter - full) <= NEAR / 10).length, "texts of a later set in the full letter").toBeGreaterThan(0);
  expectHealthyPage(page);
});

// ---- The languages the site ships

for (const { code } of ships.languages)
  test(`${code}: no meteorite's text reaches the emblem of its bar, and each is on one line in the strip, in a letter no smaller than the smallest`, async ({ page }) => {
    const file = files.get(code);
    const inEnglish = await english(page);
    const full = inEnglish[0].letter;
    await pageAtRest(page);
    await page.goto(`./?lang=${code}&kind=meteorite`);
    await expect(page.locator("html")).toHaveAttribute("lang", file.language);
    const bars = await barsOf(page);
    // The texts are the language's own, where its file has one.
    const texts = new Map(METEORITES.map((card) => [card.number, file.cards[card.id]?.meld ?? card.meld]));
    expect(Object.fromEntries(bars.map((bar) => [bar.number, bar.text]))).toEqual(Object.fromEntries(texts));
    expect(onEmblem(bars)).toEqual([]);
    expect(nearerThanEnglish(bars, gapOf(inEnglish))).toEqual([]);
    expect(broken(bars)).toEqual([]);
    expect(outOfPlace(bars)).toEqual([]);
    expect(outOfBox(bars)).toEqual([]);
    expect(tooSmall(bars)).toEqual([]);
    // No letter is larger than the English one, and a text made smaller is as large as its room allows.
    expect(
      said(
        bars,
        (bar) => bar.letter > full + NEAR / 10,
        (bar) => `a letter of ${bar.letter.toFixed(2)}, larger than ${full.toFixed(2)}`
      )
    ).toEqual([]);
    expect(spread(bars, full), "px between the upper ends of the texts that are drawn smaller").toBeLessThan(0.5);
    expect(onWholePixels(bars, full)).toEqual([]);
    expectHealthyPage(page);
  });

// ---- "Show the English text"

if (ships.languages.length)
  test(`${ships.languages[0].code}: a text drawn smaller is the English one again, where and as large as English has it, once its card's note is asked for the English text`, async ({ page }) => {
    const { code } = ships.languages[0];
    const inEnglish = await english(page);
    const before = new Map(inEnglish.map((bar) => [bar.number, bar]));
    await pageAtRest(page);
    await page.goto(`./?lang=${code}&kind=meteorite`);
    await expect(page.locator("html")).toHaveAttribute("lang", files.get(code).language);
    const bars = await barsOf(page);
    // Of the cards whose text is drawn smaller, the one whose English text
    // reaches highest: English is not fitted, whether or not it is a hair
    // longer than the room of a text that is.
    const smaller = bars.filter((bar) => bar.letter < before.get(bar.number).letter - NEAR);
    expect(smaller.length, `cards whose text is drawn smaller in ${code}`).toBeGreaterThan(0);
    const small = smaller.reduce((highest, bar) => (placeOf(before.get(bar.number)).top < placeOf(before.get(highest.number)).top ? bar : highest));
    const placeOfCard = ({ number }) => page.locator(".cards-container > .translation-noted").filter({ has: page.locator(".card-id", { hasText: number }) });
    // A card's open note tints each of its translated texts by the text's
    // own box. The text drawn smallest is longer than its box before it is
    // made smaller, and lies inside it to its end.
    const smallest = smaller.reduce((least, bar) => (bar.letter < least.letter ? bar : least));
    await placeOfCard(smallest).locator(".translation-note-mark").click();
    await expect(placeOfCard(smallest).locator(".meld")).not.toHaveCSS("box-shadow", "none");
    expect(outOfBox((await barsOf(page)).filter((bar) => bar.number === smallest.number))).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.locator(".translation-note")).toHaveCount(0);
    const place = placeOfCard(small);
    await place.locator(".translation-note-mark").click();
    await place.locator(".translation-note-english").click();
    await expect(place.locator(".meld")).toHaveAttribute("lang", "en");
    await page.keyboard.press("Escape");
    await expect(page.locator(".translation-note")).toHaveCount(0);
    const after = (await barsOf(page)).filter((bar) => bar.number === small.number);
    expect(after.map((bar) => bar.text)).toEqual([before.get(small.number).text]);
    expect(drawnOtherwise(after, inEnglish)).toEqual([]);
    expectHealthyPage(page);
  });

// ---- Made-up texts, longer than any that ships

// Words of no language, in the letters the shipped languages are written
// in. (The made-up language of e2e/made-up-language.mjs writes wide
// letters, which a browser stands upright in a text that runs up the bar.)
const WORDS = "Zarvun $1 tel mirka dovash, prin ulket so brandovi (kem. $3) nolt varesh ti gundar, olmek ruvi spanthe del";
/** A text of made-up words, `letters` long or a word longer. */
const words = (letters) => {
  const list = WORDS.split(" ");
  let text = "";
  for (let index = 0; text.length < letters - 1; index++) text += `${text ? " " : ""}${list[index % list.length]}`;
  return `${text}.`;
};
// One text for each meteorite: from half as long as the longest shipped text to twice as long.
const LADDER = new Map(METEORITES.map((card, index) => [card.id, words(Math.round(LONGEST * (0.5 + (1.5 * index) / (METEORITES.length - 1))))]));
const madeUpFile = languageFile({ cards: Object.fromEntries([...LADDER].map(([id, meld]) => [id, { meld }])) });

/**
 * What holds of every made-up text, however long, at every width. `full` is
 * the letter of an English text; without it, the largest letter on the page.
 * `gap` is what the English texts leave under the emblem, where it was read.
 * Returns the texts on one line and those on more.
 */
async function ladderHolds(page, full, gap) {
  const bars = await barsOf(page);
  expect(Object.fromEntries(bars.map((bar) => [bar.number, bar.text]))).toEqual(Object.fromEntries(METEORITES.map((card) => [card.number, LADDER.get(card.id)])));
  expect(onEmblem(bars)).toEqual([]);
  if (gap !== undefined) expect(nearerThanEnglish(bars, gap)).toEqual([]);
  expect(tooSmall(bars)).toEqual([]);
  // A text on one line is in its place. One that is too long for one line
  // in the smallest letter breaks into lines, as every text too long for
  // the bar did before: in the smallest letter, and inside the card.
  const one = bars.filter((bar) => bar.lines === 1);
  const more = bars.filter((bar) => bar.lines !== 1);
  expect(outOfPlace(one)).toEqual([]);
  expect(outOfBox(one)).toEqual([]);
  expect(
    said(
      more,
      (bar) => bar.letter > SMALLEST + NEAR,
      (bar) => `${bar.lines} lines in a letter of ${bar.letter.toFixed(2)}, which could be smaller`
    )
  ).toEqual([]);
  expect(
    said(
      more,
      (bar) => bar.left < bar.card.left || bar.right > bar.card.right || bar.top < bar.card.top || bar.bottom > bar.ability + NEAR,
      () => "a line outside the card or under the ability's box"
    )
  ).toEqual([]);
  const largest = full ?? Math.max(...bars.map((bar) => bar.letter));
  expect(spread(bars, largest), "px between the upper ends of the texts that are drawn smaller").toBeLessThan(0.5);
  expect(onWholePixels(bars, largest)).toEqual([]);
  return { bars, one, more };
}

test("made-up texts up to twice as long as the longest that ships end under the emblem, on one line for as long as the smallest letter allows, also when the window changes its width", async ({ page }) => {
  expect(Math.max(...[...LADDER.values()].map((text) => text.length))).toBeGreaterThanOrEqual(2 * LONGEST);
  const inEnglish = await english(page);
  const full = inEnglish[0].letter;
  await pageAtRest(page);
  await speak(page, { file: madeUpFile });
  await page.goto(`./?lang=${CODE}&kind=meteorite`);
  await expect(page.locator("html")).toHaveAttribute("lang", CODE);
  // The gap is a length of its own on a card of any width, so the English
  // texts of the window's first width say it for the narrower one too.
  const holds = () => ladderHolds(page, full, gapOf(inEnglish));

  // All three are there: a text in the full letter, one drawn smaller on its
  // one line, and one too long for that.
  const { bars, one, more } = await holds();
  expect(one.filter((bar) => Math.abs(bar.letter - full) <= NEAR / 10).length, "texts in the full letter").toBeGreaterThan(0);
  // (The longest text that ships is about as long as one line in the
  // smallest letter holds, so a text drawn smaller on one line is not asked
  // to be longer than it; the texts on more lines are.)
  expect(one.filter((bar) => bar.letter < full - NEAR).length, "texts drawn smaller on one line").toBeGreaterThan(0);
  expect(more.filter((bar) => bar.text.length > LONGEST).length, "texts longer than any shipped one, on more lines").toBeGreaterThan(0);
  expect(more.length, "texts too long for one line in the smallest letter").toBeGreaterThan(0);

  // A narrower window: the cards are of another width, and the texts are
  // fitted to it as they are on a page that is loaded at that width. And
  // back again.
  const address = page.url();
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width: width > 1000 ? 1000 : 320, height });
  const narrowed = (await holds()).bars;
  await pageAtRest(page);
  await page.goto(address);
  await expect(page.locator("html")).toHaveAttribute("lang", CODE);
  expect(drawnOtherwise(narrowed, (await holds()).bars)).toEqual([]);
  await page.setViewportSize({ width, height });
  expect(drawnOtherwise((await holds()).bars, bars)).toEqual([]);
  await pageAtRest(page);

  // The smallest letter is no smaller than the smallest of a card's text
  // elsewhere: a mech's note and the note under its start.
  expect(Math.min(...more.map((bar) => bar.letter))).toBeLessThan(SMALLEST + NEAR);
  await page.goto("./?kind=mech");
  await expect(shown(page).first()).toBeVisible();
  await pageAtRest(page);
  const notes = await page.locator(".cards-container .card").evaluateAll((cards) =>
    cards.flatMap((card) => {
      const style = getComputedStyle(card);
      const width = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return [...card.querySelectorAll(".mech-note, .mech-start-note")].map((note) => (parseFloat(getComputedStyle(note).fontSize) / width) * 100);
    })
  );
  expect(notes.length, "notes on the mechs").toBeGreaterThan(0);
  expect(SMALLEST).toBeGreaterThanOrEqual(Math.min(...notes) - NEAR / 10);
  expect(SMALLEST).toBeLessThanOrEqual(Math.max(...notes) + NEAR / 10);
  expectHealthyPage(page);
});

// A browser tells that fonts have loaded by an event (`loadingdone`) and by
// a promise (`document.fonts.ready`). Not every browser sends the event for
// a font the stylesheet loads, so the case is run a second time with the
// event kept from the page.
for (const [told, where] of [
  ["event", ""],
  ["promise", ", also in a browser that sends no event for it"],
])
  test(`made-up texts are fitted to the site's own letters when its font arrives after the cards are drawn${where}`, async ({ page }) => {
    if (told === "promise")
      await page.addInitScript(() => {
        const listen = document.fonts.addEventListener;
        window.fontEventsKept = 0;
        document.fonts.addEventListener = function kept(type, ...rest) {
          if (type === "loadingdone") window.fontEventsKept += 1;
          else listen.call(this, type, ...rest);
        };
      });
    // The font's file can be held back.
    let gate = Promise.resolve();
    await page.route(/\.woff2?(\?|$)/, async (route) => {
      await gate;
      await route.fallback();
    });
    await speak(page, { file: madeUpFile });
    const address = `./?lang=${CODE}&kind=meteorite`;
    // As they are drawn when the font is there.
    await page.goto(address);
    await expect(page.locator("html")).toHaveAttribute("lang", CODE);
    const usual = (await ladderHolds(page)).bars;
    await pageAtRest(page);

    // Once more with the font held back: the cards are first drawn, and their
    // texts fitted, in the browser's own letters. The page has not loaded
    // while the font is on its way, so the visit is not waited for to its end.
    let arrive;
    gate = new Promise((resolve) => {
      arrive = resolve;
    });
    await page.goto(address, { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", CODE);
    await wholeList(page, METEORITES.length);
    await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe("loading");
    // The control: a text of the browser's own letters is longer, so texts
    // that are in the full letter with the font are drawn smaller without it.
    const letters = () => shown(page).locator(".meld").evaluateAll((texts) => texts.map((text) => (parseFloat(getComputedStyle(text).fontSize) * text.getBoundingClientRect().height) / text.offsetHeight));
    const meanwhile = await letters();
    expect(meanwhile.length).toBe(usual.length);

    arrive();
    const bars = (await ladderHolds(page)).bars;
    expect(await page.evaluate(() => document.fonts.status)).toBe("loaded");
    expect(drawnOtherwise(bars, usual)).toEqual([]);
    const now = await letters();
    expect(meanwhile.filter((letter, index) => letter < now[index] * 0.95).length, "texts that were drawn smaller before the font arrived").toBeGreaterThan(0);
    // The control: the page did ask for the event that was kept from it.
    if (told === "promise") expect(await page.evaluate(() => window.fontEventsKept), "listeners for the font's event that were kept from the page").toBeGreaterThan(0);
    expectHealthyPage(page);
  });
