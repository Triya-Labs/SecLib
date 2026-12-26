import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Reads the generated catalogue from `public` or `dist`. */
export function readCatalogue(directory = "public") {
  const manifest = readFileSync(join(root, "app/lib/catalogue-manifest.ts"), "utf8");
  const constant = (name) =>
    JSON.parse(manifest.match(new RegExp(`${name} = ([\\s\\S]*?)(?: as const)?;`))[1]);
  const shards = constant("CATALOGUE_SHARDS");
  const cipher = constant("CATALOGUE_CIPHER");

  function readShard(regionKey) {
    const { file, salt } = shards[regionKey];
    const bytes = readFileSync(join(root, directory, file));
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 14);
    if (file !== `/catalogue/${hash}.sdb`) throw new Error(`${file} does not match its hash`);
    const unlocked = bytes.map(
      (value, index) =>
        value ^ cipher[(index + salt) % cipher.length] ^ ((index * 31 + salt * 17) & 255),
    );
    return JSON.parse(gunzipSync(unlocked));
  }

  return {
    regions: constant("CATALOGUE_REGIONS"),
    total: constant("CATALOGUE_TOTAL"),
    shards,
    readShard,
  };
}
