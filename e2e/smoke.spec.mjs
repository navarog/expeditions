// Smoke tests for the production build. They run at 1280x800 ("desktop") and
// 390x844 ("phone"); see playwright.config.mjs.
import { test, expect, expectHealthyPage, imagesSettled, openFilters } from "./fixtures.mjs";

const cards = (page) => page.locator(".cards-container .card");
const searchBox = (page) =>
  page.getByRole("textbox", { name: "Search the card names, abilities, or numbers" });
const typeCounter = (page, alt) =>
  page.locator(".search-count").filter({ has: page.getByAltText(alt, { exact: true }) });
// The mech counter has a "mech"/"mechs" label instead of an icon.
const mechCounter = (page) => page.locator(".search-count").filter({ hasText: /mechs?$/ });

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(cards(page).first()).toBeVisible();
});

test("the page is not blank and cards render", async ({ page, context }) => {
  await expect(page).toHaveTitle("Expeditions Card Search");
  await expect(searchBox(page)).toBeVisible();
  // The first 30 cards are shown; infinite scroll adds more later.
  await expect(cards(page)).toHaveCount(30);
  await expect(typeCounter(page, "Team Icon")).toHaveText("22");
  await expect(typeCounter(page, "Item Icon")).toHaveText("40");
  await expect(typeCounter(page, "Meteorite Icon")).toHaveText("35");
  await expect(typeCounter(page, "Quest Icon")).toHaveText("50");
  await expect(mechCounter(page)).toHaveText("7mechs");
  await imagesSettled(page);
  // Nothing was asked of another host.
  expect(context.elsewhere).toEqual([]);
  expectHealthyPage(page);
});

test("a search finds a known card", async ({ page }) => {
  await searchBox(page).fill("Akiko");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first().locator(".name")).toHaveText("AKIKO");
  expectHealthyPage(page);
});

test("a nonsense search shows no cards and zero counts", async ({ page }) => {
  // The site has no "no results" message; the empty state is an empty list
  // with every counter at 0.
  await searchBox(page).fill("qqzzxxvv");
  await expect(cards(page)).toHaveCount(0);
  for (const alt of ["Team Icon", "Item Icon", "Meteorite Icon", "Quest Icon"]) {
    await expect(typeCounter(page, alt)).toHaveText("0");
  }
  await expect(mechCounter(page)).toHaveText("0mechs");
  expectHealthyPage(page);
});

test("the card type filter narrows the list to quests", async ({ page }) => {
  // A click on a counter shows its kind alone (e2e/count-chips.spec.mjs).
  await typeCounter(page, "Quest Icon").click();
  await expect(typeCounter(page, "Quest Icon")).toHaveText("50");
  await expect(cards(page)).toHaveCount(30);
  // The quest count and the number of cards read the same before the clicks
  // take effect, so the types themselves are waited for.
  await expect(cards(page).locator(".type")).toHaveText(Array(30).fill("quest"));
  expectHealthyPage(page);
});

test("the expansion filter narrows the list to Gears of Corruption", async ({ page }) => {
  await openFilters(page);
  await page.locator("#panel1-content").getByAltText("core expansion", { exact: true }).click();
  await page.locator("#panel1-content").getByAltText("dm expansion", { exact: true }).click();
  await expect(typeCounter(page, "Team Icon")).toHaveText("8");
  await expect(typeCounter(page, "Item Icon")).toHaveText("5");
  await expect(typeCounter(page, "Meteorite Icon")).toHaveText("0");
  await expect(typeCounter(page, "Quest Icon")).toHaveText("0");
  await expect(mechCounter(page)).toHaveText("2mechs");
  // 13 cards and the 2 new mech mats.
  await expect(cards(page)).toHaveCount(15);
  await expect(cards(page).locator("img.expansion-icon")).toHaveCount(15);
  expectHealthyPage(page);
});

test("the expansion filter narrows the list to Duel of Meloch", async ({ page }) => {
  await openFilters(page);
  await page.locator("#panel1-content").getByAltText("core expansion", { exact: true }).click();
  await page.locator("#panel1-content").getByAltText("gc expansion", { exact: true }).click();
  await expect(typeCounter(page, "Team Icon")).toHaveText("2");
  await expect(typeCounter(page, "Item Icon")).toHaveText("10");
  await expect(typeCounter(page, "Meteorite Icon")).toHaveText("10");
  await expect(typeCounter(page, "Quest Icon")).toHaveText("10");
  await expect(mechCounter(page)).toHaveText("0mechs");
  // The set has no mech mat. The first 30 of its 32 cards are shown.
  await expect(cards(page)).toHaveCount(30);
  await expect(cards(page).locator("img.expansion-icon")).toHaveCount(30);
  expectHealthyPage(page);
});

test("a card's details are readable", async ({ page }) => {
  await searchBox(page).fill("Akiko");
  const card = cards(page).first();
  await expect(card.locator(".name")).toHaveText("AKIKO");
  await expect(card.locator(".type")).toHaveText("character");
  await expect(card.locator(".team-number")).toHaveText("I");
  await expect(card.locator(".ability")).toContainText("Gain 1 face-up meteorite OR Solve");
  await imagesSettled(page);
  const broken = await card
    .locator("img")
    .evaluateAll((imgs) => imgs.filter((i) => !i.naturalWidth).map((i) => i.alt));
  expect(broken, "card images that did not load").toEqual([]);
  // The card fits inside the window, so nothing is cut off on a phone.
  const box = await card.boundingBox();
  const viewport = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expectHealthyPage(page);
});

test("scrolling down loads more cards", async ({ page }) => {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => cards(page).count()).toBeGreaterThan(30);
  expectHealthyPage(page);
});
