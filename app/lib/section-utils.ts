import type { SteelSection, UnitSystem } from "../types";

export const propertyDefinitions = [
  { key: "mass", label: "Mass", short: "Mass", metric: "kg/m", imperial: "lb/ft", factor: 0.671968975, preference: "low" },
  { key: "area", label: "Area, A", short: "A", metric: "cm²", imperial: "in²", factor: 0.15500031, preference: "neutral" },
  { key: "ix", label: "Major inertia, Iₓ", short: "Iₓ", metric: "cm⁴", imperial: "in⁴", factor: 0.024025096, preference: "high" },
  { key: "iy", label: "Minor inertia, Iᵧ", short: "Iᵧ", metric: "cm⁴", imperial: "in⁴", factor: 0.024025096, preference: "high" },
  { key: "sx", label: "Elastic modulus, Sₓ", short: "Sₓ", metric: "cm³", imperial: "in³", factor: 0.061023744, preference: "high" },
  { key: "sy", label: "Elastic modulus, Sᵧ", short: "Sᵧ", metric: "cm³", imperial: "in³", factor: 0.061023744, preference: "high" },
  { key: "zx", label: "Plastic modulus, Zₓ", short: "Zₓ", metric: "cm³", imperial: "in³", factor: 0.061023744, preference: "high" },
  { key: "zy", label: "Plastic modulus, Zᵧ", short: "Zᵧ", metric: "cm³", imperial: "in³", factor: 0.061023744, preference: "high" },
  { key: "rx", label: "Major radius, rₓ", short: "rₓ", metric: "cm", imperial: "in", factor: 0.393700787, preference: "high" },
  { key: "ry", label: "Minor radius, rᵧ", short: "rᵧ", metric: "cm", imperial: "in", factor: 0.393700787, preference: "high" },
  { key: "j", label: "Torsion constant, J", short: "J", metric: "cm⁴", imperial: "in⁴", factor: 0.024025096, preference: "high" },
  { key: "cw", label: "Warping constant, Cw", short: "Cw", metric: "cm⁶", imperial: "in⁶", factor: 0.003723152, preference: "high" },
] as const;

export type PropertyKey = (typeof propertyDefinitions)[number]["key"];

export function formatNumber(value: number) {
  if (Math.abs(value) >= 1_000_000) {
    return value.toLocaleString("en", { maximumFractionDigits: 0 });
  }
  if (Math.abs(value) >= 1000) {
    return value.toLocaleString("en", { maximumFractionDigits: 1 });
  }
  if (Math.abs(value) >= 10) {
    return value.toLocaleString("en", { maximumFractionDigits: 2 });
  }
  return value.toLocaleString("en", { maximumFractionDigits: 4 });
}

export function convertedProperty(
  section: SteelSection,
  key: PropertyKey,
  unitSystem: UnitSystem,
) {
  const definition = propertyDefinitions.find((candidate) => candidate.key === key);
  const raw = section.properties[key];
  if (!definition || raw == null) return null;
  return {
    ...definition,
    raw,
    value: unitSystem === "metric" ? raw : raw * definition.factor,
    unit: unitSystem === "metric" ? definition.metric : definition.imperial,
  };
}

export function getPropertyRows(section: SteelSection, unitSystem: UnitSystem) {
  return propertyDefinitions.flatMap((definition) => {
    const converted = convertedProperty(section, definition.key, unitSystem);
    return converted ? [converted] : [];
  });
}

export function sectionCsv(section: SteelSection, unitSystem: UnitSystem) {
  const rows = [
    ["Property", "Value", "Unit"],
    ...getPropertyRows(section, unitSystem).map((row) => [
      row.label,
      String(row.value),
      row.unit,
    ]),
  ];
  return rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

export function downloadText(filename: string, text: string, type = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function percentageDelta(candidate: number | null | undefined, source: number | null | undefined) {
  if (candidate == null || source == null || source === 0) return null;
  return ((candidate - source) / source) * 100;
}

