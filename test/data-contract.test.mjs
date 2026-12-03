// Data-contract tests for src/assets/cards.json. Run with "npm run test:data".
//
// The schema below is taken from the code that reads the cards: src/App.js,
// src/card/*.jsx and src/search/Search.jsx. A card that breaks it either
// crashes the page (a missing icon file throws inside React and the whole
// list goes blank) or silently disappears from the list (an unknown type or
// expansion is filtered out).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ASSETS = join(ROOT, "src/assets");
const ICONS = join(ASSETS, "icons");
const SNAPSHOT = join(ROOT, "test/fixtures/card-ids.json");

const cards = JSON.parse(readFileSync(join(ASSETS, "cards.json"), "utf8"));
const iconNames = new Set(
  readdirSync(ICONS).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4))
);

const TYPES = ["character", "companion", "item", "meteorite", "quest"]; // Card.jsx and Search.jsx
const STARTING = ["character", "companion"]; // StartingCard.jsx
const EXPANSIONS = ["core", "gc"]; // Search.jsx expansion filter, <expansion>-expansion.png
const CORES = ["Power", "Guile"]; // <core>-v2.png
const WORKERS = ["Yellow", "Blue", "Green", "Red", "Purple"]; // Worker<colour>-v2.png

// Known data defects: [card id, check name, why]. Each entry silences one
// failure. Fix the card, then delete its entry. None are known today.
const KNOWN_DEFECTS = [];

const label = (c) => `${c.name} (${c.type})`;
const isKnown = (card, check) =>
  KNOWN_DEFECTS.some(([id, name]) => id === card.id && name === check);

/** Runs `fn(card)` on every card; collects all failures into one message. */
function eachCard(check, fn, filter = () => true) {
  const failures = [];
  for (const card of cards.filter(filter)) {
    const problems = [fn(card)].flat().filter(Boolean);
    if (isKnown(card, check)) {
      // A fixed card must not keep its exception, or the next defect would hide behind it.
      if (!problems.length) failures.push(`id ${card.id}: fixed, delete its KNOWN_DEFECTS entry`);
      continue;
    }
    for (const p of problems) failures.push(`id ${card.id} "${label(card)}": ${p}`);
  }
  assert.deepEqual(failures, [], `${check}:\n  ${failures.join("\n  ")}\n`);
}

const isInt = (v) => Number.isInteger(v);
const nonEmpty = (v) => typeof v === "string" && v.trim() !== "";
const list = (v) => String(v).split(", ");

/** Icon names in card text, as renderImagesInText reads them. */
function textIcons(text) {
  return [...String(text ?? "").matchAll(/\[(.*?)\]/g)].map((m) => m[1]);
}

/** QuestCard.jsx: location 1-6 is S, 7-13 is C, 14 and up is N. */
const locationLetter = (n) => (n > 6 ? (n > 13 ? "N" : "C") : "S");

/** Every icon file a card needs, as the card components build the names. */
function cardIcons(c) {
  const icons = [`${c.core}-v2`, `Worker${c.worker}-v2`, ...textIcons(c.ability)];
  if (c.expansion !== "core") icons.push(`${c.expansion}-expansion`);
  if (STARTING.includes(c.type)) {
    list(c.conditions).forEach((cond, i) => icons.push(`Star-${i + 1}`, `${cond}-v2`));
  }
  if (c.type === "item") icons.push(...textIcons(c.benefit));
  if (c.type === "meteorite") {
    list(c.conditions).forEach((cond, i) => icons.push(`Meld-${i + 1}`, `${cond}-v2`));
  }
  if (c.type === "quest") {
    icons.push(`Location-${locationLetter(c.location)}`, ...list(c.conditions), ...list(c.benefit));
  }
  return icons;
}

test("cards.json is a non-empty array", () => {
  assert.ok(Array.isArray(cards) && cards.length > 0);
});

test("every card has the shared fields with the right types", () => {
  eachCard("shared fields", (c) => [
    !isInt(c.id) && `id must be an integer, got ${JSON.stringify(c.id)}`,
    !nonEmpty(c.name) && "name must be a non-empty string",
    !TYPES.includes(c.type) && `type must be one of ${TYPES}, got ${JSON.stringify(c.type)}`,
    !EXPANSIONS.includes(c.expansion) &&
      `expansion must be one of ${EXPANSIONS}, got ${JSON.stringify(c.expansion)}`,
    !CORES.includes(c.core) && `core must be one of ${CORES}, got ${JSON.stringify(c.core)}`,
    !WORKERS.includes(c.worker) && `worker must be one of ${WORKERS}, got ${JSON.stringify(c.worker)}`,
    !nonEmpty(c.ability) && "ability must be a non-empty string",
  ]);
});

test("ids are 0, 1, 2, ... with no gaps", () => {
  // App.js keeps the cards in an array sorted by id and looks them up with
  // allCards[id], so an id must equal the card's position. A gap or a
  // duplicate shows the wrong card or crashes the page.
  const ids = cards.map((c) => c.id).sort((a, b) => a - b);
  assert.deepEqual(ids, cards.map((_, i) => i));
});

test("starting cards have the fields StartingCard.jsx reads", () => {
  eachCard(
    "starting card fields",
    (c) => [
      !(isInt(c.team) && c.team > 0) && `team must be a positive whole number, got ${c.team}`,
      !nonEmpty(c.conditions) && "conditions must be a non-empty string",
      // Only Star-1.png and Star-2.png exist.
      nonEmpty(c.conditions) && list(c.conditions).length > 2 && "at most 2 conditions",
    ],
    (c) => STARTING.includes(c.type)
  );
});

test("each team has one character and one companion", () => {
  const teams = {};
  for (const c of cards.filter((c) => STARTING.includes(c.type))) {
    (teams[c.team] ||= []).push(c.type);
  }
  const bad = Object.entries(teams)
    .filter(([, types]) => types.sort().join() !== "character,companion")
    .map(([team, types]) => `team ${team}: ${types.join(", ")}`);
  assert.deepEqual(bad, []);
});

test("item cards have the fields ItemCard.jsx reads", () => {
  eachCard(
    "item fields",
    (c) => [
      !nonEmpty(c.benefit) && "benefit must be a non-empty string",
      !(isInt(c.coins) && c.coins >= 0) && `coins must be a whole number >= 0, got ${c.coins}`,
      !/^\d{3}$/.test(c.number) && `number must look like "001", got ${JSON.stringify(c.number)}`,
    ],
    (c) => c.type === "item"
  );
});

test("meteorite cards have the fields MeteoriteCard.jsx reads", () => {
  eachCard(
    "meteorite fields",
    (c) => [
      !nonEmpty(c.conditions) && "conditions must be a non-empty string",
      // Only Meld-1.png and Meld-2.png exist.
      nonEmpty(c.conditions) && list(c.conditions).length > 2 && "at most 2 conditions",
      !nonEmpty(c.meld) && "meld must be a non-empty string",
      !/^\d{3}$/.test(c.number) && `number must look like "001", got ${JSON.stringify(c.number)}`,
    ],
    (c) => c.type === "meteorite"
  );
});

test("quest cards have the fields QuestCard.jsx reads", () => {
  eachCard(
    "quest fields",
    (c) => [
      !(isInt(c.location) && c.location >= 1 && c.location <= 20) &&
        `location must be a whole number from 1 to 20, got ${c.location}`,
      !nonEmpty(c.conditions) && "conditions must be a non-empty string",
      // QuestCard splits benefit on ", " and would crash on null.
      !nonEmpty(c.benefit) && "benefit must be a non-empty string",
      !/^\d{3}$/.test(c.number) && `number must look like "001", got ${JSON.stringify(c.number)}`,
    ],
    (c) => c.type === "quest"
  );
});

test("card numbers are unique", () => {
  const seen = new Map();
  const dupes = [];
  for (const c of cards.filter((c) => c.number !== null)) {
    if (seen.has(c.number)) dupes.push(`number ${c.number}: "${seen.get(c.number)}" and "${label(c)}"`);
    seen.set(c.number, label(c));
  }
  assert.deepEqual(dupes, [], `duplicates:\n  ${dupes.join("\n  ")}`);
});

test("ids are stable: no existing id changes meaning or disappears", () => {
  const current = Object.fromEntries(
    [...cards].sort((a, b) => a.id - b.id).map((c) => [String(c.id), label(c)])
  );
  if (process.env.UPDATE_CARD_IDS) {
    writeFileSync(SNAPSHOT, JSON.stringify(current, null, 2) + "\n");
    return;
  }
  const snapshot = JSON.parse(readFileSync(SNAPSHOT, "utf8"));
  const changed = Object.entries(snapshot)
    .filter(([id, name]) => current[id] !== name)
    .map(([id, name]) =>
      current[id] === undefined ? `id ${id} "${name}" is gone` : `id ${id} was "${name}", now "${current[id]}"`
    );
  assert.deepEqual(
    changed,
    [],
    `Card ids changed meaning:\n  ${changed.join("\n  ")}\n\n` +
      "An id should keep pointing at the same card, so data fixes cannot swap cards by accident.\n" +
      "Adding cards is fine. If a change above is intended (for example a corrected card\n" +
      "name), update the snapshot and commit it:\n\n" +
      "  UPDATE_CARD_IDS=1 npm run test:data\n" +
      `  git add ${relative(ROOT, SNAPSHOT)}\n`
  );
});

test("every [Icon] token in card text has an icon file", () => {
  eachCard("text icons", (c) =>
    [...textIcons(c.ability), ...(c.type === "item" ? textIcons(c.benefit) : [])]
      .filter((name) => !iconNames.has(name))
      .map((name) => `[${name}] has no src/assets/icons/${name}.png`)
  );
});

test("every icon a card draws has a file", () => {
  eachCard("card icons", (c) =>
    cardIcons(c)
      .filter((name) => !iconNames.has(name))
      .map((name) => `needs src/assets/icons/${name}.png`)
  );
});

test("card text has balanced [icon] markers", () => {
  eachCard("markers", (c) =>
    [c.ability, c.benefit, c.meld]
      .filter(Boolean)
      .some((t) => (t.match(/\[/g) || []).length !== (t.match(/\]/g) || []).length) && "unbalanced [ ]"
  );
});

test("every image and font in src/assets is used", () => {
  // A file counts as used when the source code names it, or when a card
  // needs it (see cardIcons). The expansion filter shows every expansion icon.
  const source = listFiles(join(ROOT, "src"))
    .filter((f) => /\.(jsx?|css|scss)$/.test(f))
    .map((f) => readFileSync(f, "utf8").replace(/\\/g, ""))
    .join("\n");
  const needed = new Set([
    ...cards.flatMap(cardIcons),
    ...EXPANSIONS.map((e) => `${e}-expansion`),
  ]);
  const orphans = listFiles(ASSETS)
    .filter((f) => !f.endsWith(".json"))
    .filter((f) => {
      const name = f.split(/[\\/]/).pop();
      if (source.includes(name)) return false;
      return !(f.startsWith(ICONS) && needed.has(name.replace(/\.png$/, "")));
    })
    .map((f) => relative(ROOT, f));
  assert.deepEqual(orphans, [], `files nothing refers to:\n  ${orphans.join("\n  ")}`);
});

test("card counts match the publisher's component lists", () => {
  // Source (Stonemaier Games, read 2026-12-03):
  //   https://stonemaiergames.com/games/expeditions/gears-of-corruption/
  //     "4 new character/companion pairs" (also "8 starting cards"), and in the
  //     designer's notes "a cycle of 5 powerful items (1 per color)".
  // Not checked: the core game page lists "123 uniquely illustrated/designed
  // cards" with no split by type, and that total includes cards this site does
  // not show (mech cards, for example). The expansion's "6 discovery cards"
  // are not split by type either.
  const count = (expansion, type) =>
    cards.filter((c) => c.expansion === expansion && c.type === type).length;
  assert.deepEqual(
    {
      "Gears of Corruption characters": count("gc", "character"),
      "Gears of Corruption companions": count("gc", "companion"),
      "Gears of Corruption items": count("gc", "item"),
    },
    {
      "Gears of Corruption characters": 4,
      "Gears of Corruption companions": 4,
      "Gears of Corruption items": 5,
    }
  );
});

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)]
  );
}
