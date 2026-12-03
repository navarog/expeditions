// Makes the WebP icons in src/assets/icons from the PNG masters in scripts/icons.
//
//   node scripts/shrink-icons.mjs
//
// Each master is scaled down to its cap from scripts/icon-caps.mjs (it is never scaled up),
// stripped of metadata and saved as WebP. Some masters carried over 100 kB of embedded
// metadata each. An icon that already has a WebP is left alone, so running the script again
// changes nothing. To make an icon again, for example after changing its master or its cap,
// delete its WebP first.
//
// Needs ImageMagick with WebP support (`magick` from version 7, or `convert` from version 6).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { capFor } from "./icon-caps.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mastersDir = path.join(root, "scripts", "icons");
const iconsDir = path.join(root, "src", "assets", "icons");

// Lossy WebP at quality 90 with lossless alpha. At the size the icons are drawn there is no
// visible difference from the masters, and the files are about a quarter of lossless WebP.
const ENCODE = [
  "-quality", "90",
  "-define", "webp:lossless=false",
  "-define", "webp:alpha-quality=100",
  "-define", "webp:method=6",
];

function findImageMagick() {
  for (const cmd of ["magick", "convert"]) {
    try {
      execFileSync(cmd, ["-version"], { stdio: "ignore" });
      return cmd;
    } catch {
      // try the next one
    }
  }
  console.error("ImageMagick was not found: install it so that `magick` or `convert` runs.");
  process.exit(1);
}

const magick = findImageMagick();
const masters = readdirSync(mastersDir).filter((f) => f.endsWith(".png")).sort();
let made = 0;

for (const file of masters) {
  const name = path.basename(file, ".png");
  const master = path.join(mastersDir, file);
  const webp = path.join(iconsDir, `${name}.webp`);
  if (existsSync(webp)) continue;

  const cap = capFor(name);
  // `>` only ever shrinks an image, keeping its aspect ratio.
  execFileSync(magick, [master, "-strip", "-resize", `${cap}x${cap}>`, ...ENCODE, webp]);
  const size = execFileSync(magick, [webp, "-format", "%wx%h", "info:"]).toString();
  console.log(
    `${name.padEnd(24)} ${String(statSync(master).size).padStart(7)} -> ` +
      `${String(statSync(webp).size).padStart(6)} bytes  ${size}`
  );
  made++;
}

console.log(`${made} icon(s) made, ${masters.length - made} already there.`);
