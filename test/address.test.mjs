// Checks how the view (search text, the kinds the counters switch, the
// expansions) is written to the address bar and read back, and what is left
// of an address without it: src/search/address.mjs. Run with
// `npm run test:data`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GROUPS,
  VIEW_PARAMS,
  addressWithoutView,
  defaultQuery,
  fromSearchParams,
  kindOf,
  sameButText,
  toSearchParams,
  withView,
  withoutView,
} from "../src/search/address.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const entries = [...read("../src/assets/cards.json"), ...read("../src/assets/mechs.json")];
const group = (key) => GROUPS.find((g) => g.key === key);

const roundTrip = (query) => fromSearchParams(toSearchParams(query));

test("the default view writes nothing, so the plain address stays plain", () => {
  assert.equal(toSearchParams(defaultQuery()), "");
  assert.deepEqual(fromSearchParams(""), defaultQuery());
});

test("every value of every filter survives a round trip, alone and all together", () => {
  for (const g of GROUPS) {
    for (const value of Object.keys(g.values)) {
      // Switch off just this one value.
      const query = defaultQuery();
      query[g.key][value] = false;
      const search = toSearchParams(query);
      assert.ok(search.startsWith(`${g.param}=`), `${g.key}.${value} writes ${g.param}: ${search}`);
      assert.deepEqual(roundTrip(query), query, `${g.key}.${value} off`);
      // Leave only this one value on.
      const only = defaultQuery();
      for (const other of Object.keys(g.values)) only[g.key][other] = other === value;
      assert.equal(toSearchParams(only), `${g.param}=${g.values[value]}`);
      assert.deepEqual(roundTrip(only), only, `only ${g.key}.${value}`);
    }
    // Every value off.
    const query = defaultQuery();
    for (const value of Object.keys(g.values)) query[g.key][value] = false;
    assert.deepEqual(roundTrip(query), query, `${g.key}, all off`);
  }
});

test("every combination of the switches survives a round trip, with and without a text", () => {
  const switches = GROUPS.flatMap((g) => Object.keys(g.values).map((value) => [g.key, value]));
  for (let bits = 0; bits < 2 ** switches.length; bits++)
    for (const text of ["", "boat"]) {
      const query = { ...defaultQuery(), text };
      switches.forEach(([key, value], i) => (query[key][value] = !!(bits & (1 << i))));
      assert.deepEqual(roundTrip(query), query, toSearchParams(query));
    }
});

test("a filter with nothing switched on is written as an empty value", () => {
  const query = defaultQuery();
  for (const value of Object.keys(query.type)) query.type[value] = false;
  assert.equal(toSearchParams(query), "kind=");
  assert.deepEqual(fromSearchParams("?kind="), query);
});

test("the search text survives a round trip, whatever it holds", () => {
  for (const text of ["vanquish", "gain 1 [Coin] & 50%", "a+b = c", "#7?x=1&kind=quest", "jalapeño ☃", " two  spaces "]) {
    const query = { ...defaultQuery(), text };
    assert.deepEqual(roundTrip(query), query, text);
  }
});

test("a full view reads as short, plain words", () => {
  const query = defaultQuery();
  query.text = "vanquish";
  query.type = { team: false, item: false, meteorite: false, quest: true, mech: false };
  query.expansion.gc = false;
  assert.equal(toSearchParams(query), "find=vanquish&kind=quest&expansion=base");
});

test("lists keep their commas readable, and a comma in the search text reads back", () => {
  const query = defaultQuery();
  query.type.team = false;
  query.type.mech = false;
  query.text = "power, guile";
  assert.equal(toSearchParams(query), "find=power,+guile&kind=item,meteorite,quest");
  assert.deepEqual(roundTrip(query), query);
});

test("broken or unknown parameters are ignored without an error", () => {
  const plain = defaultQuery();
  for (const search of [
    "?kind=dragon", // names no kind: ignored, not read as "no kinds"
    "?kind=character", // the counter switches characters and companions together, as "team"
    "?expansion=,,,",
    "?expansion=gc", // the data's own word; the address says "gears"
    "?sort=name&order=desc", // this site has no sorting
    "?utm_source=x&page=3",
    "?%E0%A4%A=1", // broken percent encoding
    "?&&&=",
    "?find",
    "?FIND=boat&KIND=quest", // names are lower case
    "?q=boat&search=boat", // the sister sites' name for the search text, and others, are not this site's
  ])
    assert.deepEqual(fromSearchParams(search), plain, search);
});

test("unknown values next to known ones are dropped; case and spaces do not matter", () => {
  const query = fromSearchParams("?kind=Quest, dragon ,MECH");
  assert.deepEqual(query.type, { team: false, item: false, meteorite: false, quest: true, mech: true });
});

test("the first of a repeated parameter wins", () => {
  assert.equal(fromSearchParams("?find=boat&find=map").text, "boat");
  assert.equal(toSearchParams(fromSearchParams("?kind=quest&kind=mech")), "kind=quest");
});

test("every card and mech has a counter and an expansion switch, and every switch has entries", () => {
  assert.deepEqual(new Set(Object.keys(group("type").values)), new Set(entries.map(kindOf)));
  assert.deepEqual(new Set(Object.keys(group("expansion").values)), new Set(entries.map((entry) => entry.expansion)));
  // The team counter is the characters and the companions, nothing else.
  assert.deepEqual(
    new Set(entries.filter((entry) => kindOf(entry) === "team").map((entry) => entry.type)),
    new Set(["character", "companion"])
  );
});

test("parameter names and value names are unique", () => {
  assert.deepEqual(VIEW_PARAMS, ["find", "kind", "expansion", "lang"]);
  assert.equal(new Set(VIEW_PARAMS).size, VIEW_PARAMS.length);
  for (const g of GROUPS) {
    const names = Object.values(g.values);
    assert.equal(new Set(names).size, names.length, g.key);
    for (const name of names) assert.match(name, /^[a-z-]+$/, `${g.key}: ${name}`);
  }
});

// Google's tag does not wait to be told the address for this: when it starts
// it looks in the address bar for these names ("Site search" in the
// property's Enhanced measurement, switched on for this site with Google's
// own list) and sends the value it finds to Google Analytics as a search
// term. A parameter of the view with one of these names would hand the view
// to Google.
const READ_BY_GOOGLE_AS_A_SEARCH = ["q", "s", "search", "query", "keyword"];

test("no parameter of the view has a name that Google's tag reads from the address as a search", () => {
  for (const name of VIEW_PARAMS) assert.ok(!READ_BY_GOOGLE_AS_A_SEARCH.includes(name.toLowerCase()), name);
  // Nor does a view as it is written, with a text, every filter changed and
  // another language.
  const query = { ...defaultQuery(), text: "boat", language: "de" };
  for (const g of GROUPS) query[g.key][Object.keys(g.values)[0]] = false;
  const written = [...new URLSearchParams(toSearchParams(query)).keys()];
  assert.deepEqual(written, VIEW_PARAMS);
  for (const name of written) assert.ok(!READ_BY_GOOGLE_AS_A_SEARCH.includes(name), name);
});

test("only a change of the search text counts as typing", () => {
  const a = defaultQuery();
  assert.ok(sameButText(a, { ...a, text: "boat" }));
  assert.ok(!sameButText(a, { ...a, type: { ...a.type, quest: false } }));
  assert.ok(!sameButText(a, { ...a, expansion: { ...a.expansion, gc: false } }));
});

test("parameters that are not the view's stay as they came, in front of the view", () => {
  const quests = fromSearchParams("?kind=quest");
  assert.equal(withView("?utm_source=bgg&utm_medium=forum", quests), "utm_source=bgg&utm_medium=forum&kind=quest");
  // Letter for letter: not decoded, not encoded again, not reordered.
  assert.equal(withView("?b=%7e+x&a&=&c=1=2", quests), "b=%7e+x&a&=&c=1=2&kind=quest");
  // What the address held of the view is replaced, wherever it stood.
  assert.equal(withView("?kind=mech&utm_source=bgg&find=old&expansion=base", quests), "utm_source=bgg&kind=quest");
  assert.equal(withView("?utm_source=bgg&kind=mech", defaultQuery()), "utm_source=bgg");
  assert.equal(withView("", defaultQuery()), "");
  assert.equal(withView("?", quests), "kind=quest");
});

test("nothing of the view is left in an address without it, however it was spelt", () => {
  for (const [search, rest] of [
    ["", ""],
    ["?find=boat", ""],
    ["?find=boat&kind=quest&expansion=gears", ""],
    ["?find=boat&find=map&kind=&kind", ""], // repeated, empty, without a value
    ["?f%69nd=boat&k%69nd=quest", ""], // spelt with percent codes: read as find and kind
    ["?utm_source=bgg&find=boat&fbclid=abc&kind=quest", "utm_source=bgg&fbclid=abc"],
    ["?FIND=boat&q=boat&query=boat&kinds=quest", "FIND=boat&q=boat&query=boat&kinds=quest"], // not the view's names
  ]) {
    assert.equal(withoutView(search), rest, search);
    // Whatever was removed is exactly what the view reads.
    assert.deepEqual(fromSearchParams(rest), defaultQuery(), search);
  }
});

test("Google Analytics is told the address its tag read before, without the view", () => {
  const at = (href) => addressWithoutView(new URL(href));
  const site = "https://navarog.github.io/expeditions/";
  assert.equal(at(site), site);
  assert.equal(at(`${site}?find=boat&kind=quest&expansion=base`), site);
  assert.equal(at(`${site}?utm_source=bgg&find=boat&kind=quest`), `${site}?utm_source=bgg`);
  // A parameter that is not the view's is passed on as before, whatever its
  // name: `q` is the sister sites' word, not this site's.
  assert.equal(at(`${site}?q=boat&kind=quest`), `${site}?q=boat`);
  // Without the view the address is the one the tag builds by itself:
  // scheme, host name, path and query, no port and no fragment.
  assert.equal(at(`${site}?utm_source=bgg#top`), `${site}?utm_source=bgg`);
  assert.equal(at("http://127.0.0.1:4220/expeditions/?kind=mech#x"), "http://127.0.0.1/expeditions/");
});
