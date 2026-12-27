import test from "node:test";
import assert from "node:assert/strict";
import { auditSection, propertiesFromDimensions } from "../app/lib/section-audit.ts";
import { correctSection } from "../scripts/catalogue-corrections.mjs";
import { readCatalogue } from "../scripts/read-catalogue.mjs";

const near = (actual, expected, pct) =>
  assert.ok(Math.abs(actual / expected - 1) * 100 < pct, `${actual} is not within ${pct}% of ${expected}`);

test("dimensions reproduce published HE160M properties", () => {
  const computed = propertiesFromDimensions({
    family: "ih",
    dimensions: { d: 180, bf: 166, tw: 14, tf: 23 },
  });
  near(computed.area, 97.05, 4);
  near(computed.ix, 5098, 3);
  near(computed.iy, 1759, 1);
  near(computed.sx, 566, 3);
  near(computed.zy, 325, 1);
});

test("closed and unsymmetrical shapes match hand calculations", () => {
  const box = propertiesFromDimensions({ family: "hollow", dimensions: { h: 100, b: 100, t: 10 } });
  near(box.area, 36, 0.001);
  near(box.ix, (10 ** 4 - 8 ** 4) / 12, 0.001);
  near(box.j, 9 ** 3, 0.001);

  const pipe = propertiesFromDimensions({ family: "chs", dimensions: { od: 100, t: 5 } });
  near(pipe.ix, (Math.PI * (10 ** 4 - 9 ** 4)) / 64, 0.001);

  // Legs 100 x 100 x 10: centroid 2.868 cm from the heel.
  const angle = propertiesFromDimensions({ family: "angle", dimensions: { leg1: 100, leg2: 100, t: 10 } });
  near(angle.area, 19, 0.001);
  near(angle.ix, 180, 0.1);
  near(angle.sx, 180 / (10 - 2.868), 0.1);
});

test("wrong and zero values are flagged, correct ones are not", () => {
  const dimensions = { h: 100, b: 100, t: 10 };
  const good = { area: 36, ix: 492, iy: 492, sx: 98.4, sy: 98.4 };
  const failed = (properties) =>
    auditSection({ family: "hollow", dimensions, properties })
      .filter((check) => !check.ok)
      .map((check) => check.key);
  assert.deepEqual(failed(good), []);
  assert.deepEqual(failed({ ...good, ix: 49.2 }), ["ix"]);
  assert.deepEqual(failed({ ...good, sx: 0 }), ["sx"]);
  assert.deepEqual(failed({ ...good, mass: 60 }), ["mass"]);
});

test("records without enough dimensions are skipped", () => {
  assert.equal(propertiesFromDimensions({ family: "hollow", dimensions: { h: 315 } }), null);
});

test("corrections keep the source value and pass the audit", () => {
  const source = {
    database: "MEXICAN", designation: "OR127X7.9", family: "hollow",
    dimensions: { h: 127, b: 127, t: 7.9 },
    properties: { mass: 28.41, area: 36.19, ix: 83.66, iy: 83.66, sx: 131.42, sy: 131.42, rx: 1.52, ry: 1.52, j: 1334.6 },
  };
  const fixed = correctSection(source);
  assert.equal(fixed.properties.ix, 836.6);
  near(fixed.properties.rx, 4.8, 1);
  assert.equal(fixed.corrections.was.ix, 83.66);
  assert.equal(source.properties.ix, 83.66);
  assert.ok(auditSection(source).some((check) => !check.ok));
  assert.ok(auditSection(fixed).every((check) => check.ok));

  const untouched = { ...source, designation: "OR100X5" };
  assert.equal(correctSection(untouched), untouched);
});

test("every corrected section passes the audit, except the known open ones", () => {
  const { regions, readShard } = readCatalogue();
  const open = [];
  let corrected = 0;
  for (const region of regions) {
    for (const [, , designation, , family, dimensions, properties, , corrections] of readShard(region.key)) {
      if (!corrections) continue;
      corrected += 1;
      if (auditSection({ family, dimensions, properties }).some((check) => !check.ok)) open.push(designation);
    }
  }
  assert.ok(corrected > 400);
  // Only their minor inertia was clear; their thicknesses still do not fit.
  assert.deepEqual(open.sort(), ["M125X75", "M150X75", "M200X100", "M250X125", "M300X150"]);
});
