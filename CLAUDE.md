# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. `README.md` describes the tests, the footer shared with the sister sites, and the licences.

## View in the address
- The search text, the kinds the count chips switch and the expansions in the panel are kept in the query string, so a link shows the same list and a reload keeps it; e.g. `?find=vanquish&kind=quest&expansion=base`. The site has no sorting
- `src/search/address.mjs` writes and reads it (pure functions, tested by `test/address.test.mjs`); default values are left out and unknown or broken values are ignored. `kind` has one value per chip (`team` is the chip that switches the character and companion cards together); `expansion` is `base` or `gears`. A new filter needs an entry in its `GROUPS`
- `src/search/useViewInAddress.js` keeps the view in App and syncs the address: each filter change is a Back step; typing a search is one step (the first letter adds an entry, the rest replace it). App passes `query` and `setQuery` to Search, and works out the first list from the view in the address, so a link never shows the full list first
- Parameters that are not the view's (`utm_source`, say) stay in the address as they came, in front of the view. When the browser refuses a change of the address (Safari throws when it has changed too often in a short time) the hook catches it and tries again a second later
- Google Analytics must learn nothing of the view; before the view was kept in the address its tag was told the one page's address once per visit. Three things keep it so:
  - App gives `setPageAddress` (`src/consent/consent.js`) a function, so the tag is told the address without the view's parameters, put together the way the tag does it by itself (`addressWithoutView` in `address.mjs`). The tag uses the address given with `config` for every hit that names none of its own, and reads the address bar otherwise
  - the hook changes the address with the History methods it took when the page loaded, before a tag could wrap them, and stops `popstate` at its own listener, so a tag that counts changes of the address as page views (Google's can, by a setting of the property) is shown none. Do not call `window.history.pushState` or `replaceState` anywhere else
  - links to the sister sites, which are on this site's origin, get `referrerPolicy="origin"` while the address holds a view
- A new parameter of the view must be in `GROUPS` (or `VIEW_PARAMS`), or it is sent to Google
- The same approach as wyrmsearch's `src/search/address.mjs`; `e2e/address.spec.mjs` covers reload, a copied link, Back and Forward, a refused change, and the three analytics points with a stand-in for Google's tag
