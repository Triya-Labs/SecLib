"use client";

import type { SteelSection, UnitSystem } from "../types";

type DiagramProps = {
  section: SteelSection;
  unitSystem: UnitSystem;
  compact?: boolean;
};

const MM_TO_IN = 1 / 25.4;

function dim(value: number | undefined, unitSystem: UnitSystem) {
  if (value == null) return "—";
  return unitSystem === "metric"
    ? `${Number(value.toFixed(value >= 100 ? 1 : 2))} mm`
    : `${Number((value * MM_TO_IN).toFixed(3))} in`;
}

function DimensionLine({
  x1,
  y1,
  x2,
  y2,
  label,
  labelX,
  labelY,
  vertical = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  labelX: number;
  labelY: number;
  vertical?: boolean;
}) {
  return (
    <g className="dimension">
      <line x1={x1} y1={y1} x2={x2} y2={y2} markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <text x={labelX} y={labelY} textAnchor="middle" transform={vertical ? `rotate(-90 ${labelX} ${labelY})` : undefined}>
        {label}
      </text>
    </g>
  );
}

export default function SectionDiagram({ section, unitSystem, compact = false }: DiagramProps) {
  const d = section.dimensions;
  const family = section.family;
  const viewBox = compact ? "0 0 360 300" : "0 0 520 420";
  const top = compact ? 55 : 75;
  const bottom = compact ? 245 : 340;
  const left = compact ? 95 : 145;
  const right = compact ? 265 : 375;
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  const width = right - left;
  const height = bottom - top;

  const thickness = Math.max(8, Math.min(24, width * ((d.tf ?? d.t ?? 10) / Math.max(d.bf ?? d.b ?? d.leg2 ?? d.od ?? 100, 1))));
  const web = Math.max(7, Math.min(18, width * ((d.tw ?? d.t ?? 8) / Math.max(d.bf ?? d.b ?? d.leg2 ?? d.od ?? 100, 1))));

  const shape = (() => {
    if (!section.geometryComplete) {
      return (
        <g className="diagram-empty">
          <rect x={left} y={top} width={width} height={height} rx="14" />
          <path d={`M${left + 35} ${cy}h${width - 70}M${cx} ${top + 35}v${height - 70}`} />
          <text x={cx} y={cy + 48} textAnchor="middle">Geometry unavailable</text>
        </g>
      );
    }

    if (family === "ih") {
      return (
        <path
          className="section-shape"
          d={`M${left} ${top}h${width}v${thickness}H${cx + web / 2}v${height - 2 * thickness}H${right}v${thickness}H${left}v-${thickness}h${cx - web / 2 - left}V${top + thickness}H${left}Z`}
        />
      );
    }

    if (family === "channel") {
      return (
        <path
          className="section-shape"
          d={`M${left} ${top}h${width}v${thickness}H${left + web}v${height - 2 * thickness}H${right}v${thickness}H${left}Z`}
        />
      );
    }

    if (family === "tee") {
      return (
        <path
          className="section-shape"
          d={`M${left} ${top}h${width}v${thickness}H${cx + web / 2}v${height - thickness}h-${web}V${top + thickness}H${left}Z`}
        />
      );
    }

    if (family === "angle") {
      return (
        <path
          className="section-shape"
          d={`M${left} ${top}h${web}v${height - web}h${width - web}v${web}H${left}Z`}
        />
      );
    }

    if (family === "double-angle") {
      const gap = Math.max(12, width * 0.08);
      return (
        <g className="section-shape">
          <path d={`M${left} ${top}h${web}v${height - web}h${width / 2 - gap / 2 - web}v${web}H${left}Z`} />
          <path d={`M${right} ${top}h-${web}v${height - web}h-${width / 2 - gap / 2 - web}v${web}h${width / 2 - gap / 2}Z`} />
        </g>
      );
    }

    if (family === "hollow") {
      return (
        <path
          className="section-shape section-shape-evenodd"
          fillRule="evenodd"
          d={`M${left} ${top}h${width}v${height}H${left}Z M${left + thickness} ${top + thickness}v${height - 2 * thickness}h${width - 2 * thickness}V${top + thickness}Z`}
        />
      );
    }

    return (
      <path
        className="section-shape section-shape-evenodd"
        fillRule="evenodd"
        d={`M${cx - width / 2} ${cy}a${width / 2} ${height / 2} 0 1 0 ${width} 0a${width / 2} ${height / 2} 0 1 0 -${width} 0 M${cx - width / 2 + thickness} ${cy}a${width / 2 - thickness} ${height / 2 - thickness} 0 1 0 ${width - 2 * thickness} 0a${width / 2 - thickness} ${height / 2 - thickness} 0 1 0 -${width - 2 * thickness} 0`}
      />
    );
  })();

  const horizontalLabel =
    family === "ih" || family === "channel" || family === "tee"
      ? `b = ${dim(d.bf, unitSystem)}`
      : family === "angle" || family === "double-angle"
        ? `leg 2 = ${dim(d.leg2, unitSystem)}`
        : family === "hollow"
          ? `b = ${dim(d.b, unitSystem)}`
          : `OD = ${dim(d.od, unitSystem)}`;
  const verticalLabel =
    family === "ih" || family === "channel" || family === "tee"
      ? `d = ${dim(d.d, unitSystem)}`
      : family === "angle" || family === "double-angle"
        ? `leg 1 = ${dim(d.leg1, unitSystem)}`
        : family === "hollow"
          ? `h = ${dim(d.h, unitSystem)}`
          : `OD = ${dim(d.od, unitSystem)}`;

  return (
    <svg
      className="section-diagram"
      viewBox={viewBox}
      role="img"
      aria-label={`Dimensioned ${section.familyLabel} diagram for ${section.designation}`}
    >
      <defs>
        <pattern id={`grid-${section.id}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" className="diagram-grid-line" />
        </pattern>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
          <path d="M8 4 0 0v8Z" className="dimension-arrow" />
        </marker>
      </defs>
      <rect width="100%" height="100%" fill={`url(#grid-${section.id})`} />
      <g className="axes">
        <line x1={compact ? 55 : 90} y1={cy} x2={compact ? 305 : 430} y2={cy} />
        <line x1={cx} y1={compact ? 30 : 40} x2={cx} y2={compact ? 270 : 380} />
        <text x={compact ? 309 : 438} y={cy - 7}>x</text>
        <text x={cx + 8} y={compact ? 32 : 42}>y</text>
      </g>
      {shape}
      {section.geometryComplete && (
        <>
          <line className="extension" x1={left} y1={top - 8} x2={left} y2={top - 36} />
          <line className="extension" x1={right} y1={top - 8} x2={right} y2={top - 36} />
          <DimensionLine
            x1={left}
            y1={top - 26}
            x2={right}
            y2={top - 26}
            label={horizontalLabel}
            labelX={cx}
            labelY={top - 38}
          />
          <line className="extension" x1={left - 8} y1={top} x2={left - 42} y2={top} />
          <line className="extension" x1={left - 8} y1={bottom} x2={left - 42} y2={bottom} />
          <DimensionLine
            x1={left - 30}
            y1={top}
            x2={left - 30}
            y2={bottom}
            label={verticalLabel}
            labelX={left - 49}
            labelY={cy}
            vertical
          />
          <g className="thickness-callout">
            <path d={`M${right - 15} ${bottom - thickness / 2}L${right + 45} ${bottom - 46}`} />
            <text x={right + 49} y={bottom - 48}>
              t = {dim(d.tw ?? d.t, unitSystem)}
            </text>
          </g>
        </>
      )}
    </svg>
  );
}

