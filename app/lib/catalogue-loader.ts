import type {
  Catalogue,
  SectionCorrections,
  SectionDimensions,
  SectionProperties,
  SteelSection,
} from "../types";
import {
  CATALOGUE_CIPHER,
  CATALOGUE_FAMILIES,
  CATALOGUE_REGIONS,
  CATALOGUE_SHARDS,
  CATALOGUE_TOTAL,
} from "./catalogue-manifest";

type RegionKey = keyof typeof CATALOGUE_SHARDS;
type PackedSection = [
  id: string,
  database: string,
  designation: string,
  variant: number,
  family: string,
  dimensions: SectionDimensions,
  properties: SectionProperties,
  geometryComplete: boolean,
  corrections?: SectionCorrections,
];

const regionCache = new Map<RegionKey, Promise<SteelSection[]>>();
const familyLabels = new Map<string, string>(
  CATALOGUE_FAMILIES.map((family) => [family.key, family.label]),
);

function unlock(bytes: Uint8Array, salt: number) {
  const unlocked = new Uint8Array(bytes.length);
  for (let index = 0; index < bytes.length; index += 1) {
    unlocked[index] =
      bytes[index] ^
      CATALOGUE_CIPHER[(index + salt) % CATALOGUE_CIPHER.length] ^
      ((index * 31 + salt * 17) & 0xff);
  }
  return unlocked;
}

async function unpack(bytes: Uint8Array, salt: number): Promise<PackedSection[]> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser does not support the offline catalogue format.");
  }

  const unlocked = unlock(bytes, salt);
  const buffer = unlocked.buffer.slice(
    unlocked.byteOffset,
    unlocked.byteOffset + unlocked.byteLength,
  ) as ArrayBuffer;
  const stream = new Blob([buffer])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json();
}

export function loadCatalogueRegion(regionKey: string): Promise<SteelSection[]> {
  if (!(regionKey in CATALOGUE_SHARDS)) {
    return Promise.reject(new Error(`Unknown catalogue region: ${regionKey}`));
  }

  const key = regionKey as RegionKey;
  const cached = regionCache.get(key);
  if (cached) return cached;

  const promise = (async () => {
    const region = CATALOGUE_REGIONS.find((item) => item.key === key);
    const shard = CATALOGUE_SHARDS[key];
    if (!region) throw new Error(`Region metadata is missing: ${key}`);

    const response = await fetch(shard.file);
    if (!response.ok) {
      throw new Error(`Catalogue region could not be opened (${response.status}).`);
    }

    const packed = await unpack(new Uint8Array(await response.arrayBuffer()), shard.salt);
    return packed.map<SteelSection>((row) => ({
      id: row[0],
      database: row[1],
      region: region.key,
      regionLabel: region.label,
      regionShort: region.short,
      standard: region.standard,
      currentness: region.currentness,
      designation: row[2],
      variant: row[3],
      family: row[4],
      familyLabel: familyLabels.get(row[4]) ?? row[4],
      dimensions: row[5],
      properties: row[6],
      geometryComplete: row[7],
      corrections: row[8],
      searchText: `${row[2]} ${row[1]} ${region.label} ${familyLabels.get(row[4]) ?? row[4]}`.toLowerCase(),
    }));
  })();

  regionCache.set(key, promise);
  return promise;
}

export async function loadFullCatalogue() {
  const sections = (
    await Promise.all(
      CATALOGUE_REGIONS.map((region) => loadCatalogueRegion(region.key)),
    )
  ).flat();
  return createCatalogue(sections);
}

export function createCatalogue(sections: SteelSection[]): Catalogue {
  return {
    meta: {
      name: "SecLib catalogue",
      version: 2,
      count: CATALOGUE_TOTAL,
    },
    regions: CATALOGUE_REGIONS.map((region) => ({ ...region })),
    families: CATALOGUE_FAMILIES.map((family) => ({ ...family })),
    sections,
  };
}

export function mergeCatalogueSections(
  catalogue: Catalogue,
  additions: SteelSection[],
): Catalogue {
  const byId = new Map(catalogue.sections.map((section) => [section.id, section]));
  additions.forEach((section) => byId.set(section.id, section));
  return {
    ...catalogue,
    sections: [...byId.values()],
  };
}
