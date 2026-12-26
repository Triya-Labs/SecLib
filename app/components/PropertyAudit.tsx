import { auditSection } from "../lib/section-audit";
import { formatNumber, propertyDefinitions } from "../lib/section-utils";
import type { SteelSection, UnitSystem } from "../types";

type Props = { section: SteelSection; unitSystem: UnitSystem };

export default function PropertyAudit({ section, unitSystem }: Props) {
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
