// Checks the card and mech data against the publisher's component lists.
// Run with `npm run test:data`.
//
// Sources: the rulebooks in Stonemaier Games' public rules folder, linked from
// https://stonemaiergames.com/games/expeditions/rules-faq/ ("The Expeditions
// rulebooks are available for download"):
//   Exp_Rulebook_r31.pdf (core game), page 1, "Components".
//   Expansion/EXP_GC_Rulebook_r8.pdf (Gears of Corruption), page 2,
//   "Components", and page 3, "Initial setup".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = (name) => JSON.parse(readFileSync(new URL(`../src/assets/${name}`, import.meta.url)));
const cards = load("cards.json");
const mechs = load("mechs.json");

function countBy(list) {
  const counts = {};
  for (const { expansion, type } of list) {
    counts[expansion] ??= {};
    counts[expansion][type] = (counts[expansion][type] ?? 0) + 1;
  }
  return counts;
}

test("cards per set and type match the component lists", () => {
  assert.deepEqual(countBy(cards), {
    // Core rulebook p. 1: 12 starting cards (6 characters, 6 companions in
    // matching pairs), 25 item cards, 25 meteorite cards, 40 quest cards.
    core: { character: 6, companion: 6, item: 25, meteorite: 25, quest: 40 },
    // GC rulebook p. 2: 8 starting cards (4 character/companion pairs) and
    // 6 discovery cards, "5 new & 1 replacement". The new ones are items
    // (p. 3: "Shuffle the 5 new item cards into the discovery deck"); the
    // replacement is core item 011, checked below.
    // Not here yet: the 12 corruption cards, because no published file shows
    // all of them.
    gc: { character: 4, companion: 4, item: 5 },
  });
});

test("Aether Mirror is the corrected card from Gears of Corruption", () => {
  // GC rulebook p. 3: replace item 011 with the card "showing a 'Refresh'
  // instant benefit and an end-of-game value of $4".
  const mirror = cards.find((card) => card.number === "011");
  assert.equal(mirror.name, "Aether Mirror");
  assert.equal(mirror.benefit, "Refresh");
  assert.equal(mirror.coins, 4);
});

test("mechs per set match the component lists", () => {
  // Core rulebook p. 1: 5 mech mats. GC rulebook p. 2: 7 mech mats
  // (2 new, 5 replacements) and 7 mech cards, one per mech.
  assert.deepEqual(countBy(mechs), { core: { mech: 5 }, gc: { mech: 2 } });
  assert.deepEqual(
    mechs.map((mech) => mech.name),
    ["Tatanka", "Marsh Strider", "Odin’s Wrath", "Lumberjack", "Highlander", "Scarecrow", "Mole"],
  );
});

test("every mech has its ability and starting resources", () => {
  for (const mech of mechs) {
    assert.equal(mech.type, "mech");
    assert.ok(mech.ability, `${mech.name} has no ability`);
    assert.ok(Number.isInteger(mech.power) && Number.isInteger(mech.guile), `${mech.name}: power and guile`);
    // Each of the 7 mech cards shown on GC rulebook p. 4 has 6 starting
    // resources in total, split between power and guile.
    assert.equal(mech.power + mech.guile, 6, `${mech.name}: power + guile`);
  }
});

test("ids are unique and match each entry's place in the list", () => {
  // The app looks entries up by id, so cards, then mechs, must be numbered
  // 0, 1, 2, ... without gaps.
  const all = [...cards, ...mechs];
  assert.deepEqual(all.map((entry) => entry.id), all.map((_, index) => index));
});

test("existing card ids are unchanged", () => {
  // The 115 cards as they were before mechs were added, in id order.
  const names = ["Akiko", "Jiro", "Matthew", "Caesar", "Anna", "Wojtek", "Vesna", "Voltan", "Gunter", "Nacht", "Olga", "Changa", "Scythe", "Mitz Valve", "Synergy Halo", "Universal Vise", "Cranial Implant", "Occult Nexus", "Arcane Blade", "Exosuit", "Chaos Grenade", "Tesla Pistol", "Aether Mirror", "AwakenedShard", "Amulet of Bravado", "Deceptor Crystal", "Parasitic Gauntlet", "Aether-Vision Goggles", "Hover Coil", "Jet Pack", "Riftmask", "Recon Drone", "Flex Capacitor", "Portal Orb", "Dark Prophet Staff", "Aether Converter", "Fusion Link", "Mindstone", "Sunstone", "Yellowstone", "Goldstone", "Leechstone", "Cluestone", "Bravestone", "Charterstone", "Greenstone", "Mapstone", "Redstone", "Aidstone", "Herostone", "Queststone", "Alanstone", "Brainstone", "Gearstone", "Bluestone", "Fuelstone", "Cipherstone", "Purplestone", "Cullstone", "Aetherstone", "Morphstone", "Meldstone", "Clear the Blockaded Bridge", "Find a Former Factory Engineer", "Interrogate Meteorite Eyewitnesses", "Sweep the Field", "Learn about Tarkovsky's Expedition", "Chart a Course North", "Save a Lost Lumberjack", "Drive off the Marauders", "Salvage an Idle Mech", "Repair a Damaged Mech", "Hack through Vines to Find a Hidden Entrance", "Brave the Eerie Tunnel", "Track Tarkovsky's Trail", "Trap the Zombies", "Unearth Some Strange Rocks", "Locate the Meteor Epicenter", "Raze a Corrupted Building", "Banish the Squatters", "Placate Possessed Animals", "Rescue a Trapped Mercenary", "Clear a Path into the Town", "Search the Mining Town for Fuel and Survivors", "Befriend a Local Legend", "Cure a Whale of Parasites", "Pillage the Tower", "Scout the Abandoned Base", "Communicate with the Beast", "Recover a Stolen Map", "Activate the Ancient", "Offer an Arcane Sacrifice", "Save a Captive from a Dark Ritual", "Study Meteorites on the Village Outskirts", "Talk with the Protectors of the Cave", "Lure and Confront the Cave Monsters", "Find a Secret Passage", "Hack Robot Guardians", "Weaken the Leviathan", "Identify Members of a Lost Expedition", "Close the Vortex", "Control the Possessed", "Bjorn", "Mox", "Freya", "Loki", "Zehra", "Kar", "Baaliahon", "Zephon", "Tesla Megacharger", "Sword of Nogai", "The Eagle", "Ancient Wine", "Tainted Medallion"];
  assert.deepEqual(cards.slice(0, names.length).map((card) => card.name), names);
});
