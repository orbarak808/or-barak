// Turns photographs into the files the gallery shows, in
// public/images/photography/: <id>-900.webp for the grids and <id>-2400.webp
// for the lightbox, plus <id>-240.webp for frames on the contact section's
// film strips (--strip). Prints each photo's id with the width and height to
// put in src/lib/content/photography.ts.
//
//   node scripts/photos.mjs [--strip] <file> [<file> ...]
//
// The id is the file's name without its extension. Photos are never
// enlarged, and location and camera metadata is left out of the output.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// sharp comes with Next rather than being a dependency of its own
const nextPackage = createRequire(import.meta.url).resolve("next/package.json");
const sharp = createRequire(fs.realpathSync(nextPackage))("sharp");

const OUT = fileURLToPath(new URL("../public/images/photography/", import.meta.url));
const args = process.argv.slice(2);
const strip = args.includes("--strip");
const files = args.filter((arg) => arg !== "--strip");
const sizes = [
  { width: 2400, quality: 80 },
  { width: 900, quality: 80 },
  ...(strip ? [{ width: 240, quality: 75 }] : [])
];

fs.mkdirSync(OUT, { recursive: true });
for (const file of files) {
  const id = path.parse(file).name;
  const [large] = await Promise.all(
    sizes.map(({ width, quality }) =>
      sharp(file)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality, effort: 5 })
        .toFile(path.join(OUT, `${id}-${width}.webp`))
    )
  );
  console.log(`${id}  width: ${large.width}, height: ${large.height}`);
}
