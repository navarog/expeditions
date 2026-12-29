// The cards of Duel of Meloch, as their layouts print them. Run with
// `npm run test:data`.
//
// Source: the publisher's two card layouts, by their own names:
// DoM_StartingCards_r1 (the character Nikte and the companion Nohoch) and
// DoM_DiscoveryCards_r7 (10 items, 10 meteorites and 10 quests, numbered 096
// to 125). Every face prints the set's mark, the letters DM on a red
// hexagon. The table below is what each face prints, read from the layout
// and held against its PDF: the number, the name, the kind, the worker's
// colour, the core value, what stands beside the stars or the meld arrow or
// above the red arrow, what an item gives at once or a quest when solved,
// the quest's two location numbers, an item's coins, and the team's numeral.
// test/card-counts.test.mjs holds the counts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GROUPS, defaultQuery, fromSearchParams, toSearchParams } from "../src/search/address.mjs";
import { expansionName } from "../src/card/words.js";

const url = (path) => new URL(`../${path}`, import.meta.url);
const cards = JSON.parse(readFileSync(url("src/assets/cards.json"), "utf8"));
const set = cards.filter((card) => card.expansion === "dm");

// number, name, kind, worker, core, conditions, benefit, location, coins, team
const PRINTED = [
  [null, "Nikte", "character", "Yellow", "Guile", "Guile, Power", null, null, null, 11],
  [null, "Nohoch", "companion", "Blue", "Power", "Power, Guile", null, null, null, 11],
  ["096", "Howling Urn", "item", "Green", "Guile", null, "Solve", null, 5, null],
  ["097", "Land Sail", "item", "Yellow", "Guile", null, "Boast", null, 5, null],
  ["098", "Mysterious Lamp", "item", "Purple", "Power", null, "Meld", null, 5, null],
  ["099", "Sightstone", "meteorite", "Green", "Power", "Power", null, null, null, null],
  ["100", "Charmstone", "meteorite", "Yellow", "Guile", "Guile", null, null, null, null],
  ["101", "Pullstone", "meteorite", "Purple", "Power", "Guile", null, null, null, null],
  ["102", "Look for Ancient Artifacts", "quest", "Green", "Power", "Guile, Guile", "Coin, Sweep, Card", "1/6", null, null],
  ["103", "Decipher Runic Sarcophagus", "quest", "Yellow", "Guile", "Power", "Coin", "2/7", null, null],
  ["104", "Investigate the Cosmic Gate", "quest", "Purple", "Guile", "Guile, Guile", "Coin, Power, Power, Power", "3/8", null, null],
  ["105", "Flamethrower", "item", "Red", "Power", null, "Vanquish", null, 5, null],
  ["106", "Glowing Crystal", "item", "Blue", "Guile", null, "Gather", null, 5, null],
  ["107", "Smitestone", "meteorite", "Red", "Power", "Power", null, null, null, null],
  ["108", "Skullstone", "meteorite", "Blue", "Guile", "Power", null, null, null, null],
  ["109", "Clear the Hive", "quest", "Red", "Power", "Guile, Guile", "Coin, Draw2Keep1", "4/9", null, null],
  ["110", "Cleanse the Mech of Corruption", "quest", "Blue", "Guile", "Power", "Coin, Upgrade", "5/10", null, null],
  ["111", "Get through the Sandstorm", "quest", "Purple", "Power", "Power, Power", "Coin, Guile, Guile, Guile", "4/6", null, null],
  ["112", "Swapstone", "meteorite", "Yellow", "Power", "Power", null, null, null, null],
  ["113", "Tlaloc Mask", "item", "Blue", "Power", null, "Gather", null, 4, null],
  ["114", "Search the Sinister Tomb", "quest", "Yellow", "Guile", "Power, Power", "Coin, Refresh, DrawCard", "5/9", null, null],
  ["115", "Sievestone", "meteorite", "Blue", "Power", "Guile", null, null, null, null],
  ["116", "Forbidden Scroll", "item", "Yellow", "Power", null, "Solve", null, 4, null],
  ["117", "Ask Shepherds about the Strange Wreck", "quest", "Blue", "Power", "Power, Power", "Coin, MapToken", "2/10", null, null],
  ["118", "Vinestone", "meteorite", "Purple", "Guile", "Power", null, null, null, null],
  ["119", "Jerboa", "item", "Green", "Power", null, "Boast", null, 4, null],
  ["120", "Free the Workers from Meloch’s Influence", "quest", "Green", "Guile", "Guile", "Coin, Meld", "3/7", null, null],
  ["121", "Soarstone", "meteorite", "Green", "Guile", "Guile", null, null, null, null],
  ["122", "Enchanted Macuahuitl", "item", "Purple", "Guile", null, "Meld", null, 4, null],
  ["123", "Resist the Sway of Meloch", "quest", "Red", "Guile", "Guile", "Coin, RescueCard", "1/8", null, null],
  ["124", "Smashstone", "meteorite", "Red", "Guile", "Guile", null, null, null, null],
  ["125", "The Eye of Torus", "item", "Red", "Guile", null, "Vanquish", null, 4, null],
];

test("each card of the set says what its face prints", () => {
  assert.deepEqual(
    set.map((card) => [card.number, card.name, card.type, card.worker, card.core, card.conditions, card.benefit, card.location, card.coins, card.team]),
    PRINTED
  );
});

test("the set's cards follow the mech mats in the list, and no earlier id moved", () => {
  assert.deepEqual(set.map((card) => card.id), Array.from({ length: 32 }, (_, at) => 122 + at));
  assert.deepEqual(cards.slice(0, 115).map((card) => card.id), Array.from({ length: 115 }, (_, at) => at));
  assert.ok(cards.slice(0, 115).every((card) => card.expansion !== "dm"));
});

test("a quest of the set keeps its two location numbers as printed, and every other quest its one", () => {
  for (const card of cards.filter((one) => one.type === "quest")) {
    if (card.expansion === "dm") assert.match(card.location, /^\d{1,2}\/\d{1,2}$/, card.name);
    else assert.ok(Number.isInteger(card.location), card.name);
  }
  // The pairs as the ten faces print them, in the order of their numbers.
  assert.deepEqual(set.filter((card) => card.type === "quest").map((card) => card.location), ["1/6", "2/7", "3/8", "4/9", "5/10", "4/6", "5/9", "2/10", "3/7", "1/8"]);
});

test("the texts say what the faces print, with the pictures in a text as the site names them", () => {
  const by = (number) => set.find((card) => card.number === number);
  assert.equal(by("096").ability, "Whenever you Solve, you may then refresh. If you do, gain $1 per solved quest.");
  assert.equal(by("106").ability, "Whenever you Gather, you may discard a card to treat “/” as “+”.");
  assert.equal(by("107").ability, "Vanquish. If you do, gain $1. [Meld-2] If you trash a worker, gain [Guile] [Power].");
  assert.equal(by("107").meld, "Gain $1 per corruption (max $3).");
  assert.equal(by("103").ability, "Gain [Guile] per star you have placed and [Power] per star you haven’t placed.");
  assert.equal(by("120").name, "Free the Workers from Meloch’s Influence");
  assert.equal(set.find((card) => card.name === "Nohoch").ability, "Pay [Coin] to gain your location’s top corruption OR Vanquish; if this Vanquish removes the location’s final corruption, you may gain the revealed benefit.");
  // Every picture named in a text has its icon.
  for (const card of set)
    for (const [, name] of `${card.ability} ${card.type === "item" ? card.benefit : ""}`.matchAll(/\[(.*?)\]/g))
      assert.ok(existsSync(url(`src/assets/icons/${name}.webp`)), `${card.name}: [${name}]`);
});

// The set's name, once. Two of its quests print the last word so, and the
// set is named by it wherever the repository names the set: to turn the
// name, change it here and in every file this test then lists.
const SET_NAME = "Duel of Meloch";

test("the set's name is spelled one way, as two of its quests print it", () => {
  const word = SET_NAME.split(" ").pop();
  assert.equal(set.filter((card) => card.type === "quest" && card.name.includes(word)).length, 2);
  for (const path of ["public/index.html", "public/manifest.json", "README.md"]) assert.ok(readFileSync(url(path), "utf8").includes(SET_NAME), path);

  // No file of the repository names the set, or its last word, another way:
  // the word with another vowel in its first syllable.
  const other = new RegExp(`\\b${word[0]}[^${word[1]}\\W\\d]${word.slice(2)}\\b`, "i");
  assert.ok(other.test(`${word[0]}o${word.slice(2)}`) && !other.test(word), "the check sees another spelling");
  const root = fileURLToPath(url(""));
  const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, maxBuffer: 64 * 1024 * 1024 })
    .toString()
    .split("\0")
    .filter((path) => path && existsSync(url(path)));
  const spelled = files.filter((path) => other.test(path) || (/\.(mjs|js|jsx|json|md|html|css|py|yml|txt)$/.test(path) || !/\./.test(path) ? other.test(readFileSync(url(path), "utf8")) : false));
  assert.deepEqual(spelled, []);
});

test("the set has its mark: an icon made from a master, and a name for those who cannot see it", () => {
  assert.ok(existsSync(url("scripts/icons/dm-expansion.png")), "the master");
  assert.ok(existsSync(url("src/assets/icons/dm-expansion.webp")), "the icon");
  const t = (text) => text;
  assert.equal(expansionName(t, "dm"), "dm expansion");
});

test("the address says `duel` for the set, beside `base` and `gears`", () => {
  const group = GROUPS.find((one) => one.key === "expansion");
  assert.deepEqual(group.values, { core: "base", gc: "gears", dm: "duel" });
  // Every set of a card is one the panel can switch.
  for (const card of cards) assert.ok(card.expansion in group.values, card.name);

  const only = defaultQuery();
  only.expansion = { core: false, gc: false, dm: true };
  assert.equal(toSearchParams(only), "expansion=duel");
  assert.deepEqual(fromSearchParams("?expansion=duel").expansion, { core: false, gc: false, dm: true });

  const without = defaultQuery();
  without.expansion.dm = false;
  assert.equal(toSearchParams(without), "expansion=base,gears");
  assert.deepEqual(fromSearchParams("?expansion=base,gears").expansion, { core: true, gc: true, dm: false });

  // With all three in the list the address stays plain, and a link from
  // before the set came reads as it did: the sets it names and no other.
  assert.equal(toSearchParams(defaultQuery()), "");
  assert.deepEqual(fromSearchParams("?expansion=base").expansion, { core: true, gc: false, dm: false });
  assert.deepEqual(fromSearchParams("?expansion=gears").expansion, { core: false, gc: true, dm: false });
  assert.deepEqual(fromSearchParams("").expansion, { core: true, gc: true, dm: true });
});
