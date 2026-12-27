import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { readCatalogue } from "../scripts/read-catalogue.mjs";

// Run `npm run build` first: these tests check dist/.
const { regions, shards, total: expectedTotal, readShard } = readCatalogue("dist");
// The raw catalogue is kept out of the public repository, so it may be absent.
const sourcePath = "catalogue-source/sections.private.json";
const source = existsSync(sourcePath) ? JSON.parse(readFileSync(sourcePath, "utf8")) : null;

test("every regional shard decodes to the expected sections", () => {
  let total = 0;
  const ids = new Set();
  for (const region of regions) {
    const rows = readShard(region.key);
    assert.equal(rows.length, region.count);
    for (const row of rows) {
      ids.add(row[0]);
      assert.equal(row[1], region.database);
      assert.ok(row[2]);
      assert.ok(row[6].area > 0);
    }
    if (source) {
      const original = source.sections.filter((section) => section.region === region.key);
      assert.deepEqual(
        rows.map((row) => [row[0], row[2], row[8]?.was.area ?? row[6].area]),
        original.map((section) => [section.id, section.designation, section.properties.area]),
      );
    }
    total += rows.length;
  }
  assert.equal(total, expectedTotal);
  assert.equal(ids.size, total);
});

test("the service worker precaches everything the app needs", () => {
  const sw = readFileSync("dist/sw.js", "utf8");
  assert.doesNotMatch(sw, /__BUILD_ID__|__PRECACHE__/);
  const precache = JSON.parse(sw.match(/const PRECACHE = (\[.*?\]);/)[1]);
  for (const path of precache) {
    assert.ok(existsSync(`dist${path === "/" ? "/index.html" : path}`), path);
  }
  for (const file of readdirSync("dist/assets")) assert.ok(precache.includes(`/assets/${file}`));
  for (const { file } of Object.values(shards)) assert.ok(precache.includes(file));
  assert.ok(precache.includes("/"));
});

test("the web manifest meets the install requirements", () => {
  const web = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
  assert.equal(web.short_name, "SecLib");
  assert.equal(web.display, "standalone");
  for (const icon of web.icons.filter((item) => item.type === "image/png")) {
    const png = readFileSync(`dist${icon.src}`);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
  for (const [size, purpose] of [["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"]]) {
    assert.ok(web.icons.some((icon) => icon.sizes === size && icon.purpose === purpose));
  }
});

test("the raw catalogue is not deployed", () => {
  assert.ok(!readdirSync("dist", { recursive: true }).some((file) => file.includes("private")));
});
