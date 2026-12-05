// Name suggestions (src/suggest/suggest.mjs) in the real build: a misspelt
// name shows the closest cards under a note saying it is a guess; a search
// that finds something, or nothing close to any name, is as it was. Runs at
// 1280x800 and 390x844.
import { test, expect, expectHealthyPage } from "./fixtures.mjs";

const cards = (page) => page.locator(".cards-container .card");
const searchBox = (page) =>
  page.getByRole("textbox", { name: "Search the card names, abilities, or numbers" });
const note = (page) => page.locator(".suggestion-note");
const typeCounter = (page, alt) =>
  page.locator(".search-count").filter({ has: page.getByAltText(alt, { exact: true }) });
const mechCounter = (page) => page.locator(".search-count").filter({ hasText: /mechs?$/ });

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(cards(page).first()).toBeVisible();
});

test("a misspelt mech shows the closest name under a note", async ({ page }) => {
  await searchBox(page).fill("tatnka");
  await expect(note(page)).toHaveText("Nothing matches “tatnka”. Showing the closest names instead.");
  await expect(note(page)).toHaveAttribute("role", "status");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toContainText("TATANKA");
  await expect(mechCounter(page)).toHaveText("1mech");
  expectHealthyPage(page);
});

test("a link with a misspelt name shows the same guess", async ({ page }) => {
  await page.goto("./?find=tatnka");
  await expect(searchBox(page)).toHaveValue("tatnka");
  await expect(note(page)).toHaveText("Nothing matches “tatnka”. Showing the closest names instead.");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toContainText("TATANKA");
  expectHealthyPage(page);
});

test("a search that finds something shows no note", async ({ page }) => {
  await searchBox(page).fill("tatanka");
  await expect(cards(page)).toHaveCount(1);
  await expect(note(page)).toHaveCount(0);
});

test("a search with no name near it stays empty, without a note", async ({ page }) => {
  await searchBox(page).fill("xylophone");
  await expect(cards(page)).toHaveCount(0);
  await expect(note(page)).toHaveCount(0);
  await expect(typeCounter(page, "Item Icon")).toHaveText("0");
  expectHealthyPage(page);
});

test("a guess is never a card the filters remove", async ({ page }) => {
  // "recn" is closest to Recon Drone, an item, then Recover a Stolen Map, a quest.
  await searchBox(page).fill("recn");
  await expect(cards(page)).toHaveCount(2);
  await expect(cards(page).nth(0)).toContainText("RECON DRONE");
  // Only the quests: the item is not offered.
  await typeCounter(page, "Quest Icon").click();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toContainText("RECOVER A STOLEN MAP");
  await expect(note(page)).toBeVisible();
});

test("a text whose matches the filters remove is not a typo", async ({ page }) => {
  // "change" is in the text of one meteorite. With meteorites off the list is
  // empty, and Changa, one letter away, is not offered.
  await page.goto("./?kind=team,item,quest,mech");
  await searchBox(page).fill("change");
  await expect(cards(page)).toHaveCount(0);
  await expect(note(page)).toHaveCount(0);
});
