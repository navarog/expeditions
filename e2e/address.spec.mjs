// The view (search text, the kinds the counters switch, the expansions) is
// kept in the address bar: a reload keeps it, a copied link shows the same
// list, and Back and Forward step through the changes. A link to a sister
// site names only the site while the address holds a view. Runs at 1280x800
// and 390x844.
import { test, expect, expectHealthyPage, openFilters, pageAtRest } from "./fixtures.mjs";

const cards = (page) => page.locator(".cards-container .card");
const searchBox = (page) =>
  page.getByRole("textbox", { name: "Search the card names, abilities, or numbers" });
const typeCounter = (page, alt) =>
  page.locator(".search-count").filter({ has: page.getByAltText(alt, { exact: true }) });
// The mech counter has a "mech"/"mechs" label instead of an icon.
const mechCounter = (page) => page.locator(".search-count").filter({ hasText: /mechs?$/ });
// An expansion's mark in the panel (a card of an expansion has the same mark).
const expansion = (page, name) => page.locator("#panel1-content").getByAltText(`${name} expansion`, { exact: true });
const sisterLinks = (page) => page.locator(".site-links a");
const params = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// The address and the list follow a click, a reload or Back a moment later,
// so the checks after an action wait for them (expect.poll) instead of
// reading them once.
const expectParams = (page, expected) => expect.poll(() => params(page), { message: "the address" }).toEqual(expected);

// What is on screen, in order: the text of the first 30 entries.
const listNow = (page) => cards(page).evaluateAll((list) => list.map((card) => card.innerText));
const shownList = async (page) => {
  await expect(cards(page).first()).toBeVisible();
  return listNow(page);
};
const expectList = (page, expected) =>
  expect.poll(() => listNow(page), { message: "the list on screen" }).toEqual(expected);

// Leaves the quests of the base game and of Duel of Meloch: a click on the
// quest counter, and Gears of Corruption off in the panel. (Gears of
// Corruption has no quest, so the list is the same and the address is not.)
async function questsWithoutGears(page) {
  await typeCounter(page, "Quest Icon").click();
  await openFilters(page);
  await expansion(page, "gc").click();
}
const QUESTS_WITHOUT_GEARS = { kind: "quest", expansion: "base,duel" };

async function expectQuestsWithoutGears(page) {
  await expect(cards(page)).toHaveCount(30);
  await expect(cards(page).locator(".type")).toHaveText(Array(30).fill("quest"));
  await expect(typeCounter(page, "Quest Icon")).toHaveText("50");
  // A counter whose kind is not in the list has the class "out".
  await expect(typeCounter(page, "Team Icon")).toHaveClass(/\bout\b/);
  await expect(typeCounter(page, "Quest Icon")).not.toHaveClass(/\bout\b/);
  await expect(mechCounter(page)).toHaveClass(/\bout\b/);
}

test.describe("changing the view on the page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
  });

  test("the plain address stays plain", async ({ page }) => {
    await pageAtRest(page);
    expect(new URL(page.url()).search).toBe("");
    expectHealthyPage(page);
  });

  test("a filtered view survives a reload", async ({ page }) => {
    await questsWithoutGears(page);
    await expectParams(page, QUESTS_WITHOUT_GEARS);
    await expectQuestsWithoutGears(page);
    const before = await shownList(page);
    await pageAtRest(page);
    await page.reload();
    await expect(cards(page).first()).toBeVisible();
    await expectParams(page, QUESTS_WITHOUT_GEARS);
    await expectList(page, before);
    await expectQuestsWithoutGears(page);
    await openFilters(page);
    await expect(expansion(page, "core")).not.toHaveClass(/disabled/);
    await expect(expansion(page, "gc")).toHaveClass(/disabled/);
    await expect(expansion(page, "dm")).not.toHaveClass(/disabled/);
    expectHealthyPage(page);
  });

  test("a copied address opens the same list in a fresh browser", async ({ page, browser }) => {
    await searchBox(page).fill("power");
    // The first click leaves the items alone, the next two add a kind each.
    await typeCounter(page, "Item Icon").click();
    await typeCounter(page, "Meteorite Icon").click();
    await mechCounter(page).click();
    await expectParams(page, { find: "power", kind: "item,meteorite,mech" });
    await expect(typeCounter(page, "Quest Icon")).toHaveClass(/\bout\b/);
    const before = await shownList(page);
    expect(before.length).toBeGreaterThan(1);
    const copied = page.url();
    // As it reads in the address bar.
    expect(new URL(copied).search).toBe("?find=power&kind=item,meteorite,mech");

    const fresh = await browser.newContext({ viewport: page.viewportSize() });
    // A context made by hand has none of the fixtures' routes, so it is cut
    // off here as theirs are: every request to a host that is not this
    // build's own address is stopped before it leaves, the counter's among
    // them. On this machine's address nothing is counted anyway
    // (e2e/count.spec.mjs).
    const own = new URL(page.url()).origin;
    await fresh.route((url) => url.origin !== own, (route) => route.abort("blockedbyclient"));
    const other = await fresh.newPage();
    await other.goto(copied);
    await expectList(other, before);
    await expect(searchBox(other)).toHaveValue("power");
    await expect(typeCounter(other, "Team Icon")).toHaveClass(/\bout\b/);
    await expect(typeCounter(other, "Quest Icon")).toHaveClass(/\bout\b/);
    await expect(typeCounter(other, "Item Icon")).not.toHaveClass(/\bout\b/);
    await expect(other).toHaveURL(copied);
    await fresh.close();
    expectHealthyPage(page);
  });

  test("Back undoes the last filter and Forward redoes it", async ({ page }) => {
    const full = await shownList(page);
    await typeCounter(page, "Item Icon").click();
    await expect(cards(page).first().locator(".type")).toHaveText("item");
    const onlyItems = await shownList(page);
    await openFilters(page);
    await expansion(page, "core").click();
    await expectParams(page, { kind: "item", expansion: "gears,duel" });
    expect(new URL(page.url()).search).toBe("?kind=item&expansion=gears,duel");
    // The five items of Gears of Corruption and the ten of Duel of Meloch.
    await expect(cards(page)).toHaveCount(15);

    await page.goBack();
    await expectParams(page, { kind: "item" });
    await expect(expansion(page, "core")).not.toHaveClass(/disabled/);
    await expectList(page, onlyItems);

    await page.goBack();
    await expectParams(page, {});
    await expect(typeCounter(page, "Team Icon")).not.toHaveClass(/\bout\b/);
    await expectList(page, full);

    await page.goForward();
    await expectParams(page, { kind: "item" });
    await expect(typeCounter(page, "Team Icon")).toHaveClass(/\bout\b/);
    await expectList(page, onlyItems);

    await page.goForward();
    await expectParams(page, { kind: "item", expansion: "gears,duel" });
    await expect(expansion(page, "core")).toHaveClass(/disabled/);
    await expect(cards(page)).toHaveCount(15);
    expectHealthyPage(page);
  });

  test("a search is one Back step, not one per letter", async ({ page }) => {
    await searchBox(page).pressSequentially("vanquish");
    await expectParams(page, { find: "vanquish" });
    await expect(cards(page).first()).toContainText(/vanquish/i);
    await page.goBack();
    await expectParams(page, {});
    await expect(searchBox(page)).toHaveValue("");
    await expect(cards(page)).toHaveCount(30);
    await page.goForward();
    await expectParams(page, { find: "vanquish" });
    await expect(searchBox(page)).toHaveValue("vanquish");
    expectHealthyPage(page);
  });
});

// A browser can refuse to change the address when it has been changed too
// often in a short time. Safari throws an error. Chrome drops the change
// without one (not in these tests by itself: Playwright starts Chromium with
// that limit switched off). Both are played here: while `window.refuseHistory`
// is set, the browser's two methods throw, or do nothing.
const REFUSALS = ["throws", "drops"];
const refusing = (page, how) =>
  page.addInitScript((how) => {
    for (const name of ["pushState", "replaceState"]) {
      const original = History.prototype[name];
      History.prototype[name] = function (...args) {
        if (!window.refuseHistory) return original.apply(this, args);
        if (how === "throws") throw new DOMException(`Attempt to use history.${name}() too often`, "SecurityError");
      };
    }
  }, how);

for (const how of REFUSALS) {
  test(`the page works on while the browser refuses to change the address (${how})`, async ({ page }) => {
    await refusing(page, how);
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
    await page.evaluate(() => (window.refuseHistory = true));
    await mechCounter(page).click();
    await searchBox(page).pressSequentially("tatanka");
    await expect(searchBox(page)).toHaveValue("tatanka");
    await expect(typeCounter(page, "Team Icon")).toHaveClass(/\bout\b/);
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText("TATANKA");
    expect(params(page)).toEqual({});
    // Once the browser allows it again the address catches up by itself.
    await page.evaluate(() => (window.refuseHistory = false));
    await expectParams(page, { find: "tatanka", kind: "mech" });
    // What was refused arrives as one step.
    await page.goBack();
    await expectParams(page, {});
    await expect(searchBox(page)).toHaveValue("");
    await expect(typeCounter(page, "Team Icon")).not.toHaveClass(/\bout\b/);
    expectHealthyPage(page);
  });
}

// These open an address of their own.
test("Back from the first view leaves the site as before", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("./?kind=quest");
  await expect(cards(page).locator(".type")).toHaveText(Array(30).fill("quest"));
  await expectParams(page, { kind: "quest" });
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("Back from an address that was tidied leaves the site too", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("./?kind=quest&kind=mech&expansion=base,gears,duel");
  await expectParams(page, { kind: "quest" });
  await expect(cards(page).first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("Back through every step ends where the visitor came from", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("./");
  await expect(cards(page).first()).toBeVisible();
  await typeCounter(page, "Quest Icon").click();
  await expectParams(page, { kind: "quest" });
  await expect(typeCounter(page, "Team Icon")).toHaveClass(/\bout\b/);
  await page.goBack();
  await expectParams(page, {});
  await expect(typeCounter(page, "Team Icon")).not.toHaveClass(/\bout\b/);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("after Back, a new search is a step of its own", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("./");
  await expect(cards(page).first()).toBeVisible();
  const site = page.url();
  await searchBox(page).pressSequentially("boat");
  await expectParams(page, { find: "boat" });
  await page.goBack();
  await expect(page).toHaveURL(site);
  await expect(searchBox(page)).toHaveValue("");
  // The entry the visitor came back to is not written over by the next
  // search: Back from that search is the full list again, and only the
  // Back after it leaves the site.
  await searchBox(page).pressSequentially("map");
  await expectParams(page, { find: "map" });
  await page.goBack();
  await expect(page).toHaveURL(site);
  await expect(searchBox(page)).toHaveValue("");
  await expect(cards(page)).toHaveCount(30);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("a link to a filtered view shows that list from the start, never the full one", async ({ page }) => {
  // Every list the page has drawn, by the kinds of its cards.
  await page.addInitScript(() => {
    window.listsDrawn = [];
    new MutationObserver(() => {
      const kinds = [...new Set([...document.querySelectorAll(".cards-container .card .type")].map((type) => type.textContent))].join();
      if (kinds && window.listsDrawn.at(-1) !== kinds) window.listsDrawn.push(kinds);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("./?find=vanquish&kind=quest");
  await expect(cards(page).first()).toContainText(/vanquish/i);
  await expect(searchBox(page)).toHaveValue("vanquish");
  await pageAtRest(page);
  expect(await page.evaluate(() => window.listsDrawn)).toEqual(["quest"]);
  expectHealthyPage(page);
});

test("a broken address shows the full list and is tidied; parameters of others stay", async ({ page }) => {
  await page.goto("./?kind=dragon&utm_source=bgg&expansion=,,&sort=name&find=");
  await expect(cards(page)).toHaveCount(30);
  await expect(typeCounter(page, "Team Icon")).toHaveText("22");
  await expect(typeCounter(page, "Quest Icon")).toHaveText("50");
  await expect(mechCounter(page)).toHaveText("7mechs");
  await expect.poll(() => new URL(page.url()).search).toBe("?utm_source=bgg&sort=name");
  // A change of view goes behind them.
  await typeCounter(page, "Quest Icon").click();
  await expect.poll(() => new URL(page.url()).search).toBe("?utm_source=bgg&sort=name&kind=quest");
  expectHealthyPage(page);
});

// The sister sites share this site's host, so a link to one would hand it
// this page's whole address as the referrer. While the address holds a
// view, the links name the site alone (src/App.js).
test.describe("the links to the sister sites and the view", () => {
  test("a link to a sister site names only the site as referrer while the address holds a view", async ({ page }) => {
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
    // On the plain address the links are as they were: no policy of their
    // own, so a sister site on the same origin is told this page's address.
    expect(await sisterLinks(page).evaluateAll((links) => links.map((link) => link.getAttribute("referrerpolicy")))).toEqual([null, null, null]);

    await searchBox(page).fill("vanquish");
    await expectParams(page, { find: "vanquish" });
    await expect(sisterLinks(page).first()).toHaveAttribute("referrerpolicy", "origin");
    // Four results, so the footer with its own links is on screen too.
    await expect(page.getByRole("contentinfo")).toBeVisible();
    expect(await sisterLinks(page).evaluateAll((links) => links.map((link) => link.getAttribute("referrerpolicy")))).toEqual(Array(6).fill("origin"));

    // What the browser then sends: the first link is pointed at a file of
    // this build, which is on the same origin as the sister sites are on
    // the live one.
    const origin = new URL(page.url()).origin;
    const target = new URL("robots.txt", page.url()).href;
    await pageAtRest(page);
    await sisterLinks(page).first().evaluate((link, href) => (link.href = href), target);
    const followed = page.waitForRequest(target);
    await sisterLinks(page).first().click();
    expect((await followed).headers().referer).toBe(`${origin}/`);
  });

  test("the links name only the site for as long as the address holds a view, also one the visitor has left", async ({ page }) => {
    await refusing(page, "drops");
    await page.goto("./?kind=team,item,meteorite,quest");
    await expect(cards(page).first()).toBeVisible();
    await expect(sisterLinks(page).first()).toHaveAttribute("referrerpolicy", "origin");
    // The visitor switches the mechs back on, and the browser will not
    // change the address: the list is the full one, the address still
    // names the view.
    await page.evaluate(() => (window.refuseHistory = true));
    await mechCounter(page).click();
    await expect(mechCounter(page)).not.toHaveClass(/\bout\b/);
    expect(params(page)).toEqual({ kind: "team,item,meteorite,quest" });
    await expect(sisterLinks(page).first()).toHaveAttribute("referrerpolicy", "origin");
    // The address follows, and the links are as on the plain address.
    await page.evaluate(() => (window.refuseHistory = false));
    await expectParams(page, {});
    await expect(sisterLinks(page).first()).not.toHaveAttribute("referrerpolicy");
    expectHealthyPage(page);
  });

  test("on the plain address a link to a sister site names the page, as before", async ({ page }) => {
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
    const target = new URL("robots.txt", page.url()).href;
    await pageAtRest(page);
    const here = page.url();
    await sisterLinks(page).first().evaluate((link, href) => (link.href = href), target);
    const followed = page.waitForRequest(target);
    await sisterLinks(page).first().click();
    expect((await followed).headers().referer).toBe(here);
  });
});
