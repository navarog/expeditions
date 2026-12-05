// The view (search text, the kinds the counters switch, the expansions) is
// kept in the address bar: a reload keeps it, a copied link shows the same
// list, and Back and Forward step through the changes. Google Analytics is
// told nothing of it. Runs at 1280x800 and 390x844.
import { readFileSync } from "node:fs";
import { test, expect, expectHealthyPage, ANALYTICS, COUNTER, openFilters, pageAtRest } from "./fixtures.mjs";

const ID = readFileSync(new URL("../src/App.js", import.meta.url), "utf8").match(/measurementId="(G-[A-Z0-9]+)"/)[1];
const TAG = `https://www.googletagmanager.com/gtag/js?id=${ID}`;

const cards = (page) => page.locator(".cards-container .card");
const searchBox = (page) =>
  page.getByRole("textbox", { name: "Search the card names, abilities, or numbers" });
const typeCounter = (page, alt) =>
  page.locator(".search-count").filter({ has: page.getByAltText(alt, { exact: true }) });
// The mech counter has a "mech"/"mechs" label instead of an icon.
const mechCounter = (page) => page.locator(".search-count").filter({ hasText: /mechs?$/ });
const expansion = (page, name) => page.getByAltText(`${name} expansion`, { exact: true });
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

// Leaves the quests of the base game: a click on the quest counter, and
// Gears of Corruption off in the panel.
async function onlyBaseQuests(page) {
  await typeCounter(page, "Quest Icon").click();
  await openFilters(page);
  await expansion(page, "gc").click();
}
const BASE_QUESTS = { kind: "quest", expansion: "base" };

async function expectBaseQuests(page) {
  await expect(cards(page)).toHaveCount(30);
  await expect(cards(page).locator(".type")).toHaveText(Array(30).fill("quest"));
  await expect(typeCounter(page, "Quest Icon")).toHaveText("40");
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
    await onlyBaseQuests(page);
    await expectParams(page, BASE_QUESTS);
    await expectBaseQuests(page);
    const before = await shownList(page);
    await pageAtRest(page);
    await page.reload();
    await expect(cards(page).first()).toBeVisible();
    await expectParams(page, BASE_QUESTS);
    await expectList(page, before);
    await expectBaseQuests(page);
    await openFilters(page);
    await expect(expansion(page, "core")).not.toHaveClass(/disabled/);
    await expect(expansion(page, "gc")).toHaveClass(/disabled/);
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
    await fresh.route(ANALYTICS, (route) => route.abort());
    // A context made by hand cuts the counter off as it cuts Google off. On
    // this machine's address nothing is counted anyway (e2e/count.spec.mjs).
    await fresh.route(COUNTER, (route) => route.abort());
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
    await expectParams(page, { kind: "item", expansion: "gears" });
    expect(new URL(page.url()).search).toBe("?kind=item&expansion=gears");
    // The five items of Gears of Corruption.
    await expect(cards(page)).toHaveCount(5);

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
    await expectParams(page, { kind: "item", expansion: "gears" });
    await expect(expansion(page, "core")).toHaveClass(/disabled/);
    await expect(cards(page)).toHaveCount(5);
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
  await page.goto("./?kind=quest&kind=mech&expansion=base,gears");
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
  await expect(typeCounter(page, "Team Icon")).toHaveText("20");
  await expect(typeCounter(page, "Quest Icon")).toHaveText("40");
  await expect(mechCounter(page)).toHaveText("7mechs");
  await expect.poll(() => new URL(page.url()).search).toBe("?utm_source=bgg&sort=name");
  // A change of view goes behind them.
  await typeCounter(page, "Quest Icon").click();
  await expect.poll(() => new URL(page.url()).search).toBe("?utm_source=bgg&sort=name&kind=quest");
  expectHealthyPage(page);
});

// What Google Analytics is told. The site has one page; before the view was
// kept in the address the tag was told that page's address once per visit,
// and it must stay that way.
test.describe("Google Analytics and the view", () => {
  const PLAIN = (page) => {
    const { protocol, hostname, pathname } = new URL(page.url());
    return `${protocol}//${hostname}${pathname}`;
  };
  const configured = (page) =>
    page.evaluate(() => window.dataLayer.map((args) => [...args]).filter((args) => args[0] === "config"));
  const accept = (page) => page.getByRole("region", { name: "May we count your visit?" }).getByRole("button", { name: "Accept" });
  // What the browser reports when it shows a page again from its
  // back/forward cache. Played: Playwright's Chromium keeps no page there.
  const comeBack = (page) =>
    page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));

  test("after Accept on a filtered view the site asks for the tag and names the plain address", async ({ page, context }) => {
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
    await searchBox(page).fill("vanquish");
    await typeCounter(page, "Quest Icon").click();
    await expectParams(page, { find: "vanquish", kind: "quest" });

    const asked = page.waitForRequest(TAG);
    await accept(page).click();
    const request = await asked;
    // The request for the tag carries the id and nothing else, and the
    // browser names only the site as its referrer.
    expect(request.url()).toBe(TAG);
    expect(request.headers().referer).toBe(`${new URL(page.url()).origin}/`);
    expect(await configured(page)).toEqual([["config", ID, { page_location: PLAIN(page) }]]);

    // The same on a later visit to a link, with the answer stored. A
    // parameter that is not the view's is passed on as before.
    await pageAtRest(page);
    const again = page.waitForRequest(TAG);
    await page.goto("./?utm_source=bgg&find=vanquish&kind=quest");
    await again;
    await expect(cards(page).first()).toContainText(/vanquish/i);
    expect(await configured(page)).toEqual([["config", ID, { page_location: `${PLAIN(page)}?utm_source=bgg` }]]);
    expect(context.analyticsBlocked).toEqual([TAG, TAG]);
  });

  // In place of Google's tag, which a test must not load: a script that
  // reports every address it is given or shown, the ways Google's tag for
  // this site was seen to learn of one (its code as served on 4 Dec 2026).
  // - It takes the address given with "config" for its hits, and reads the
  //   address bar when it was given none.
  // - When it starts it looks in the address bar, whatever it was given, for
  //   the names Google's "Site search" reads, and reports what it finds as a
  //   search.
  // - It wraps history.pushState and history.replaceState and listens for
  //   popstate and hashchange, and reports each as a page view of the
  //   address bar.
  // - It reports a page shown again from the back/forward cache as a page
  //   view of the address bar.
  // - It reports every click.
  // Its hits go to Google's address for hits and are answered here.
  const STAND_IN = `(() => {
    let told = null;
    let count = 0;
    const hit = (event, address, term) =>
      fetch("https://www.google-analytics.com/g/collect?n=" + ++count + "&en=" + event + "&dl=" + encodeURIComponent(address) + (term === undefined ? "" : "&ep.search_term=" + encodeURIComponent(term)), { method: "POST", mode: "no-cors", keepalive: true }).catch(() => {});
    const run = (args) => {
      if (args[0] !== "config") return;
      told = (args[2] && args[2].page_location) || null;
      hit("page_view", told || location.href);
    };
    [...window.dataLayer].forEach(run);
    const push = window.dataLayer.push;
    window.dataLayer.push = function (...list) {
      list.forEach(run);
      return push.apply(this, list);
    };
    const inAddressBar = new URLSearchParams(location.search);
    const name = ["q", "s", "search", "query", "keyword"].find((name) => inAddressBar.has(name));
    if (name) hit("view_search_results", told || location.href, inAddressBar.get(name));
    for (const name of ["pushState", "replaceState"]) {
      const original = history[name];
      history[name] = function (...args) {
        const result = original.apply(this, args);
        hit("page_view", location.href);
        return result;
      };
    }
    for (const name of ["popstate", "hashchange"]) addEventListener(name, () => hit("page_view", location.href));
    addEventListener("pageshow", (event) => event.persisted && hit("page_view", location.href));
    addEventListener("click", () => hit("click", told || location.href), true);
  })();`;

  // Answers every request to an analytics host here, with the stand-in for
  // the tag, and keeps them all.
  async function standIn(page) {
    const tag = { sent: [], loads: 0 };
    await page.route(ANALYTICS, (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const isTag = url.pathname === "/gtag/js";
      if (isTag) tag.loads++;
      const term = url.searchParams.get("ep.search_term");
      tag.sent.push({
        url: request.url(),
        referer: request.headers().referer,
        load: tag.loads,
        n: Number(url.searchParams.get("n")),
        hit: url.searchParams.has("en") && [url.searchParams.get("en"), url.searchParams.get("dl"), ...(term === null ? [] : [term])],
      });
      if (isTag) return route.fulfill({ contentType: "text/javascript", body: STAND_IN });
      return route.fulfill({ status: 204, body: "" });
    });
    // The hits of this page load (the stand-in numbers them), once hit
    // number `last` has arrived and none before it is missing.
    tag.hitsUpTo = async (last) => {
      const hits = () => tag.sent.filter((request) => request.hit && request.load === tag.loads).sort((a, b) => a.n - b.n);
      await expect.poll(() => hits().map((request) => request.n), { message: "hits" }).toEqual(Array.from({ length: last }, (_, i) => i + 1));
      return hits().map((request) => request.hit);
    };
    return tag;
  }

  test("a tag that reports every address it can see is told nothing of the view", async ({ page }) => {
    const tag = await standIn(page);
    await page.goto("./");
    await expect(cards(page).first()).toBeVisible();
    await typeCounter(page, "Quest Icon").click();
    await searchBox(page).pressSequentially("vanquish");
    await expectParams(page, { find: "vanquish", kind: "quest" });
    // The address the site gives the tag, and the address bar without the view.
    const plain = PLAIN(page);
    const bare = new URL("./", page.url()).href;

    // Accepted on a view with a search and a filter: one page view, of the
    // plain address, and no search.
    await accept(page).click();
    expect(await tag.hitsUpTo(1)).toEqual([["page_view", plain]]);

    // A filter changes the address, and the tag hears of no page view.
    await typeCounter(page, "Meteorite Icon").click();
    await expectParams(page, { find: "vanquish", kind: "meteorite,quest" });
    // The page is shown again from the back/forward cache: the tag reports
    // the address bar, which is without the view for that moment and holds
    // it again right after.
    await comeBack(page);
    expect(await tag.hitsUpTo(3)).toEqual([["page_view", plain], ["click", plain], ["page_view", bare]]);
    await expectParams(page, { find: "vanquish", kind: "meteorite,quest" });
    // Back and Forward go the same steps as without it, and the tag hears
    // of none; what it reports otherwise has the plain address.
    await page.goBack();
    await expectParams(page, { find: "vanquish", kind: "quest" });
    await page.goBack();
    await expectParams(page, { kind: "quest" });
    await page.goForward();
    await expectParams(page, { find: "vanquish", kind: "quest" });
    await page.locator(".site-note span").first().click();
    expect(await tag.hitsUpTo(4)).toEqual([["page_view", plain], ["click", plain], ["page_view", bare], ["click", plain]]);

    // A reload of the address with the search and the filter, the answer
    // stored: again one page view of the plain address, and no search.
    await pageAtRest(page);
    await page.reload();
    await expect(cards(page).first()).toContainText(/vanquish/i);
    await expectParams(page, { find: "vanquish", kind: "quest" });
    await expect.poll(() => tag.loads, { message: "requests for the tag" }).toBe(2);
    expect(await tag.hitsUpTo(1)).toEqual([["page_view", plain]]);

    // Nothing the browser sent to an analytics host, in its address or as
    // its referrer, holds a word of the view.
    expect(tag.sent).toHaveLength(7);
    for (const request of tag.sent) {
      expect(decodeURIComponent(request.url)).not.toMatch(/vanquish|find|kind|meteorite/);
      expect(request.referer).toBe(`${new URL(page.url()).origin}/`);
    }

    // The stand-in does report what it is shown. A change of the address
    // through the method it wrapped:
    await page.evaluate(() => window.history.pushState(null, "", "?seen=yes"));
    expect(await tag.hitsUpTo(2)).toEqual([["page_view", plain], ["page_view", page.url()]]);
    expect(page.url()).toContain("?seen=yes");
    // And a search in the address bar. `q` is the sister sites' name for
    // the search text and is not a parameter of this site's view: the list
    // is the full one, the parameter stays, and the tag reports it as it
    // did before the view was kept in the address.
    await pageAtRest(page);
    await page.goto("./?q=boat");
    await expect(cards(page)).toHaveCount(30);
    await expect(searchBox(page)).toHaveValue("");
    await expect.poll(() => tag.loads, { message: "requests for the tag" }).toBe(3);
    expect(await tag.hitsUpTo(2)).toEqual([["page_view", `${plain}?q=boat`], ["view_search_results", `${plain}?q=boat`, "boat"]]);
    expect(new URL(page.url()).search).toBe("?q=boat");
    expect(page.problems.consoleErrors).toEqual([]);
    expect(page.problems.ownFailures).toEqual([]);
  });

  for (const how of REFUSALS) {
    test(`a page shown again while the browser refuses to change the address is kept from the tag (${how})`, async ({ page }) => {
      await refusing(page, how);
      const tag = await standIn(page);
      await page.goto("./?kind=quest");
      await expect(cards(page).first()).toBeVisible();
      const plain = PLAIN(page);
      await accept(page).click();
      expect(await tag.hitsUpTo(1)).toEqual([["page_view", plain]]);
      // The address cannot be shown without the view, so the tag is not
      // shown the event: its next hit is the click after it.
      await page.evaluate(() => (window.refuseHistory = true));
      await comeBack(page);
      await page.locator(".site-note span").first().click();
      expect(await tag.hitsUpTo(2)).toEqual([["page_view", plain], ["click", plain]]);
      expect(params(page)).toEqual({ kind: "quest" });
      expect(page.problems.consoleErrors).toEqual([]);
    });
  }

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
