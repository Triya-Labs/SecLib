import { auditSection } from "../lib/section-audit";
import { formatNumber, propertyDefinitions } from "../lib/section-utils";
import type { SectionDimensions, SteelSection, UnitSystem } from "../types";

const dimensionLabels: Partial<Record<keyof SectionDimensions, string>> = {
  d: "Depth, d",
  bf: "Flange width, b",
  tw: "Web thickness",
  tf: "Flange thickness",
  h: "Height, h",
  b: "Width, b",
  t: "Thickness, t",
  leg1: "Leg 1",
  leg2: "Leg 2",
  od: "Outside diameter",
};

type Props = { section: SteelSection; unitSystem: UnitSystem };

function Corrections({ section, unitSystem }: Props) {
  if (!section.corrections) return null;
  const metric = unitSystem === "metric";
  const { note, was } = section.corrections;
  const properties = propertyDefinitions.flatMap((item) => {
    const old = was[item.key];
    if (old == null) return [];
    const value = formatNumber(metric ? old : old * item.factor);
    return [`${item.label}: was ${value} ${metric ? item.metric : item.imperial}`];
  });
  const dimensions = Object.entries(dimensionLabels).flatMap(([key, label]) => {
    const old = was[key as keyof SectionDimensions];
    if (old == null) return [];
    return [`${label}: was ${metric ? `${formatNumber(old)} mm` : `${formatNumber(old / 25.4)} in`}`];
  });

  return (
    <details className="property-audit">
      <summary>Corrected from the source catalogue</summary>
      <p>{note}</p>
      <ul>
        {[...dimensions, ...properties].map((line) => <li key={line}>{line}</li>)}
      </ul>
    </details>
  );
}

function Check({ section, unitSystem }: Props) {
  const checks = auditSection(section);
  const fromDimensions = checks.filter((check) => check.basis === "dimensions");
  const failed = checks.filter((check) => !check.ok);

  if (failed.length > 0) {
    return (
      <div className="property-audit flagged">
        <p><strong>Property check: verify before use.</strong> These values do not match this section’s dimensions.</p>
        <ul>
          {failed.map((check) => {
            const definition = propertyDefinitions.find((item) => item.key === check.key)!;
            const metric = unitSystem === "metric";
            const show = (value: number) => formatNumber(metric ? value : value * definition.factor);
            return (
              <li key={`${check.basis}-${check.key}`}>
                {definition.label}: listed {show(check.stored)}, expected about{" "}
                {show(check.expected)} {metric ? definition.metric : definition.imperial}
              </li>
            );
          })}
        </ul>
        <p>Compare with the governing standard. Either the property or a dimension may be wrong.</p>
      </div>
    );
  }

  return (
    <div className="property-audit">
      <p>
        {fromDimensions.length > 0
          ? `Property check: ${fromDimensions.length} values agree with the section dimensions, within modelling tolerance.`
          : "Property check: not available, because this record lacks the dimensions."}
      </p>
    </div>
  );
}

export default function PropertyAudit(props: Props) {
  return (
    <>
      <Check {...props} />
      <Corrections {...props} />
    </>
  );
}
