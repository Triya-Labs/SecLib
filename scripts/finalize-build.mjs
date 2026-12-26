import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
// Not needed to run the app offline.
const skipped = new Set(["sw.js", "_headers", "404.html", "oet-tool.json", "oet-tool.schema.json"]);

const files = readdirSync(dist, { recursive: true })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => !skipped.has(file) && statSync(join(dist, file)).isFile())
  .sort();

const swPath = join(dist, "sw.js");
const template = readFileSync(swPath, "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) hash.update(file).update(readFileSync(join(dist, file)));
const buildId = hash.digest("hex").slice(0, 16);

const precache = files.map((file) => (file === "index.html" ? "/" : `/${file}`));
writeFileSync(
  swPath,
  template.replace("__BUILD_ID__", buildId).replace('"__PRECACHE__"', JSON.stringify(precache)),
);
console.log(`Offline cache ${buildId}: ${precache.length} files`);
