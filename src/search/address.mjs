// The view (search text, the kinds the counters switch, the expansions in
// the panel) <-> the address bar's query string. Pure functions with no
// React, so `npm run test:data` can test them in Node. The same idea as
// wyrmsearch's src/search/address.mjs and finsearch's src/search/filters.mjs.
//
// Each filter is a group of values that can each be switched on or off, all
// on by default. Only what differs from the default is written: a group is
// listed by its switched-on values (an empty value means none), so
// `?find=vanquish&kind=quest&expansion=base` is a full, shareable view and
// the plain address stays plain. Anything unknown is ignored.
//
// The language is a parameter of the view too (`lang`), read and written by
// the rules in src/i18n/i18n.mjs: it is named only where the address would
// be read as another language without it.

import { ENGLISH, LANG_PARAM, languageOf, languageToWrite } from "../i18n/i18n.mjs";

// The search text. Not `q`, the name the sister sites use: Google's tag
// looks in the address bar by itself for `q`, `s`, `search`, `query` and
// `keyword` when it starts (its "Site search", switched on for this site),
// and sends what it finds there to Google Analytics as a search term. No
// parameter of the view may have one of those names; test/address.test.mjs
// checks it. See "View in the address" in CLAUDE.md.
const TEXT_PARAM = "find";

// Order matters: it is the order of the parameters in the address.
// `values` maps the name used in the query object to the one in the address.
export const GROUPS = [
  {
    // One value for each counter at the top of the page. "team" is the
    // counter with the team icon: it switches the character and the
    // companion cards together.
    key: "type",
    param: "kind",
    values: { team: "team", item: "item", meteorite: "meteorite", quest: "quest", mech: "mech" },
  },
  {
    key: "expansion",
    param: "expansion",
    values: { core: "base", gc: "gears" },
  },
];

/** The counter (a value of the "type" group) that switches this card. */
export const kindOf = (card) =>
  card.type === "character" || card.type === "companion" ? "team" : card.type;

export const defaultQuery = () => ({
  text: "",
  ...Object.fromEntries(
    GROUPS.map((group) => [
      group.key,
      Object.fromEntries(Object.keys(group.values).map((value) => [value, true])),
    ])
  ),
  // The language the page is shown in; see src/i18n/i18n.mjs.
  language: ENGLISH,
});

const isDefault = (group, selection) =>
  Object.keys(group.values).every((value) => !!selection?.[value]);

export const toSearchParams = (query) => {
  const params = new URLSearchParams();
  if (query.text) params.set(TEXT_PARAM, query.text);
  for (const group of GROUPS) {
    const selection = query[group.key];
    if (isDefault(group, selection)) continue;
    params.set(
      group.param,
      Object.entries(group.values)
        .filter(([value]) => selection[value])
        .map(([, name]) => name)
        .join(",")
    );
  }
  const language = languageToWrite(query.language || ENGLISH, !!query.text);
  if (language) params.set(LANG_PARAM, language);
  // URLSearchParams writes "," as "%2C". A comma may stand as it is in a query
  // string and reads back the same, so keep `kind=item,quest` readable.
  return params.toString().replace(/%2C/g, ",");
};

export const fromSearchParams = (search) => {
  const params = new URLSearchParams(search);
  const query = defaultQuery();
  query.text = params.get(TEXT_PARAM) || "";
  for (const group of GROUPS) {
    if (!params.has(group.param)) continue;
    const raw = params.get(group.param).trim().toLowerCase();
    const listed = raw ? raw.split(",").map((name) => name.trim()) : [];
    const known = Object.entries(group.values).filter(([, name]) => listed.includes(name));
    // A value that names nothing we know (a typo, an old link) is ignored
    // rather than read as "none", which would empty the list.
    if (listed.length && !known.length) continue;
    query[group.key] = Object.fromEntries(
      Object.entries(group.values).map(([value, name]) => [value, listed.includes(name)])
    );
  }
  // An address with a search text and no language is English: such links
  // were shared from an English site and look for English words.
  query.language = languageOf(params.get(LANG_PARAM), !!query.text);
  return query;
};

// Two views that differ only in the search text. Typing in the search box
// changes the address without adding a Back step for every letter.
export const sameButText = (a, b) =>
  toSearchParams({ ...a, text: "" }) === toSearchParams({ ...b, text: "" });

// The parameters the view owns. Any other parameter of the address (a
// campaign tag, say) is not the site's to change: it stays as it came, in
// front of the view.
export const VIEW_PARAMS = [TEXT_PARAM, ...GROUPS.map((group) => group.param), LANG_PARAM];

// Read the way fromSearchParams reads it, so `f%69nd=…` counts as `find`
// here too.
// (The "&" in front keeps URLSearchParams from dropping a leading "?".)
const isViewParam = (part) =>
  VIEW_PARAMS.includes([...new URLSearchParams(`&${part}`).keys()][0]);

/** `search` without the view's parameters; the rest letter for letter. */
export const withoutView = (search) =>
  search
    .replace(/^\?/, "")
    .split("&")
    .filter((part) => !isViewParam(part))
    .join("&");

/** The query string for `query`: what else `search` holds, then the view. */
export const withView = (search, query) =>
  [withoutView(search), toSearchParams(query)].filter(Boolean).join("&");

/**
 * The page's address as Google Analytics is told it (App.js): `location`
 * without the view's parameters, put together the way Google's tag does it
 * when it is told nothing (scheme, host name, path and query; no port and
 * no fragment). So the tag is told what it read by itself before the view
 * was kept in the address.
 */
export const addressWithoutView = ({ protocol, hostname, pathname, search }) => {
  const rest = withoutView(search);
  return `${protocol}//${hostname}${pathname}${rest ? `?${rest}` : ""}`;
};
