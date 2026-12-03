// Keeps the icons small: every shipped icon is a WebP within its cap, every icon the cards or
// the code ask for exists, and nothing unused is bundled.
//
// The card components load icons with require(`../assets/icons/${name}.webp`), so webpack
// bundles every file in src/assets/icons that matches, used or not.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { capFor, MAX_BYTES } from "../scripts/icon-caps.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const iconsDir = path.join(root, "src", "assets", "icons");
const mastersDir = path.join(root, "scripts", "icons");
const cards = JSON.parse(readFileSync(path.join(root, "src", "assets", "cards.json"), "utf8"));
const iconFiles = readdirSync(iconsDir).sort();

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "assets" ? [] : sourceFiles(p);
    return /\.(jsx?|css)$/.test(e.name) ? [p] : [];
  });
}
const code = sourceFiles(path.join(root, "src")).map((f) => readFileSync(f, "utf8")).join("\n");

// Width and height from a WebP header (simple lossy, lossless, or extended format).
function webpSize(file) {
  const b = readFileSync(file);
  assert.equal(b.toString("ascii", 0, 4), "RIFF", `${file} is not a RIFF file`);
  assert.equal(b.toString("ascii", 8, 12), "WEBP", `${file} is not a WebP file`);
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  }
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  if (chunk === "VP8 ") {
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}

// Every icon name the components build from the card data. Mirrors src/card/*.jsx and the
// expansion filter in src/search/Search.jsx, which shows a badge for every expansion.
function iconsFromCards() {
  const names = new Set();
  const list = (s) => (s ? s.split(", ").filter(Boolean) : []);
  const inText = (s) => [...(s ?? "").matchAll(/\[(.*?)\]/g)].map((m) => m[1]);
  for (const card of cards) {
    names.add(`${card.core}-v2`);
    names.add(`Worker${card.worker}-v2`);
    names.add(`${card.expansion}-expansion`);
    inText(card.ability).forEach((n) => names.add(n));
    const conditions = list(card.conditions);
    if (card.type === "character" || card.type === "companion") {
      conditions.forEach((c, i) => names.add(`${c}-v2`).add(`Star-${i + 1}`));
    } else if (card.type === "meteorite") {
      conditions.forEach((c, i) => names.add(`${c}-v2`).add(`Meld-${i + 1}`));
    } else if (card.type === "item") {
      inText(card.benefit).forEach((n) => names.add(n));
    } else if (card.type === "quest") {
      const letter = card.location > 6 ? (card.location > 13 ? "N" : "C") : "S";
      names.add(`Location-${letter}`);
      conditions.forEach((c) => names.add(c));
      list(card.benefit).forEach((n) => names.add(n));
    }
  }
  return names;
}

// Icon names written out in full in the code, for example `../assets/icons/Quest.webp`.
function iconsNamedInCode() {
  return new Set(
    [...code.matchAll(/assets\/icons\/([A-Za-z0-9-]+)\.webp/g)].map((m) => m[1])
  );
}

test("every shipped icon is a WebP within its cap in pixels and bytes", () => {
  assert.ok(iconFiles.length > 0);
  for (const file of iconFiles) {
    assert.match(file, /\.webp$/, `${file} is not a WebP; run node scripts/shrink-icons.mjs`);
    const name = path.basename(file, ".webp");
    const [w, h] = webpSize(path.join(iconsDir, file));
    const cap = capFor(name);
    assert.ok(Math.max(w, h) <= cap, `${file} is ${w}x${h}, over its cap of ${cap} px`);
    const bytes = statSync(path.join(iconsDir, file)).size;
    assert.ok(bytes <= MAX_BYTES, `${file} is ${bytes} bytes, over ${MAX_BYTES}`);
  }
});

test("every shipped icon has a PNG master to be made again from", () => {
  for (const file of iconFiles) {
    const master = `${path.basename(file, ".webp")}.png`;
    assert.ok(readdirSync(mastersDir).includes(master), `scripts/icons/${master} is missing`);
  }
});

test("the code asks for WebP icons only", () => {
  assert.doesNotMatch(code, /assets\/icons\/[^"'`)]*\.(png|jpe?g)/);
});

test("every icon the cards or the code refer to exists", () => {
  const shipped = new Set(iconFiles.map((f) => path.basename(f, ".webp")));
  const missing = [...iconsFromCards(), ...iconsNamedInCode()].filter((n) => !shipped.has(n));
  assert.deepEqual(missing, []);
});

test("no unreferenced image is bundled", () => {
  const used = new Set([...iconsFromCards(), ...iconsNamedInCode()]);
  const unused = iconFiles.filter((f) => !used.has(path.basename(f, ".webp")));
  assert.deepEqual(unused, [], "remove these from src/assets/icons or use them");

  // Other pictures in src/assets are only bundled when a stylesheet or script names them.
  const others = readdirSync(path.join(root, "src", "assets")).filter((f) =>
    /\.(png|jpe?g|webp|gif|svg|avif)$/.test(f)
  );
  for (const f of others) assert.ok(code.includes(`assets/${f}`), `src/assets/${f} is unused`);
});

test("the maintainer scripts read images that exist", () => {
  // For example scripts/make-icons.mjs, which draws the favicons from the Team icon's master.
  const scriptsDir = path.join(root, "scripts");
  const scripts = readdirSync(scriptsDir).filter((f) => f.endsWith(".mjs"));
  const named = scripts.flatMap((f) =>
    [...readFileSync(path.join(scriptsDir, f), "utf8").matchAll(
      /["'`]((?:src|scripts|public)\/[A-Za-z0-9_./-]+\.(?:png|jpe?g|webp|svg))["'`]/g
    )].map((m) => [f, m[1]])
  );
  const missing = named.filter(([, p]) => !existsSync(path.join(root, p)));
  assert.deepEqual(missing, []);
});

test("every folder of images is named in the licence notes", () => {
  // The game's images are not covered by the MIT licence, and README and NOTICE say where
  // they are. Moving images to a folder the notes do not name would quietly put them under
  // it. A folder counts as named when it or a folder above it is.
  const skip = new Set(["node_modules", "build", ".git", "test"]);
  const imageDirs = (dir) =>
    readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) return skip.has(e.name) ? [] : imageDirs(rel);
      return dir && /\.(png|jpe?g|webp|gif|svg|avif|ico)$/i.test(e.name) ? [dir] : [];
    });
  const readme = readFileSync(path.join(root, "README.md"), "utf8").split(/^## Licence and credits$/m)[1] ?? "";
  const notice = readFileSync(path.join(root, "NOTICE"), "utf8");
  // Only a folder written as a folder counts: "scripts/icons/" names scripts/icons, but
  // "scripts/cards.xlsx" does not name scripts.
  const names = (text, folder) =>
    new RegExp(`(^|[\\s\`(])${folder.replace(/[.]/g, "\\.")}/(?=[\\s,.;:\`)]|$)`).test(text);
  const named = (text, dir) =>
    dir.split("/").some((_, i, parts) => names(text, parts.slice(0, i + 1).join("/")));
  for (const dir of new Set(imageDirs(""))) {
    assert.ok(named(readme, dir), `README's licence section does not name ${dir}/`);
    assert.ok(named(notice, dir), `NOTICE does not name ${dir}/`);
  }
});
