import type { SectionProperties, SteelSection } from "../types";

/**
 * Independent check of the published properties. Each value is recalculated
 * from the section dimensions, and related values are checked against each
 * other. The catalogue itself is never changed.
 */

export type AuditedProperty =
  | "mass" | "area" | "ix" | "iy" | "sx" | "sy" | "zx" | "zy" | "rx" | "ry" | "j";

export type AuditCheck = {
  key: AuditedProperty;
  basis: "dimensions" | "relation";
  method: string;
  /** Catalogue units: cm, cm², cm³, cm⁴ or kg/m. */
  stored: number;
  expected: number;
  deviationPct: number;
  tolerancePct: number;
  ok: boolean;
};

const STEEL_KG_PER_M_PER_CM2 = 0.785;
/** Relations between published values only differ through rounding. */
const RELATION_TOLERANCE_PCT = 3;

/**
 * The geometry model has sharp corners and parallel flanges. Real sections have
 * root fillets, rounded corners or tapered flanges, so each family needs its own
 * slack. Tolerances sit just outside the normal spread for the catalogue.
 */
function geometryTolerance(family: string, key: AuditedProperty) {
  if (family === "chs") return 5;
  if (key === "area") return 10;
  if (family === "hollow") return 20;
  // Tapered flanges move much of the flange material towards the web.
  if (["ih", "channel", "tee"].includes(family) && ["iy", "sy", "zy"].includes(key)) return 30;
  return 15;
}

type Rect = { x: number; y: number; w: number; h: number; sign?: -1 };
type Computed = Partial<Record<AuditedProperty, number>>;

/** Rectangles in cm, positioned by their top left corner. */
function fromRects(rects: Rect[]): Computed {
  let area = 0;
  let mx = 0;
  let my = 0;
  for (const { x, y, w, h, sign = 1 } of rects) {
    const a = sign * w * h;
    area += a;
    mx += a * (y + h / 2);
    my += a * (x + w / 2);
  }
  const cx = my / area;
  const cy = mx / area;
  let ix = 0;
  let iy = 0;
  for (const { x, y, w, h, sign = 1 } of rects) {
    ix += sign * ((w * h ** 3) / 12 + w * h * (y + h / 2 - cy) ** 2);
    iy += sign * ((h * w ** 3) / 12 + w * h * (x + w / 2 - cx) ** 2);
  }
  const left = Math.min(...rects.map((r) => r.x));
  const right = Math.max(...rects.map((r) => r.x + r.w));
  const top = Math.min(...rects.map((r) => r.y));
  const bottom = Math.max(...rects.map((r) => r.y + r.h));
  return {
    area,
    ix,
    iy,
    sx: ix / Math.max(cy - top, bottom - cy),
    sy: iy / Math.max(cx - left, right - cx),
  };
}

/** Returns null when the record does not hold enough dimensions. */
export function propertiesFromDimensions(section: SteelSection): Computed | null {
  const cm = (value: number | undefined) => (value && value > 0 ? value / 10 : 0);
  const s = section.dimensions;
  const [d, bf, tw, tf] = [cm(s.d), cm(s.bf), cm(s.tw), cm(s.tf)];
  const [t, leg1, leg2, h, b] = [cm(s.t), cm(s.leg1), cm(s.leg2), cm(s.h), cm(s.b)];

  switch (section.family) {
    case "ih": {
      if (!d || !bf || !tw || !tf) return null;
      const web = d - 2 * tf;
      return {
        ...fromRects([
          { x: 0, y: 0, w: bf, h: tf },
          { x: (bf - tw) / 2, y: tf, w: tw, h: web },
          { x: 0, y: d - tf, w: bf, h: tf },
        ]),
        zx: bf * tf * (d - tf) + (tw * web ** 2) / 4,
        zy: (tf * bf ** 2) / 2 + (web * tw ** 2) / 4,
      };
    }
    case "channel":
      if (!d || !bf || !tw || !tf) return null;
      return fromRects([
        { x: 0, y: 0, w: tw, h: d },
        { x: tw, y: 0, w: bf - tw, h: tf },
        { x: tw, y: d - tf, w: bf - tw, h: tf },
      ]);
    case "tee":
      if (!d || !bf || !tw || !tf) return null;
      return fromRects([
        { x: 0, y: 0, w: bf, h: tf },
        { x: (bf - tw) / 2, y: tf, w: tw, h: d - tf },
      ]);
    case "angle":
      if (!t || !leg1 || !leg2) return null;
      return fromRects([
        { x: 0, y: 0, w: t, h: leg1 },
        { x: t, y: leg1 - t, w: leg2 - t, h: t },
      ]);
    case "double-angle": {
      if (!t || !leg1 || !leg2) return null;
      // The gap between the angles is not recorded, so only the x axis is known.
      const { area, ix, sx } = fromRects([
        { x: 0, y: 0, w: 2 * t, h: leg1 },
        { x: 2 * t, y: leg1 - t, w: 2 * (leg2 - t), h: t },
      ]);
      return { area, ix, sx };
    }
    case "hollow": {
      if (!h || !b || !t) return null;
      const enclosed = (h - t) * (b - t);
      return {
        ...fromRects([
          { x: 0, y: 0, w: b, h },
          { x: t, y: t, w: b - 2 * t, h: h - 2 * t, sign: -1 },
        ]),
        j: (2 * t * enclosed ** 2) / (h + b - 2 * t),
      };
    }
    case "chs": {
      const od = cm(s.od);
      if (!od || !t) return null;
      const id = od - 2 * t;
      const i = (Math.PI * (od ** 4 - id ** 4)) / 64;
      const z = i / (od / 2);
      return { area: (Math.PI * (od ** 2 - id ** 2)) / 4, ix: i, iy: i, sx: z, sy: z, j: 2 * i };
    }
    default:
      return null;
  }
}

export function auditSection(section: SteelSection): AuditCheck[] {
  const p: SectionProperties = section.properties;
  const checks: AuditCheck[] = [];
  const add = (
    key: AuditedProperty,
    expected: number | undefined,
    basis: AuditCheck["basis"],
    method: string,
  ) => {
    const stored = p[key];
    if (stored == null || expected == null || !(expected > 0)) return;
    const deviationPct = ((stored - expected) / expected) * 100;
    const tolerancePct = basis === "dimensions" ? geometryTolerance(section.family, key) : RELATION_TOLERANCE_PCT;
    checks.push({
      key, basis, method, stored, expected, deviationPct, tolerancePct,
      ok: Math.abs(deviationPct) <= tolerancePct,
    });
  };

  const computed = propertiesFromDimensions(section);
  if (computed) {
    for (const [key, expected] of Object.entries(computed)) {
      add(key as AuditedProperty, expected, "dimensions", "recalculated from dimensions");
    }
  }

  if (p.area) {
    add("mass", p.area * STEEL_KG_PER_M_PER_CM2, "relation", "A × 7850 kg/m³");
    if (p.ix) add("rx", Math.sqrt(p.ix / p.area), "relation", "√(Iₓ / A)");
    if (p.iy) add("ry", Math.sqrt(p.iy / p.area), "relation", "√(Iᵧ / A)");
  }
  return checks;
}
