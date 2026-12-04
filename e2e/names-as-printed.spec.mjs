// Three card titles and one sentence read on the page as the cards print
// them: item 012 is AWAKENED SHARD in two words, quests 055 and 063 have the
// printed apostrophe in TARKOVSKY’S, and item 002 says "guile" with a small
// letter. A visitor who types the keyboard's apostrophe, no apostrophe, or the
// name of item 012 as one word still gets the card, without the guess note.
// Runs at 1280x800 and 390x844; see playwright.config.mjs.
import { test, expect, expectHealthyPage } from "./fixtures.mjs";

const cards = (page) => page.locator(".cards-container .card");
const searchBox = (page) =>
  page.getByRole("textbox", { name: "Search the card names, abilities, or numbers" });
const note = (page) => page.locator(".suggestion-note");

const QUEST_TITLES = ["LEARN ABOUT TARKOVSKY’S EXPEDITION", "TRACK TARKOVSKY’S TRAIL"];

/** The title is no wider than the column it stands in, between the icons left and right of it. */
async function expectTitleInItsColumn(card) {
  const { title, column } = await card.evaluate((el) => {
    const width = (selector) => el.querySelector(selector).getBoundingClientRect().width;
    return { title: width(".name"), column: width(".middle-column") };
  });
  expect(title, "the title is wider than its column").toBeLessThanOrEqual(column + 0.5);
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(cards(page).first()).toBeVisible();
});

test("item 012 reads AWAKENED SHARD, in two words", async ({ page }) => {
  await searchBox(page).fill("awakened shard");
  await expect(cards(page)).toHaveCount(1);
  const card = cards(page).first();
  await expect(card.locator(".card-id")).toHaveText("012");
  await expect(card.locator(".name")).toHaveText("AWAKENED SHARD");
  await expect(note(page)).toHaveCount(0);
  await expectTitleInItsColumn(card);
  expectHealthyPage(page);
});

test("the name of item 012 typed as one word still shows it, without a note", async ({ page }) => {
  await searchBox(page).fill("awakenedshard");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first().locator(".name")).toHaveText("AWAKENED SHARD");
  await expect(note(page)).toHaveCount(0);
  expectHealthyPage(page);
});

test("a link with the name of item 012 as one word still shows it", async ({ page }) => {
  await page.goto("./?find=awakenedshard");
  await expect(searchBox(page)).toHaveValue("awakenedshard");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first().locator(".name")).toHaveText("AWAKENED SHARD");
  await expect(note(page)).toHaveCount(0);
  expectHealthyPage(page);
});

for (const text of ["tarkovsky's", "tarkovsky’s", "tarkovsky", "tarkovskys"]) {
  test(`“${text}” shows quests 055 and 063 with the printed apostrophe`, async ({ page }) => {
    await searchBox(page).fill(text);
    await expect(cards(page)).toHaveCount(2);
    await expect(cards(page).locator(".card-id")).toHaveText(["055", "063"]);
    await expect(cards(page).locator(".name")).toHaveText(QUEST_TITLES);
    await expect(note(page)).toHaveCount(0);
    for (const card of await cards(page).all()) await expectTitleInItsColumn(card);
    expectHealthyPage(page);
  });
}

test("item 002 says guile with a small letter", async ({ page }) => {
  await searchBox(page).fill("mitz valve");
  await expect(cards(page)).toHaveCount(1);
  const card = cards(page).first();
  await expect(card.locator(".card-id")).toHaveText("002");
  await expect(card.locator(".ability")).toContainText("you may decrease your guile to 3 and gain $3.");
  expectHealthyPage(page);
});
