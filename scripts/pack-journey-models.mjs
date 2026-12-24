// Run after exporting a new copy of any of these models into public/journey.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL("../public/journey/", import.meta.url));
const models = [
  "zedone.glb",
  "kerala/reception.glb",
  "kerala/centerpiece.glb",
  "kerala/flower_pot.glb",
  "kerala/stage.glb",
  "kerala/stage_flowers.glb",
  "kerala/canopy.glb",
];

for (const model of models) {
  const original = await readFile(join(root, model));
  const packed = gzipSync(original, { level: 9 });
  const output = join(root, "compressed", model);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, packed);
  console.log(`${model}  ${original.length} → ${packed.length} bytes`);
}
