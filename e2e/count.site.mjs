// What e2e/count.spec.mjs needs to know of this site. The spec is the same
// in wyrmsearch, finsearch and expeditions; this file is each site's own.
import { openFilters } from "./fixtures.mjs";

export default {
  /**
   * An address of this site with `word` in every place a visitor's own words
   * or choices can stand: the search text, each parameter of the view, a
   * parameter that is not the site's (under the name the sister sites gave
   * the search too), and the fragment.
   */
  addressWith: (word) => `./?find=${word}&kind=${word}&expansion=${word}&lang=${word}&utm_source=${word}&q=${word}#${word}`,

  // A parameter of the view whose list is short, so the footer is on the page.
  short: "kind=mech",

  /** The site's own filters, each switched once: an expansion in the panel. */
  useFilters: async (page) => {
    await openFilters(page);
    await page.locator("#panel1-content").getByAltText("gc expansion", { exact: true }).click();
  },

  /** The controls beside the question on a first visit, the count chips aside. */
  nearTheQuestion: (page) => [page.locator("#panel1-header").getByTestId("ExpandMoreIcon")],
};
