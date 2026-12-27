"use client";

import { useMemo, useState } from "react";
import type { Catalogue, SteelSection, UnitSystem } from "../types";
import {
  downloadText,
  formatNumber,
  propertyDefinitions,
  convertedProperty,
  percentageDelta,
} from "../lib/section-utils";
import SectionDiagram from "./SectionDiagram";
import {
  DownloadIcon,
  PrintIcon,
  SearchIcon,
  ScaleIcon,
} from "./Icons";

type Props = {
  catalogue: Catalogue;
  compareIds: string[];
  setCompareIds: (ids: string[]) => void;
  unitSystem: UnitSystem;
  onBrowse: () => void;
  onPrint: (mode: "compare") => void;
};

function sectionLabel(section: SteelSection) {
  return `${section.designation} · ${section.regionShort} · ${section.familyLabel}`;
}

export default function CompareWorkspace({
  catalogue,
  compareIds,
  setCompareIds,
  unitSystem,
  onBrowse,
  onPrint,
}: Props) {
  const [search, setSearch] = useState("");
  const [showDeltas, setShowDeltas] = useState(true);

  const sections = compareIds
    .map((id) => catalogue.sections.find((section) => section.id === id))
    .filter((section): section is SteelSection => Boolean(section));

  const suggestions = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (normalized.length < 2) return [];
    return catalogue.sections
      .filter(
        (section) =>
          !compareIds.includes(section.id) &&
          section.searchText.includes(normalized),
      )
      .slice(0, 10);
  }, [catalogue.sections, compareIds, search]);

  function add(id: string) {
    if (compareIds.length >= 5 || compareIds.includes(id)) return;
    setCompareIds([...compareIds, id]);
    setSearch("");
  }

  function remove(id: string) {
    setCompareIds(compareIds.filter((candidate) => candidate !== id));
  }

  function makeBaseline(id: string) {
    setCompareIds([id, ...compareIds.filter((candidate) => candidate !== id)]);
  }

  function exportCsv() {
    if (sections.length < 2) return;
    const rows = [
      ["Property", ...sections.map(sectionLabel)],
      ...propertyDefinitions.map((definition) => [
        `${definition.label} (${unitSystem === "metric" ? definition.metric : definition.imperial})`,
        ...sections.map((section) => {
          const value = convertedProperty(section, definition.key, unitSystem);
          return value ? String(value.value) : "";
        }),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    downloadText("steel-section-comparison.csv", csv, "text/csv;charset=utf-8");
  }

  return (
    <>
      <section className="feature-heading">
        <div>
          <p className="section-kicker">Compare workspace</p>
          <h1>Put competing sections on one engineering baseline.</h1>
          <p>
            Compare two to five sections across standards and families. The first
            section is the baseline for percentage differences.
          </p>
        </div>
        <div className="feature-heading-actions">
          <label className="delta-toggle">
            <input
              type="checkbox"
              checked={showDeltas}
              onChange={(event) => setShowDeltas(event.target.checked)}
            />
            Show Δ from baseline
          </label>
          <button className="secondary-button" onClick={exportCsv} disabled={sections.length < 2}>
            <DownloadIcon /> Export CSV
          </button>
          <button className="primary-button" onClick={() => onPrint("compare")} disabled={sections.length < 2}>
            <PrintIcon /> Print A4 PDF
          </button>
        </div>
      </section>

      <section className="feature-layout">
        <aside className="builder-panel">
          <div className="builder-title">
            <div>
              <span className="card-kicker">Selection tray</span>
              <h2>{sections.length}/5 sections</h2>
            </div>
            {sections.length > 0 && (
              <button className="text-action" onClick={() => setCompareIds([])}>Clear all</button>
            )}
          </div>

          <div className="compare-slots">
            {[0, 1, 2, 3, 4].map((slot) => {
              const section = sections[slot];
              return (
                <div key={slot} className={`compare-slot ${section ? "filled" : ""}`}>
                  <span className="slot-number">{slot + 1}</span>
                  {section ? (
                    <>
                      <div>
                        <strong>{section.designation}</strong>
                        <span>{section.regionShort} · {section.familyLabel}</span>
                      </div>
                      {slot === 0 ? (
                        <span className="baseline-chip">Baseline</span>
                      ) : (
                        <button className="slot-action" onClick={() => makeBaseline(section.id)}>
                          Make baseline
                        </button>
                      )}
                      <button className="remove-button" onClick={() => remove(section.id)} aria-label={`Remove ${section.designation}`}>
                        ×
                      </button>
                    </>
                  ) : (
                    <span className="empty-slot-copy">
                      {slot < 2 ? "Required section" : "Optional section"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="add-section-box">
            <label htmlFor="compare-search">Add a section</label>
            <div className="designation-search">
              <SearchIcon />
              <input
                id="compare-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Designation, region, family…"
                disabled={sections.length >= 5}
              />
            </div>
            {search.length > 0 && search.length < 2 && (
              <small>Type at least two characters.</small>
            )}
            {suggestions.length > 0 && (
              <div className="suggestion-list">
                {suggestions.map((section) => (
                  <button key={section.id} onClick={() => add(section.id)}>
                    <span>
                      <strong>{section.designation}</strong>
                      <small>{section.regionLabel} · {section.familyLabel}</small>
                    </span>
                    <span>Add</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="builder-tip">
            <ScaleIcon />
            <p>
              Tip: mix countries and shape families. The table aligns equivalent
              property units automatically.
            </p>
          </div>
        </aside>

        <article className="comparison-surface">
          {sections.length < 2 ? (
            <div className="feature-empty">
              <div className="empty-icon"><ScaleIcon /></div>
              <span className="section-kicker">Two sections required</span>
              <h2>Build a comparison set.</h2>
              <p>
                Add at least two sections from the search panel, or return to Browse
                and use “Add to compare” on a section.
              </p>
              <button className="primary-button" onClick={onBrowse}>Browse catalogue</button>
            </div>
          ) : (
            <>
              <div className="comparison-summary-grid">
                {sections.map((section, index) => (
                  <article key={section.id} className={index === 0 ? "baseline" : ""}>
                    <div className="summary-card-head">
                      <span>{index === 0 ? "Baseline" : `Option ${index + 1}`}</span>
                    </div>
                    <SectionDiagram section={section} unitSystem={unitSystem} compact />
                    <strong>{section.designation}</strong>
                    <small>{section.regionLabel} · {section.familyLabel}</small>
                  </article>
                ))}
              </div>

              <div className="comparison-table-wrap">
                <table className="comparison-table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      {sections.map((section, index) => (
                        <th key={section.id}>
                          <span>{section.designation}</span>
                          <small>{index === 0 ? "Baseline" : section.regionShort}</small>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {propertyDefinitions.map((definition) => {
                      const rawValues = sections
                        .map((section) => section.properties[definition.key])
                        .filter((value): value is number => value != null);
                      const preferred = definition.preference === "low"
                        ? Math.min(...rawValues)
                        : definition.preference === "high"
                          ? Math.max(...rawValues)
                          : null;
                      const baselineRaw = sections[0].properties[definition.key];
                      return (
                        <tr key={definition.key}>
                          <th>
                            <span>{definition.label}</span>
                            <small>{unitSystem === "metric" ? definition.metric : definition.imperial}</small>
                          </th>
                          {sections.map((section) => {
                            const converted = convertedProperty(section, definition.key, unitSystem);
                            const raw = section.properties[definition.key];
                            const delta = percentageDelta(raw, baselineRaw);
                            return (
                              <td
                                key={section.id}
                                className={preferred != null && raw === preferred ? "best-value" : ""}
                              >
                                {converted ? (
                                  <>
                                    <strong>{formatNumber(converted.value)}</strong>
                                    {showDeltas && delta != null && (
                                      <small className={Math.abs(delta) < 0.05 ? "neutral" : delta > 0 ? "positive" : "negative"}>
                                        {delta > 0 ? "+" : ""}{delta.toFixed(1)}%
                                      </small>
                                    )}
                                  </>
                                ) : (
                                  <span className="not-available">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </>
          )}
        </article>
      </section>

      {sections.length >= 2 && (
        <section className="print-report" data-report="compare" aria-hidden="true">
          <header>
            <div>
              <span>OPEN ENGINEERING TOOLS</span>
              <h1>Steel section comparison</h1>
            </div>
            <div className="print-meta">{sections.length} sections · Generated locally</div>
          </header>
          <div className="print-compare-cards">
            {sections.map((section, index) => (
              <article key={section.id}>
                <span>{index === 0 ? "BASELINE" : `OPTION ${index + 1}`}</span>
                <strong>{section.designation}</strong>
                <small>{section.regionLabel} · {section.familyLabel}</small>
              </article>
            ))}
          </div>
          <table className="print-comparison-table">
            <thead>
              <tr><th>Property</th>{sections.map((section) => <th key={section.id}>{section.designation}</th>)}</tr>
            </thead>
            <tbody>
              {propertyDefinitions.map((definition) => (
                <tr key={definition.key}>
                  <td>{definition.label}<small>{unitSystem === "metric" ? definition.metric : definition.imperial}</small></td>
                  {sections.map((section) => {
                    const converted = convertedProperty(section, definition.key, unitSystem);
                    return <td key={section.id}>{converted ? formatNumber(converted.value) : "—"}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="print-notes">
            <h3>Interpretation notes</h3>
            <p>The first section is the baseline. Highlighting in the interactive app is a convenience, not a design recommendation.</p>
          </div>
        </section>
      )}
    </>
  );
}
