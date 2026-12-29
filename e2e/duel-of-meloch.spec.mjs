// The cards of Duel of Meloch on the page. A card of each kind the set has
// (the character and the companion, an item, a meteorite, a quest) reads as
// its layout prints it: the name, the kind, the number, the texts with
// their symbols, the worker's colour, and the set's mark; in English, and in
// every language the site ships with that language's texts (the list of
// e2e/languages.site.mjs). The projects of the suite are a desk's window
// and a phone's, so each is read at both.
//
// What the cards print is written out here, apart from the data: a change
// of src/assets/cards.json that is not a change of the printed card fails.
// The set's quests print two location numbers; the pair stands inside the
// disc a single number stands in, and no part of the map is drawn.
//
// The set in the panel and in the address: its mark is the third of the
// panel, a click on the two others leaves the set alone under
// `?expansion=duel`, a reload keeps it, and a link from before the set
// (`?expansion=base`, `?expansion=gears`) opens the list it opened.
//
// A first visit, with the line that offers the visitor's language on the
// page: each of the three marks of the panel takes a click, or a finger, at
// its middle, at a desk's window, a narrower one and a phone's.
import { readFileSync } from "node:fs";
import { test, expect, expectHealthyPage, openFilters, pageAtRest } from "./fixtures.mjs";
import ships from "./languages.site.mjs";
import { browserAsksFor } from "./made-up-language.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const CARDS = JSON.parse(read("src/assets/cards.json"));
const fileOf = (code) => JSON.parse(read(`public/i18n/${code}.js`).replace(/^export default /, "").replace(/;\n$/, ""));
const LANGUAGES = [{ code: "en", file: null }, ...ships.languages.map(({ code }) => ({ code, file: fileOf(code) }))];

const cards = (page) => page.locator(".cards-container .card");
const chip = (page, alt) => page.locator(".search-count").filter({ has: page.getByAltText(alt, { exact: true }) });
const mechChip = (page) => page.locator(".search-count").filter({ hasText: /mechs?$/ });
// A set's mark in the panel (a card of the set has the same mark).
const set = (page, key) => page.locator("#panel1-content").getByAltText(`${key} expansion`, { exact: true });

/**
 * In the page: how far the text of a quest's disc reaches over the disc's
 * inner edge, in px; 0 or less when it is inside. The text's box is taken a
 * fifth of its line's height in from top and bottom, where its digits are.
 */
function overTheDisc(element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const text = range.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  const radius = box.width / 2 - parseFloat(getComputedStyle(element).borderLeftWidth);
  const far = (x, y) => Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2));
  const inset = text.height * 0.2;
  return Math.max(far(text.left, text.top + inset), far(text.right, text.top + inset), far(text.left, text.bottom - inset), far(text.right, text.bottom - inset)) - radius;
}

// As the layouts print them: the name, the kind, the number, the worker,
// and the texts with a symbol as the site writes one.
const PRINTED = [
  {
    name: "Nikte",
    type: "character",
    worker: "Yellow",
    team: "XI",
    ability: "Refresh all other workers OR Solve; if you Solve, gain the core value of all your solved quests.",
  },
  {
    name: "Nohoch",
    type: "companion",
    worker: "Blue",
    team: "XI",
    ability: "Pay [Coin] to gain your location’s top corruption OR Vanquish; if this Vanquish removes the location’s final corruption, you may gain the revealed benefit.",
  },
  { name: "Flamethrower", type: "item", number: "105", worker: "Red", coins: 5 },
  { name: "Skullstone", type: "meteorite", number: "108", worker: "Blue" },
  { name: "Cleanse the Mech of Corruption", type: "quest", number: "110", worker: "Blue", location: "5/10", conditions: ["Power"], benefit: ["Coin", "Upgrade"] },
  { name: "Free the Workers from Meloch’s Influence", type: "quest", number: "120", worker: "Green", location: "3/7", conditions: ["Guile"], benefit: ["Coin", "Meld"] },
];

/** A text as the card shows its letters: a symbol left out, spaces as one. */
const letters = (text) => text.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
const shownLetters = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();

test("the cards named here are in the data as printed, and are of the set", () => {
  for (const printed of PRINTED) {
    const card = CARDS.find((entry) => entry.name === printed.name);
    expect(card, printed.name).toBeTruthy();
    expect(card.expansion, printed.name).toBe("dm");
    expect(card.type, printed.name).toBe(printed.type);
    expect(card.worker, printed.name).toBe(printed.worker);
    if (printed.number) expect(card.number, printed.name).toBe(printed.number);
    if (printed.ability) expect(card.ability, printed.name).toBe(printed.ability);
    if (printed.location) expect(card.location, printed.name).toBe(printed.location);
  }
  expect(new Set(PRINTED.map(({ type }) => type))).toEqual(new Set(CARDS.filter((card) => card.expansion === "dm").map(({ type }) => type)));
});

for (const { code, file } of LANGUAGES)
  test(`${code}: a card of each kind of the set reads as printed`, async ({ page }) => {
    for (const printed of PRINTED) {
      const data = CARDS.find((entry) => entry.name === printed.name);
      const theirs = file?.cards[data.id] ?? {};
      await page.goto(`./?find=${encodeURIComponent(printed.name)}&expansion=duel${code === "en" ? "" : `&lang=${code}`}`);
      const card = cards(page).filter({ has: page.locator(".name", { hasText: new RegExp(`^${printed.name.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }) });
      await expect(card, printed.name).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);
      await pageAtRest(page);

      // The name is a name in every language; the texts are the language's.
      await expect(card.locator(".name")).toHaveText(printed.name.toUpperCase());
      const ability = theirs.ability ?? data.ability;
      expect(await shownLetters(card.locator(".ability")), `${printed.name}: the ability`).toBe(letters(ability));
      if (code !== "en") expect(theirs.ability, `${printed.name}: the ability in ${code}`).toBeTruthy();
      // The symbols of the ability, in their order.
      const symbols = [...ability.matchAll(/\[([^\]]*)\]/g)].map(([, name]) => name);
      expect(await card.locator(".ability img").count(), `${printed.name}: symbols in the ability`).toBe(symbols.length);

      // The worker's colour, by its picture; the set's mark, once.
      expect(await card.locator("img.worker").getAttribute("src"), `${printed.name}: the worker`).toMatch(new RegExp(`Worker${printed.worker}-v2`));
      await expect(card.locator("img.expansion-icon")).toHaveCount(1);
      expect(await card.locator("img.expansion-icon").evaluate((icon) => icon.naturalWidth > 0 && /dm-expansion/.test(icon.src))).toBe(true);

      if (printed.number) await expect(card.locator(".card-id")).toHaveText(printed.number);
      if (printed.team) await expect(card.locator(".team-number")).toHaveText(printed.team);
      if (printed.coins) await expect(card.locator(".coin-wrapper")).toContainText(String(printed.coins));
      if (printed.type === "meteorite") {
        const meld = theirs.meld ?? data.meld;
        expect(await shownLetters(card.locator(".meld")), `${printed.name}: the bar's text`).toBe(letters(meld));
      }
      if (printed.location) {
        // Two numbers, inside the disc, and no part of the map.
        const disc = card.locator(".location");
        await expect(disc).toHaveText(printed.location);
        await expect(card.locator(".quest-location-icon")).toHaveCount(0);
        const over = await disc.evaluate(overTheDisc);
        expect(over, `${printed.name}: how far "${printed.location}" reaches over its disc, in px`).toBeLessThanOrEqual(0);
        // The symbols under it: what it asks, the arrow, what it gives.
        const names = await card.locator(".quest-icons img").evaluateAll((list) => list.map((icon) => decodeURIComponent(icon.src).match(/([A-Za-z0-9-]+)\.[0-9a-f]+\.webp$/)?.[1]));
        expect(names, `${printed.name}: the quest's symbols`).toEqual([...printed.conditions, "RedArrow", ...printed.benefit]);
      }
      // The whole card is inside the window's width.
      const box = await card.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    }
    expectHealthyPage(page);
  });

test("the control: a pair in the letters of a single number reaches over its disc", async ({ page }) => {
  await page.goto("./?find=Cleanse&expansion=duel&kind=quest");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).locator(".location")).toHaveText("5/10");
  await page.addStyleTag({ content: ".location-pair { font-size: 15cqw; }" });
  expect(await cards(page).locator(".location").evaluate(overTheDisc), 'how far "5/10" in the larger letters reaches over its disc, in px').toBeGreaterThan(0);
});

test("the panel has the set's mark, and the set alone is one address", async ({ page }) => {
  await page.goto("./");
  await expect(cards(page).first()).toBeVisible();
  await openFilters(page);
  const marks = page.locator("#panel1-content img.expansion");
  await expect(marks).toHaveCount(3);
  expect((await marks.evaluateAll((list) => list.map((mark) => mark.alt))).sort()).toEqual(["core expansion", "dm expansion", "gc expansion"]);
  expect(await marks.evaluateAll((list) => list.every((mark) => mark.naturalWidth > 0))).toBe(true);
  // The three stand in one row, beside one another, inside the panel.
  const boxes = await marks.evaluateAll((list) => list.map((mark) => mark.getBoundingClientRect().toJSON()));
  const panel = await page.locator("#panel1-content").boundingBox();
  for (const box of boxes) {
    expect(Math.abs(box.top - boxes[0].top)).toBeLessThan(1);
    expect(box.left).toBeGreaterThanOrEqual(panel.x);
    expect(box.right).toBeLessThanOrEqual(panel.x + panel.width);
  }
  const sorted = [...boxes].sort((a, b) => a.left - b.left);
  for (let index = 1; index < sorted.length; index += 1) expect(sorted[index].left).toBeGreaterThanOrEqual(sorted[index - 1].right);

  // The two others off: the set alone.
  expect(await set(page, "core").count()).toBe(1);
  await set(page, "core").click();
  expect(await set(page, "gc").count()).toBe(1);
  await set(page, "gc").click();
  await expect.poll(() => new URL(page.url()).search).toBe("?expansion=duel");
  await expect(chip(page, "Team Icon")).toHaveText("2");
  await expect(chip(page, "Item Icon")).toHaveText("10");
  await expect(chip(page, "Meteorite Icon")).toHaveText("10");
  await expect(chip(page, "Quest Icon")).toHaveText("10");
  await expect(mechChip(page)).toHaveText("0mechs");
  await expect(set(page, "dm")).not.toHaveClass(/disabled/);
  await expect(set(page, "core")).toHaveClass(/disabled/);
  await expect(set(page, "gc")).toHaveClass(/disabled/);
  const before = await cards(page).locator(".name").allInnerTexts();
  expect(before.slice(0, 2)).toEqual(["NIKTE", "NOHOCH"]);

  // A reload keeps it.
  await pageAtRest(page);
  await page.reload();
  await expect(cards(page).first()).toBeVisible();
  expect(new URL(page.url()).search).toBe("?expansion=duel");
  expect(await cards(page).locator(".name").allInnerTexts()).toEqual(before);
  await expect(chip(page, "Quest Icon")).toHaveText("10");
  expectHealthyPage(page);
});

test("a link from before the set opens the list it opened", async ({ page }) => {
  // The base game alone, and Gears of Corruption alone: no card of the set.
  for (const [address, team, items, quests, mechs] of [
    ["./?expansion=base", "12", "25", "40", "5mechs"],
    ["./?expansion=gears", "8", "5", "0", "2mechs"],
  ]) {
    await page.goto(address);
    await expect(cards(page).first()).toBeVisible();
    await expect(chip(page, "Team Icon")).toHaveText(team);
    await expect(chip(page, "Item Icon")).toHaveText(items);
    await expect(chip(page, "Quest Icon")).toHaveText(quests);
    await expect(mechChip(page)).toHaveText(mechs);
    await expect(cards(page).locator('img.expansion-icon[src*="dm-expansion"]')).toHaveCount(0);
    expect(new URL(page.url()).search).toBe(new URL(address, "http://site/").search);
  }
  // A plain address has every set, the new one too.
  await page.goto("./");
  await expect(chip(page, "Quest Icon")).toHaveText("50");
  await page.goto("./?kind=quest&find=meloch");
  await expect(cards(page)).toHaveCount(2);
  expectHealthyPage(page);
});

// A first visit of a browser that asks for a language the site ships: the
// line that offers it stands between the search panel and the cards.
for (const size of [
  { width: 1280, height: 800 },
  { width: 1000, height: 800 },
  { width: 390, height: 844 },
])
  test(`on a first visit at ${size.width}x${size.height} each set's mark in the panel takes a click at its middle`, async ({ page }, testInfo) => {
    test.skip(!ships.switch || !ships.languages.length, "the site offers no language");
    await page.setViewportSize(size);
    await browserAsksFor(page, [ships.languages[0].code, "en"]);
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
    await expect(page.locator(".first-visit")).toBeVisible();
    await openFilters(page);
    await expect(page.locator(".first-visit")).toBeVisible();

    const hit = async (locator) => {
      expect(await locator.count()).toBe(1);
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const onTop = await locator.evaluate((element, [px, py]) => element === document.elementFromPoint(px, py), [x, y]);
      expect(onTop, `the mark is what is at its own middle (${Math.round(x)}, ${Math.round(y)})`).toBe(true);
      if (testInfo.project.use.hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };

    // Each mark takes its set out of the list, and the next click of the
    // same mark brings it back.
    const counts = { core: "12", gc: "8", dm: "2" };
    for (const key of ["core", "gc", "dm"]) {
      await hit(set(page, key));
      await expect(set(page, key)).toHaveClass(/disabled/);
      await expect(chip(page, "Team Icon")).toHaveText(String(22 - Number(counts[key])));
      await hit(set(page, key));
      await expect(set(page, key)).not.toHaveClass(/disabled/);
      await expect(chip(page, "Team Icon")).toHaveText("22");
    }
    // The line is still there: no click went to it, and none chose a language.
    await expect(page.locator(".first-visit")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // The check sees: with something laid over the panel, a mark is not
    // what is at its own middle.
    await page.addStyleTag({ content: '#panel1-content { position: relative; } #panel1-content::after { content: ""; position: absolute; inset: 0; }' });
    const box = await set(page, "dm").boundingBox();
    expect(await set(page, "dm").evaluate((element, [px, py]) => element === document.elementFromPoint(px, py), [box.x + box.width / 2, box.y + box.height / 2])).toBe(false);
    expectHealthyPage(page);
  });
