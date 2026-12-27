export type SectionDimensions = {
  d?: number;
  bf?: number;
  tw?: number;
  tf?: number;
  clearWeb?: number;
  k?: number;
  h?: number;
  b?: number;
  t?: number;
  leg1?: number;
  leg2?: number;
  od?: number;
  id?: number;
  centroidX?: number;
  centroidY?: number;
  h0?: number;
};

export type SectionProperties = {
  mass?: number;
  area?: number;
  ix?: number;
  iy?: number;
  sx?: number;
  sy?: number;
  rx?: number;
  ry?: number;
  zx?: number;
  zy?: number;
  j?: number;
  cw?: number;
  rts?: number;
  shapeFactorX?: number;
  rz?: number;
  torsionModulus?: number;
  polarRadius?: number;
  flexuralConstant?: number;
  shearCentreX?: number;
  shearCentreY?: number;
};

export type SectionCorrections = {
  note: string;
  was: Partial<Record<keyof SectionDimensions | keyof SectionProperties, number>>;
};

export type SteelSection = {
  id: string;
  database: string;
  region: string;
  regionLabel: string;
  regionShort: string;
  standard: string;
  currentness: "legacy" | "source";
  designation: string;
  variant: number;
  family: string;
  familyLabel: string;
  dimensions: SectionDimensions;
  properties: SectionProperties;
  geometryComplete: boolean;
  /** Set when the build corrected this record. `was` holds the source values. */
  corrections?: SectionCorrections;
  searchText: string;
};

export type CatalogueMeta = {
  name: string;
  version: number;
  count: number;
};

export type CatalogueRegion = {
  database: string;
  key: string;
  label: string;
  short: string;
  standard: string;
  currentness: "legacy" | "source";
  count: number;
};

export type CatalogueFamily = {
  key: string;
  label: string;
  count: number;
};

export type Catalogue = {
  meta: CatalogueMeta;
  regions: CatalogueRegion[];
  families: CatalogueFamily[];
  sections: SteelSection[];
};

export type UnitSystem = "metric" | "imperial";
