import { writeFileSync } from "node:fs";
import { auditSection } from "../app/lib/section-audit.ts";
import { readCatalogue } from "./read-catalogue.mjs";

const units = {
  mass: "kg/m", area: "cm²", ix: "cm⁴", iy: "cm⁴", sx: "cm³", sy: "cm³",
  zx: "cm³", zy: "cm³", rx: "cm", ry: "cm", j: "cm⁴",
};
const output = "property-audit.csv";
const { regions, readShard } = readCatalogue();

const csv = [["Region", "Database", "Designation", "Variant", "Family", "Property", "Unit", "Catalogue value", "Expected value", "Deviation %", "Tolerance %", "Check"]];
const summary = [];

for (const region of regions) {
  const row = { region: region.label, sections: 0, checked: 0, flagged: 0, "not checkable": 0 };
  for (const [, database, designation, variant, family, dimensions, properties] of readShard(region.key)) {
    const checks = auditSection({ family, dimensions, properties });
    row.sections += 1;
    if (checks.some((check) => check.basis === "dimensions")) row.checked += 1;
    else row["not checkable"] += 1;

    const failed = checks.filter((check) => !check.ok);
    if (failed.length > 0) row.flagged += 1;
    for (const check of failed) {
      csv.push([
        region.label, database, designation, variant, family, check.key, units[check.key],
        Number(check.stored.toPrecision(6)), Number(check.expected.toPrecision(6)),
        check.deviationPct.toFixed(1), check.tolerancePct, check.method,
      ]);
    }
  }
  summary.push(row);
}

const sum = (key) => summary.reduce((total, row) => total + row[key], 0);
console.table(summary);
console.log(
  `${sum("flagged")} of ${sum("sections")} sections have a value outside tolerance; ` +
    `${sum("not checkable")} lack the dimensions for a check.`,
);

const quote = (cell) => `"${String(cell).replaceAll('"', '""')}"`;
// The byte order mark lets Excel read the unit symbols.
writeFileSync(output, `\uFEFF${csv.map((row) => row.map(quote).join(",")).join("\n")}\n`);
console.log(`Wrote ${csv.length - 1} mismatches to ${output}.`);
