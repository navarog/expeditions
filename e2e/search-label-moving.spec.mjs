// The label of the empty search field while it moves. When the keyboard
// comes into the field the label goes up and is drawn smaller, in 200 ms,
// and comes back when the keyboard leaves an empty field. Under 360 px this
// site draws the label at rest in smaller letters (src/search/Search.css),
// so that the German one fits a 320 px window; the size of the letters then
// has to move with the label. When it changed at once, the first frame
// after the keyboard came had the larger letters at full scale, and the
// German label ended in "…" for that frame.
//
// The label's transitions are held at moments of their 200 ms and the label
// is read at each: whole, and its letters as drawn (their size by the scale
// they are drawn at) going one way only. Runs at 1280x800 and 390x844, with
// a mouse and with a finger; each test makes the window each of three
// widths under 360 px in turn. In English and in every language of
// languages.site.mjs.
import { test, expect, expectHealthyPage, pageAtRest } from "./fixtures.mjs";
import ships from "./languages.site.mjs";

const WIDTHS = [320, 340, 359];
const MOMENTS = [0, 16, 33, 50, 100, 150, 200];

/** The keyboard comes into the empty field ("enters") or leaves it: the
 * label before, at each moment of its movement, and where it ends. */
const moving = (page, act) =>
  page.evaluate(
    async ([act, moments]) => {
      const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const head = document.querySelector("#panel1-header");
      const label = head.querySelector(".search-summary label");
      const input = head.querySelector(".search-summary input");
      const read = () => {
        const words = document.createRange();
        words.selectNodeContents(label);
        const lines = [...words.getClientRects()].filter((line) => line.width > 0);
        const room = { left: 0, right: window.innerWidth };
        for (let part = label; part && part !== document.documentElement; part = part.parentElement) {
          const box = part.getBoundingClientRect();
          if (getComputedStyle(part).overflowX !== "visible") [room.left, room.right] = [Math.max(room.left, box.left), Math.min(room.right, box.right)];
        }
        const style = getComputedStyle(label);
        return {
          letters: Math.round(parseFloat(style.fontSize) * new DOMMatrix(style.transform).a * 100) / 100,
          lines: new Set(lines.map((line) => Math.round(line.top))).size,
          notShown: Math.round(Math.max(0, ...lines.map((line) => Math.max(line.right - room.right, room.left - line.left))) * 100) / 100,
          endsInDots: style.textOverflow === "ellipsis" && style.overflowX !== "visible" && label.scrollWidth > label.clientWidth,
        };
      };
      // At rest first: a window that has just changed its width can set
      // the label moving too.
      await drawn();
      await Promise.all(label.getAnimations().map((movement) => movement.finished.catch(() => {})));
      const before = read();
      if (act === "enters") input.focus();
      else input.blur();
      for (let i = 0; i < 60 && !label.getAnimations().length; i++) await new Promise((done) => requestAnimationFrame(done));
      const held = label.getAnimations();
      const seen = [];
      for (const moment of moments) {
        for (const movement of held) {
          movement.pause();
          movement.currentTime = moment;
        }
        await drawn();
        seen.push(read());
      }
      for (const movement of held) movement.finish();
      await drawn();
      return { before, seen, after: read(), held: held.length };
    },
    [act, MOMENTS]
  );

const WHOLE = { lines: 1, notShown: 0, endsInDots: false };
const whole = ({ lines, notShown, endsInDots }) => ({ lines, notShown, endsInDots });

for (const language of [null, ...ships.languages.map((entry) => entry.code)]) {
  test(`the label of the empty search field is whole in every frame while it moves, and its letters go one way, under 360 px wide, in ${language ? `the language ${language}` : "English"}`, async ({ page }) => {
    await page.goto(language ? `./?lang=${language}` : "./");
    await expect(page.locator("html")).toHaveAttribute("lang", new RegExp(`^${language || "en"}`, "i"));
    await expect(page.locator(".cards-container > *").first()).toBeVisible();
    await pageAtRest(page);
    await page.evaluate(() => document.fonts.ready);
    const label = page.locator("#panel1-header .search-summary label");
    await expect(label).toHaveAttribute("data-shrink", "false");

    const { height } = page.viewportSize();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height });
      for (const act of ["enters", "leaves"]) {
        const { before, seen, after, held } = await moving(page, act);
        const where = `${width} px wide, the keyboard ${act}`;
        // The label did move, and was held: else nothing was read.
        expect(held, where).toBeGreaterThan(0);
        expect(Math.abs(after.letters - before.letters), where).toBeGreaterThan(1);
        expect.soft(Object.fromEntries(seen.map((read, i) => [`${MOMENTS[i]} ms`, whole(read)]).filter(([, read]) => JSON.stringify(read) !== JSON.stringify(WHOLE))), where).toEqual({});
        // From where it was to where it ends, never back: smaller when
        // the keyboard enters, larger when it leaves.
        const sizes = [before.letters, ...seen.map((read) => read.letters), after.letters];
        const way = act === "enters" ? -1 : 1;
        const back = sizes.flatMap((size, i) => (i && (size - sizes[i - 1]) * way < -0.01 ? [`${sizes[i - 1]} to ${size} px at ${MOMENTS[i - 1] ?? "the end"}${i <= MOMENTS.length ? " ms" : ""}`] : []));
        expect.soft(back, `${where}: the letters as drawn, ${sizes.join(", ")} px`).toEqual([]);
        expect.soft(whole(after), `${where}, at the end`).toEqual(WHOLE);
      }
      await expect(label).toHaveAttribute("data-shrink", "false");
    }
    expectHealthyPage(page);
  });
}
