"use client";

import { useMemo, useState } from "react";
import type { Catalogue, SteelSection, UnitSystem } from "../types";
import {
  convertedProperty,
  formatNumber,
  percentageDelta,
  propertyDefinitions,
  type PropertyKey,
} from "../lib/section-utils";
import SectionDiagram from "./SectionDiagram";
import {
  CheckIcon,
  PrintIcon,
  SearchIcon,
  ScaleIcon,
  WarningIcon,
} from "./Icons";

type Props = {
  catalogue: Catalogue;
  sourceId: string;
  onSourceChange: (id: string) => void;
  unitSystem: UnitSystem;
  compareIds: string[];
  setCompareIds: (ids: string[]) => void;
  onPrint: (mode: "equivalent") => void;
  onBrowse: () => void;
};

type Scope = "any" | "same-family" | "different-family" | "cross-standard";

type RankedResult = {
  section: SteelSection;
  score: number;
  averageDifference: number;
  deltas: Array<{ key: PropertyKey; delta: number }>;
};

const criterionKeys: PropertyKey[] = ["ix", "iy", "sx", "sy", "area", "mass", "rx", "ry", "j"];

export default function EquivalentWorkspace({
  catalogue,
  sourceId,
  onSourceChange,
  unitSystem,
  compareIds,
  setCompareIds,
  onPrint,
  onBrowse,
}: Props) {
  const [criteria, setCriteria] = useState<PropertyKey[]>(["ix"]);
  const [scope, setScope] = useState<Scope>("cross-standard");
  const [targetRegion, setTargetRegion] = useState("any");
  const [resultCount, setResultCount] = useState(3);
  const [sourceSearch, setSourceSearch] = useState("");

  const source =
    catalogue.sections.find((section) => section.id === sourceId) ??
    catalogue.sections[0];

  const sourceSuggestions = useMemo(() => {
    const normalized = sourceSearch.trim().toLowerCase();
    if (normalized.length < 2) return [];
    return catalogue.sections
      .filter((section) => section.searchText.includes(normalized))
      .slice(0, 10);
  }, [catalogue.sections, sourceSearch]);

  const results = useMemo<RankedResult[]>(() => {
    if (!source || criteria.length === 0) return [];
    return catalogue.sections
      .filter((candidate) => {
        if (candidate.id === source.id) return false;
        if (targetRegion !== "any" && candidate.region !== targetRegion) return false;
        if (scope === "same-family" && candidate.family !== source.family) return false;
        if (scope === "different-family" && candidate.family === source.family) return false;
        if (scope === "cross-standard" && candidate.region === source.region) return false;
        return criteria.every((key) => {
          const sourceValue = source.properties[key];
          const candidateValue = candidate.properties[key];
          return sourceValue != null && candidateValue != null && sourceValue > 0 && candidateValue > 0;
        });
      })
      .map((candidate) => {
        const deltas = criteria.map((key) => ({
          key,
          delta: percentageDelta(candidate.properties[key], source.properties[key]) ?? 0,
        }));
        const propertyScore =
          criteria.reduce((total, key) => {
            const sourceValue = source.properties[key] as number;
            const candidateValue = candidate.properties[key] as number;
            return total + Math.abs(Math.log(candidateValue / sourceValue));
          }, 0) / criteria.length;
        return {
          section: candidate,
          score: propertyScore,
          averageDifference:
            deltas.reduce((total, item) => total + Math.abs(item.delta), 0) /
            deltas.length,
          deltas,
        };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, resultCount);
  }, [
    catalogue.sections,
    criteria,
    resultCount,
    scope,
    source,
    targetRegion,
  ]);

  function toggleCriterion(key: PropertyKey) {
    if (criteria.includes(key)) {
      if (criteria.length === 1) return;
      setCriteria(criteria.filter((candidate) => candidate !== key));
      return;
    }
    if (criteria.length >= 3) return;
    setCriteria([...criteria, key]);
  }

  function selectSource(id: string) {
    onSourceChange(id);
    setSourceSearch("");
  }

  function addToCompare(section: SteelSection) {
    if (compareIds.includes(section.id) || compareIds.length >= 5) return;
    setCompareIds([...compareIds, section.id]);
  }

  return (
    <>
      <section className="feature-heading">
        <div>
          <p className="section-kicker">Equivalent finder</p>
          <h1>Find the closest practical substitute, not just a similar name.</h1>
          <p>
            Rank alternatives by one to three engineering properties. Search across
            shape families, national catalogues, or a chosen target region.
          </p>
        </div>
        <div className="feature-heading-actions">
          <button className="primary-button" onClick={() => onPrint("equivalent")} disabled={results.length === 0}>
            <PrintIcon /> Print A4 PDF
          </button>
        </div>
      </section>

      <section className="equivalent-layout">
        <aside className="equivalent-controls">
          <div className="control-section">
            <div className="control-number">1</div>
            <div className="control-content">
              <label htmlFor="source-search">Reference section</label>
              <div className="source-section-card">
                <div>
                  <strong>{source.designation}</strong>
                  <small>{source.regionLabel} · {source.familyLabel}</small>
                </div>
                <SectionDiagram section={source} unitSystem={unitSystem} compact />
              </div>
              <div className="designation-search">
                <SearchIcon />
                <input
                  id="source-search"
                  value={sourceSearch}
                  onChange={(event) => setSourceSearch(event.target.value)}
                  placeholder="Change reference section…"
                />
              </div>
              {sourceSuggestions.length > 0 && (
                <div className="suggestion-list compact">
                  {sourceSuggestions.map((section) => (
                    <button key={section.id} onClick={() => selectSource(section.id)}>
                      <span>
                        <strong>{section.designation}</strong>
                        <small>{section.regionLabel} · {section.familyLabel}</small>
                      </span>
                      <span>Select</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="control-section">
            <div className="control-number">2</div>
            <div className="control-content">
              <label>Match criteria <small>choose 1–3</small></label>
              <div className="criteria-grid">
                {criterionKeys.map((key) => {
                  const definition = propertyDefinitions.find((item) => item.key === key)!;
                  const unavailable = source.properties[key] == null;
                  const active = criteria.includes(key);
                  return (
                    <button
                      key={key}
                      className={active ? "selected" : ""}
                      onClick={() => toggleCriterion(key)}
                      disabled={unavailable || (!active && criteria.length >= 3)}
                      aria-pressed={active}
                    >
                      <span>{definition.short}</span>
                      <small>{definition.label.replace(`, ${definition.short}`, "")}</small>
                      {active && <CheckIcon />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="control-section">
            <div className="control-number">3</div>
            <div className="control-content">
              <label htmlFor="search-scope">Search scope</label>
              <select id="search-scope" value={scope} onChange={(event) => setScope(event.target.value as Scope)}>
                <option value="cross-standard">Other regions / standards</option>
                <option value="different-family">Different shape family</option>
                <option value="same-family">Same shape family</option>
                <option value="any">All catalogue sections</option>
              </select>

              <label htmlFor="target-region">Target region</label>
              <select id="target-region" value={targetRegion} onChange={(event) => setTargetRegion(event.target.value)}>
                <option value="any">Any available region</option>
                {catalogue.regions.map((region) => (
                  <option key={region.key} value={region.key}>{region.label} ({region.count})</option>
                ))}
              </select>

              <div className="result-count-control">
                <label htmlFor="result-count">Results</label>
                <div>
                  {[2, 3, 4, 5].map((count) => (
                    <button
                      key={count}
                      id={count === 2 ? "result-count" : undefined}
                      className={resultCount === count ? "selected" : ""}
                      onClick={() => setResultCount(count)}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        <article className="equivalent-results">
          <div className="result-summary">
            <div>
              <span className="card-kicker">Ranked alternatives</span>
              <h2>Closest {results.length} matches</h2>
              <p>
                Based on {criteria.map((key) => propertyDefinitions.find((item) => item.key === key)?.short).join(" + ")}
                {" "}with equal weighting.
              </p>
            </div>
            <div className="source-benchmark">
              <span>Reference</span>
              <strong>{source.designation}</strong>
              <small>{source.regionShort} · {source.familyLabel}</small>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="feature-empty compact-empty">
              <div className="empty-icon"><SearchIcon /></div>
              <h2>No complete matches for this filter.</h2>
              <p>Broaden the scope or choose another matching criterion.</p>
              <button className="secondary-button" onClick={onBrowse}>Inspect source in Browse</button>
            </div>
          ) : (
            <div className="ranked-results">
              {results.map((result, index) => (
                <article key={result.section.id} className="ranked-card">
                  <div className="rank-number">{index + 1}</div>
                  <div className="rank-diagram">
                    <SectionDiagram section={result.section} unitSystem={unitSystem} compact />
                  </div>
                  <div className="rank-main">
                    <div className="rank-title">
                      <div>
                        <h3>{result.section.designation}</h3>
                        <p>{result.section.regionLabel} · {result.section.familyLabel}</p>
                      </div>
                    </div>
                    <div className="match-score">
                      <div>
                        <strong>{result.averageDifference.toFixed(1)}%</strong>
                        <span>average absolute difference</span>
                      </div>
                      <div className="score-bar">
                        <span style={{ width: `${Math.max(5, Math.min(100, 100 - result.averageDifference))}%` }} />
                      </div>
                    </div>
                    <div className="criteria-deltas">
                      {result.deltas.map((item) => {
                        const definition = propertyDefinitions.find((candidate) => candidate.key === item.key)!;
                        const value = convertedProperty(result.section, item.key, unitSystem);
                        return (
                          <div key={item.key}>
                            <span>{definition.short}</span>
                            <strong>{value ? formatNumber(value.value) : "—"} <small>{value?.unit}</small></strong>
                            <em className={item.delta >= 0 ? "positive" : "negative"}>
                              {item.delta > 0 ? "+" : ""}{item.delta.toFixed(1)}%
                            </em>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="rank-actions">
                    <button
                      className="secondary-button"
                      onClick={() => addToCompare(result.section)}
                      disabled={compareIds.includes(result.section.id) || compareIds.length >= 5}
                    >
                      <ScaleIcon />
                      {compareIds.includes(result.section.id) ? "In compare" : "Compare"}
                    </button>
                    <button className="text-action" onClick={() => selectSource(result.section.id)}>
                      Use as reference
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="method-note">
            <WarningIcon />
            <p>
              “Closest” means numerical proximity for the selected gross-section
              properties. It does not check material grade, local buckling, connection
              geometry, availability, cost, or code resistance.
            </p>
          </div>
        </article>
      </section>

      {results.length > 0 && (
        <section className="print-report" data-report="equivalent" aria-hidden="true">
          <header>
            <div>
              <span>OPEN ENGINEERING TOOLS</span>
              <h1>Equivalent steel section search</h1>
            </div>
            <div className="print-meta">Generated locally</div>
          </header>
          <div className="print-source">
            <span>REFERENCE SECTION</span>
            <strong>{source.designation}</strong>
            <small>{source.regionLabel} · {source.familyLabel}</small>
            <p>Criteria: {criteria.map((key) => propertyDefinitions.find((item) => item.key === key)?.label).join(", ")}</p>
          </div>
          <table className="print-equivalent-table">
            <thead>
              <tr>
                <th>Rank</th><th>Section</th><th>Region</th><th>Family</th><th>Average difference</th>
                {criteria.map((key) => <th key={key}>{propertyDefinitions.find((item) => item.key === key)?.short}</th>)}
              </tr>
            </thead>
            <tbody>
              {results.map((result, index) => (
                <tr key={result.section.id}>
                  <td>{index + 1}</td>
                  <td>{result.section.designation}</td>
                  <td>{result.section.regionLabel}</td>
                  <td>{result.section.familyLabel}</td>
                  <td>{result.averageDifference.toFixed(1)}%</td>
                  {result.deltas.map((item) => (
                    <td key={item.key}>{item.delta > 0 ? "+" : ""}{item.delta.toFixed(1)}%</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="print-notes">
            <h3>Method and limitations</h3>
            <p>
              Candidates are ranked using equal-weight logarithmic distance across the
              selected gross-section properties. Results do not constitute a design
              adequacy check.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
