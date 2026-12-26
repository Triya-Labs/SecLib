/**
 * Corrections to errors in the source catalogue, applied when the catalogue is
 * built. The source file itself is never edited.
 *
 * A value is only corrected when the right one is clear: it follows from other
 * values stored for the same section, or from an exact formula. Records whose
 * values disagree without a clear culprit stay as they are, and the property
 * audit keeps flagging them.
 *
 * Units: dimensions in mm, properties in cm, cm², cm³ and cm⁴.
 */

const STEEL_KG_PER_M_PER_CM2 = 0.785;
const PROPERTY_KEYS = ["mass", "area", "ix", "iy", "sx", "sy", "zx", "zy", "rx", "ry", "j", "cw"];
const DIMENSION_KEYS = ["d", "bf", "tw", "tf", "h", "b", "t", "leg1", "leg2", "od"];

const round = (value) => Number(value.toPrecision(6));
const differs = (a, b) => Math.abs(a - b) > 1e-9 * Math.max(Math.abs(a), Math.abs(b));

// Relations between values of one section. Each returns the corrected value.
const sxFromIx = ({ p, d }) => round((2 * p.ix) / ((d.d ?? d.h) / 10));
const syFromIy = ({ p, d }) => round((2 * p.iy) / (d.bf / 10));
const iyFromSy = ({ p, d }) => round((p.sy * ((d.bf ?? d.b) / 10)) / 2);
const areaFromRadius = ({ p }) => round(p.ix / p.sourceRx ** 2);
const tipModulusX = ({ p, d }) => round(p.ix / (((d.d ?? d.leg1) - d.centroidY) / 10));
const inertiaFromTipX = ({ p, d }) => round((p.sx * (d.d - d.centroidY)) / 10);
const zxPlates = ({ d }) =>
  round((d.bf * d.tf * (d.d - d.tf) + (d.tw * (d.d - 2 * d.tf) ** 2) / 4) / 1000);
const zyPlates = ({ d }) =>
  round(((d.tf * d.bf ** 2) / 2 + ((d.d - 2 * d.tf) * d.tw ** 2) / 4) / 1000);
const pipeInertia = {
  ix: ({ p, d }) => round((p.sx * d.od) / 20),
  iy: ({ p, d }) => round((p.sy * d.od) / 20),
};
const times = (key, factor) => ({ p }) => round(p[key] * factor);

const SLIP = "A digit or decimal point was wrong.";
const COPIED = "The value was copied from another column or row.";
const NAME = "The dimension did not match the designation and properties.";
const ZERO = "The source had no value.";

/** Fixes for one section, keyed by "DATABASE designation". */
const single = {
  "AISC89 W12X58": [SLIP, { iy: iyFromSy }],
  "AISC89 MC10X22": [SLIP, { sx: sxFromIx }],
  "AISC89 L1.75X1.75X0.25": [SLIP, { sx: tipModulusX, sy: tipModulusX }],
  "AISC89 WT18X179.5": [SLIP, { area: areaFromRadius }],
  "AUST90 SHS50X50X4": [SLIP, { sy: 9.15 }],
  "AUST90 SHS25X25X2.5": [SLIP, { iy: 1.69 }],
  "AUST90 SHS40X40X2": [NAME, {}, { b: 40 }],
  "CHINA L16X10X16": [SLIP, { area: 39.28 }],
  "CHINA L16X10X14": [SLIP, { area: 34.71 }],
  "CHINA L8X5X7": [SLIP, { iy: 16.96 }],
  "GERM91 1/2IPB900": [SLIP, { sy: syFromIy }],
  // The parent section IPEO600 has the right web thickness.
  "GERM91 1/2IPEO600": [NAME, {}, { tw: 15.0114 }],
  "INDIAN ISA50X30X3": [SLIP, { iy: 1.6 }],
  "KOREAN L45X45X4": [SLIP, { area: 3.492, sx: tipModulusX, sy: tipModulusX }],
  "KOREAN L50X50X5": [SLIP, { area: areaFromRadius }],
  "UK L40X40X3": [SLIP, { sx: tipModulusX, sy: tipModulusX }],
  "MEXICAN IR356X421.90": [SLIP, { sy: syFromIy }],
  "MEXICAN IR356X382.90": [SLIP, { sy: syFromIy }],
  "MEXICAN IR305X226.40": [SLIP, { zx: zxPlates }],
  "MEXICAN IR305X178.80": [SLIP, { sx: sxFromIx }],
  "MEXICAN IR610X113.40": [NAME, {}, { d: 608 }],
  "MEXICAN IE305X74.40": [SLIP, { zx: times("zx", 10) }],
  "MEXICAN IE254X37.80": [SLIP, { zy: times("zy", 0.1) }],
  "MEXICAN IR406X53.70": [COPIED, { zy: zyPlates }],
  "MEXICAN TR419X105.3": [SLIP, { area: areaFromRadius }],
  "MEXICAN TR457X111.9": [SLIP, { ix: inertiaFromTipX }],
  "MEXICAN TR152X64.8": [SLIP, { ix: times("ix", 100) }],
  "MEXICAN OR127X7.9": [SLIP, { ix: times("ix", 10), iy: times("iy", 10) }],
  "MEXICAN ORR203X152X12.7": [SLIP, { iy: iyFromSy }],
  "MEXICAN ORR178X76X9.5": [SLIP, { iy: iyFromSy }],
  "MEXICAN ORR76X51X3.6": [COPIED, { iy: iyFromSy }],
  "MEXICAN ORR76X51X3.2": [COPIED, { iy: iyFromSy }],
  "MEXICAN ORR305X102X7.9": [SLIP, { sx: sxFromIx }],
  "MEXICAN ORR203X76X9.5": [SLIP, { sx: sxFromIx }],
  "MEXICAN ORR102X76X3.2": [SLIP, { sx: sxFromIx }],
  "MEXICAN ORR127X76X9.5": [SLIP, { area: areaFromRadius }],
  "MEXICAN ORR178X127X6.4": [SLIP, { area: areaFromRadius }],
  "MEXICAN OC1219X25.4": [SLIP, pipeInertia],
  "MEXICAN OC1219X22.23": [SLIP, pipeInertia],
  "MEXICAN OC1219X9.53": [SLIP, pipeInertia],
  "MEXICAN OC1067X15.88": [COPIED, pipeInertia],
  // For these pipes 2I/S gives the nominal diameter, unlike the stored one.
  "MEXICAN OC1422X25.4": [NAME, { area: 1114.4 }, { od: 1422 }],
  "MEXICAN OC356X12.7": [NAME, {}, { od: 355.6 }],
};

/** Fixes for a repeated error. The first matching rule applies. */
const groups = [
  {
    match: (s) => s.database === "JIS" && s.family === "angle" && s.properties.sx === 0,
    note: ZERO,
    fix: ({ p, d }) => {
      // Unequal angles also had the two centroid distances the wrong way round.
      if (d.leg1 !== d.leg2) [d.centroidX, d.centroidY] = [d.centroidY, d.centroidX];
      p.sx = tipModulusX({ p, d });
    },
  },
  {
    match: (s) => s.database === "TAIWAN" && s.family === "double-angle" && s.properties.sx === 0,
    note: ZERO,
    fix: ({ p, d }) => { p.sx = tipModulusX({ p, d }); },
  },
  {
    // H700X300X18X24 is left out: its area does not fit its web thickness.
    match: (s) =>
      s.database === "JIS" && s.family === "ih" && s.designation !== "H700X300X18X24",
    note: "The elastic moduli were repeated in the plastic modulus columns. The new values ignore root fillets, so they are slightly low.",
    fix: ({ p, d }) => { p.zx = zxPlates({ d }); p.zy = zyPlates({ d }); },
  },
  {
    match: (s) =>
      s.database === "CHINA" && s.family === "angle" && s.dimensions.leg1 === s.dimensions.leg2,
    note: "The source gave the weakest diagonal axis instead of the y axis.",
    fix: ({ p, d }) => {
      p.iy = p.ix;
      // L6.3X6.3X7 also has a wrong digit in Sx.
      if (d.leg1 === 63 && d.t === 7) p.sx = tipModulusX({ p, d });
      p.sy = p.sx;
    },
  },
  {
    match: (s) => s.database === "CHINA" && s.family === "tee",
    note: "The source had the x and y axes the wrong way round.",
    fix: ({ p, d }) => {
      [p.ix, p.iy, p.sx, p.sy] = [p.iy, p.ix, p.sy, p.sx];
      [p.sourceRx, p.sourceRy] = [p.sourceRy, p.sourceRx];
      // A few inertias also lost a digit; the modulus and radius both show it.
      const fromModulus = inertiaFromTipX({ p, d });
      if (fromModulus / p.ix > 5) p.ix = round(p.ix * 10);
      if (d.d === 319 && d.bf === 202) p.iy = 1660;
    },
  },
  {
    match: (s) => s.database === "SAFRICA" && s.family === "tee",
    note: "The source gave Sₓ at the flange instead of the stem tip, which governs.",
    fix: ({ p, d }) => { p.sx = round(p.ix / (d.d / 10 - p.ix / p.sx)); },
  },
  {
    match: (s) => s.database === "GERM91" && s.designation.startsWith("1/2") && s.properties.sx < 1,
    note: SLIP,
    fix: ({ p, d }) => { p.sx = tipModulusX({ p, d }); },
  },
  {
    match: (s) => s.database === "EUROPE" && s.designation.startsWith("UAP"),
    note: COPIED,
    fix: ({ p }) => { p.area = areaFromRadius({ p }); },
  },
  {
    match: (s) => s.database === "KOREAN" && s.family === "channel",
    note: "The source had the web and flange thickness the wrong way round.",
    fix: ({ d }) => {
      [d.tw, d.tf] = [d.tf, d.tw];
      if (Math.round(d.d) === 120 && Math.round(d.bf) === 65) d.d = 125; // C125X65
    },
  },
  {
    // Area, modulus and radius are right here. Sy x half the flange width gives Iy.
    match: (s) =>
      s.database === "KOREAN" && s.family === "ih" && s.properties.iy > 2 * s.properties.sy * (s.dimensions.bf / 20),
    note: SLIP,
    fix: ({ p, d }) => { p.iy = iyFromSy({ p, d }); },
  },
  {
    match: (s) => s.database === "AISC89" && /^L3X2X/.test(s.designation) && s.dimensions.leg2 > 60,
    note: NAME,
    fix: ({ d }) => { d.leg2 = 50.8; },
  },
  {
    match: (s) => s.designation === "P22_STD",
    note: SLIP,
    fix: ({ p, d }) => { p.sx = p.sy = round((20 * p.ix) / d.od); },
  },
  {
    match: (s) => s.designation === "P10_STD" && s.dimensions.od === 254,
    note: "The nominal size was given instead of the outside diameter.",
    fix: ({ d }) => { d.od = 273.05; },
  },
  {
    // The published J repeats another wall thickness; for a pipe it is exactly 2I.
    match: (s) =>
      s.database === "MEXICAN" && s.family === "chs" && Math.abs(s.properties.j / (2 * s.properties.ix) - 1) > 0.1,
    note: COPIED,
    fix: () => {},
  },
];

/** Updates the values that are calculated from the corrected ones. */
function rederive({ family }, before, p, d) {
  const changed = (...keys) =>
    keys.some((key) => differs(p[key] ?? 0, before.p[key] ?? 0) || differs(d[key] ?? 0, before.d[key] ?? 0));
  const jIsCalculated = before.p.jPublished == null;

  if (changed("area")) p.mass = round(p.area * STEEL_KG_PER_M_PER_CM2);
  if (changed("area", "ix")) p.rx = Math.sqrt(p.ix / p.area);
  if (changed("area", "iy") && p.iy != null) p.ry = Math.sqrt(p.iy / p.area);

  if (d.h0 != null) d.h0 = d.d - d.tf;
  if (family === "ih" && p.cw != null) {
    p.cw = (p.iy * (d.h0 / 10) ** 2) / 4;
    p.rts = Math.sqrt(Math.sqrt(p.iy * p.cw) / p.sx);
    p.shapeFactorX = p.zx / p.sx;
  }
  if (family === "channel" && changed("tw", "tf", "d")) {
    const [b, h, tw, tf, web] = [d.bf, d.h0, d.tw, d.tf, d.d - 2 * d.tf].map((mm) => mm / 10);
    if (jIsCalculated) p.j = round((2 * b * tf ** 3 + web * tw ** 3) / 3);
    p.cw = round(
      ((tf * b ** 3 * h ** 2) / 12) * ((3 * b * tf + 2 * h * tw) / (6 * b * tf + h * tw)),
    );
    d.clearWeb = d.d - 2 * d.tf;
  }
  if (family === "tee" && changed("tw")) {
    const [b, tf, tw, h] = [d.bf, d.tf, d.tw, d.d - d.tf / 2].map((mm) => mm / 10);
    p.cw = round((b ** 3 * tf ** 3) / 144 + (h ** 3 * tw ** 3) / 36);
  }
  if (family === "angle" && changed("leg2")) {
    const [t, l1, l2] = [d.t, d.leg1, d.leg2].map((mm) => mm / 10);
    if (jIsCalculated) p.j = round(((l1 + l2 - t) * t ** 3) / 3);
    p.cw = round((t ** 3 / 36) * ((l1 - t / 2) ** 3 + (l2 - t / 2) ** 3));
  }
  if (family === "angle" && changed("centroidX")) {
    p.shearCentreX = d.centroidX - d.t / 2;
    p.shearCentreY = d.centroidY - d.t / 2;
  }
  if (family === "chs") {
    d.id = d.od - 2 * d.t;
    // For a pipe J is exactly 2I. Keep the published value when it agrees.
    if (Math.abs(p.j / (2 * p.ix) - 1) > 0.03) p.j = round(2 * p.ix);
    p.torsionModulus = p.j / (d.od / 20);
  }
  if (p.polarRadius != null) {
    const radii = p.rx ** 2 + p.ry ** 2;
    const offset = ((p.shearCentreX ?? 0) / 10) ** 2 + ((p.shearCentreY ?? 0) / 10) ** 2;
    p.polarRadius = Math.sqrt(radii + offset);
    p.flexuralConstant = radii / (radii + offset);
  }
}

/** Returns the section, corrected if needed, with `corrections` describing what changed. */
export function correctSection(section) {
  const individual = single[`${section.database} ${section.designation}`];
  const group = groups.find((rule) => rule.match(section));
  if (!individual && !group) return section;

  const before = { p: section.properties, d: section.dimensions };
  const p = { ...section.properties };
  const d = { ...section.dimensions };
  if (individual) {
    const [, properties, dimensions = {}] = individual;
    Object.assign(d, dimensions);
    for (const [key, value] of Object.entries(properties)) {
      p[key] = typeof value === "function" ? value({ p, d }) : value;
    }
  } else {
    group.fix({ p, d });
  }
  rederive(section, before, p, d);

  const was = {};
  for (const key of PROPERTY_KEYS) {
    if (before.p[key] != null && differs(p[key], before.p[key])) was[key] = before.p[key];
  }
  for (const key of DIMENSION_KEYS) {
    if (before.d[key] != null && differs(d[key], before.d[key])) was[key] = before.d[key];
  }
  if (Object.keys(was).length === 0) return section;
  return { ...section, properties: p, dimensions: d, corrections: { note: individual?.[0] ?? group.note, was } };
}

export const individuallyCorrected = Object.keys(single);
