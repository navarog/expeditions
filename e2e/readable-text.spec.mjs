// The search field's own text can be read while the field is in use: its
// label and the hint in the empty field. "Can be read" is the contrast line
// of WCAG 2 (4.5:1, or 3:1 for large text), worked out from the colours the
// browser computed; see contrast.mjs. Runs at 1280x800 and 390x844.
//
// The count chips beside the field and the faces of the cards are not looked
// at here; the filter panel holds pictures only.
import { test, expect, expectHealthyPage } from "./fixtures.mjs";
import { expectReadable } from "./contrast.mjs";

test("the search field's label and hint can be read while the field is in use", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(".cards-container > *").first()).toBeVisible();
  const field = page.locator(".search-input");
  // In the field and nothing typed: the label is raised and the hint shows.
  await field.locator("input").click();
  await expect(field.locator("label")).toHaveClass(/Mui-focused/);
  const empty = await expectReadable(field, "the empty field in use");
  expect(empty.map((row) => row.kind).sort(), "what the empty field shows").toEqual(["placeholder", "text"]);

  await field.locator("input").pressSequentially("vanquish");
  const typed = await expectReadable(field, "the field with a search in it");
  expect(typed.map((row) => row.kind).sort(), "what the field shows with a search in it").toEqual(["field text", "text"]);
  expectHealthyPage(page);
});
