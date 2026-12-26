"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import SectionDiagram from "./components/SectionDiagram";
import CompareWorkspace from "./components/CompareWorkspace";
import EquivalentWorkspace from "./components/EquivalentWorkspace";
import PropertyAudit from "./components/PropertyAudit";
import OetBrandBridge from "./components/OetBrandBridge";
import {
  BookmarkIcon,
  CheckIcon,
  ChevronIcon,
  DownloadIcon,
  MoonIcon,
  PrintIcon,
  ScaleIcon,
  SearchIcon,
  ShieldIcon,
  SunIcon,
  WarningIcon,
} from "./components/Icons";
import type {
  Catalogue,
  UnitSystem,
} from "./types";
import {
  createCatalogue,
  loadCatalogueRegion,
  loadFullCatalogue,
  mergeCatalogueSections,
} from "./lib/catalogue-loader";
import { usePwa } from "./lib/use-pwa";
import {
  downloadText,
  formatNumber,
  getPropertyRows,
  sectionCsv,
} from "./lib/section-utils";

type Theme = "light" | "dark";
type View = "browse" | "compare" | "equivalent";

const familyGlyph: Record<string, string> = {
  ih: "Ⅰ",
  channel: "⊏",
  tee: "T",
  angle: "L",
  "double-angle": "⅃L",
  hollow: "▣",
  chs: "◉",
};

function findInitialSection(catalogue: Catalogue) {
  return (
    catalogue.sections.find(
      (section) => section.database === "INDIAN" && section.designation === "ISMB300",
    ) ??
    catalogue.sections.find(
      (section) => section.database === "INDIAN" && section.family === "ih",
    ) ??
    catalogue.sections[0]
  );
}

export default function Home() {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [loadError, setLoadError] = useState("");
  const [theme, setTheme] = useState<Theme>("light");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");
  const [region, setRegion] = useState("india");
  const [family, setFamily] = useState("ih");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const { offlineReady, updateReady, applyUpdate, canInstall, install } = usePwa();
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<View>("browse");
  const [catalogueBusy, setCatalogueBusy] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setTheme(localStorage.getItem("ssn-theme") === "dark" ? "dark" : "light");
      setUnitSystem(localStorage.getItem("ssn-units") === "imperial" ? "imperial" : "metric");
      try {
        setFavorites(JSON.parse(localStorage.getItem("ssn-favorites") ?? "[]"));
      } catch {
        setFavorites([]);
      }
      try {
        setCompareIds(JSON.parse(localStorage.getItem("ssn-compare") ?? "[]"));
      } catch {
        setCompareIds([]);
      }
      setPreferencesLoaded(true);
    });

    loadCatalogueRegion("india")
      .then((sections) => {
        const data = createCatalogue(sections);
        setCatalogue(data);
        const initial = findInitialSection(data);
        setRegion(initial.region);
        setFamily(initial.family);
        setSelectedId(initial.id);
      })
      .catch((error) => setLoadError(error instanceof Error ? error.message : "Catalogue could not be loaded."));

    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    const clearPrintMode = () => {
      delete document.body.dataset.printMode;
    };
    window.addEventListener("afterprint", clearPrintMode);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("afterprint", clearPrintMode);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (!preferencesLoaded) return;
    localStorage.setItem("ssn-theme", theme);
  }, [preferencesLoaded, theme]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    localStorage.setItem("ssn-units", unitSystem);
  }, [preferencesLoaded, unitSystem]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    localStorage.setItem("ssn-favorites", JSON.stringify(favorites));
  }, [favorites, preferencesLoaded]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    localStorage.setItem("ssn-compare", JSON.stringify(compareIds));
  }, [compareIds, preferencesLoaded]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredSections = useMemo(() => {
    if (!catalogue) return [];
    const normalized = query.trim().toLowerCase();
    return catalogue.sections
      .filter(
        (section) =>
          section.region === region &&
          section.family === family &&
          (!normalized || section.searchText.includes(normalized)),
      )
      .sort((a, b) =>
        a.designation.localeCompare(b.designation, undefined, { numeric: true }),
      );
  }, [catalogue, family, query, region]);

  const selected = useMemo(() => {
    if (!catalogue) return null;
    return (
      filteredSections.find((section) => section.id === selectedId) ??
      filteredSections[0] ??
      catalogue.sections.find((section) => section.id === selectedId) ??
      null
    );
  }, [catalogue, filteredSections, selectedId]);

  const propertyRows = selected ? getPropertyRows(selected, unitSystem) : [];

  async function chooseRegion(nextRegion: string) {
    if (!catalogue || catalogueBusy) return;
    setCatalogueBusy(true);
    try {
      const additions = await loadCatalogueRegion(nextRegion);
      const nextCatalogue = mergeCatalogueSections(catalogue, additions);
      setCatalogue(nextCatalogue);
      setRegion(nextRegion);
      setQuery("");

      const availableFamilies = nextCatalogue.families.filter((candidate) =>
        additions.some((section) => section.family === candidate.key),
      );
      const nextFamily = availableFamilies.some((candidate) => candidate.key === family)
        ? family
        : availableFamilies[0]?.key ?? "ih";
      setFamily(nextFamily);
      const first = additions.find((section) => section.family === nextFamily);
      if (first) setSelectedId(first.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "This region could not be opened.");
    } finally {
      setCatalogueBusy(false);
    }
  }

  async function openWorkspace(nextView: View) {
    if (nextView === "browse" || !catalogue) {
      setView(nextView);
      return;
    }
    if (catalogue.sections.length === catalogue.meta.count) {
      setView(nextView);
      return;
    }

    setCatalogueBusy(true);
    setNotice("Loading the complete offline catalogue…");
    try {
      const complete = await loadFullCatalogue();
      setCatalogue(complete);
      setView(nextView);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The complete catalogue could not be opened.");
    } finally {
      setCatalogueBusy(false);
    }
  }

  function toggleFavorite() {
    if (!selected) return;
    setFavorites((current) =>
      current.includes(selected.id)
        ? current.filter((id) => id !== selected.id)
        : [...current, selected.id],
    );
  }

  function addToCompare() {
    if (!selected) return;
    if (compareIds.includes(selected.id)) {
      setNotice(`${selected.designation} is already in compare.`);
      return;
    }
    if (compareIds.length >= 5) {
      setNotice("Compare is full. Remove a section before adding another.");
      return;
    }
    setCompareIds((current) => [...current, selected.id]);
    setNotice(`${selected.designation} added to compare (${compareIds.length + 1}/5).`);
  }

  function printSelected() {
    if (!selected) return;
    triggerPrint("section");
  }

  function triggerPrint(mode: "section" | "compare" | "equivalent") {
    document.body.dataset.printMode = mode;
    window.setTimeout(() => window.print(), 50);
  }

  function chooseEquivalentSource(id: string) {
    setSelectedId(id);
    const section = catalogue?.sections.find((candidate) => candidate.id === id);
    if (section) {
      setRegion(section.region);
      setFamily(section.family);
      setQuery("");
    }
  }

  function downloadSelectedCsv() {
    if (!selected) return;
    downloadText(
      `${selected.database}-${selected.designation}-properties.csv`,
      sectionCsv(selected, unitSystem),
      "text/csv;charset=utf-8",
    );
  }

  if (loadError) {
    return (
      <main className="app-shell">
        <OetBrandBridge
          toolName="SecLib"
          mode="bar"
          tone="light"
          behavior="static"
        />
        <section className="load-state">
          <WarningIcon />
          <h1>The steel catalogue could not be opened.</h1>
          <p>{loadError}</p>
          <button onClick={() => window.location.reload()}>Try again</button>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <OetBrandBridge
        toolName="SecLib"
        mode="bar"
        tone="light"
        behavior="static"
      />
      <header className="topbar">
        <div className="brand">
          <span className="brand-eyebrow">Open Engineering Tools</span>
          <span className="brand-title">SecLib</span>
        </div>
        <nav className="primary-nav" aria-label="Primary">
          <button
            className={`nav-item ${view === "browse" ? "active" : ""}`}
            aria-current={view === "browse" ? "page" : undefined}
            onClick={() => void openWorkspace("browse")}
          >
            Browse
          </button>
          <button
            className={`nav-item ${view === "compare" ? "active" : ""}`}
            aria-current={view === "compare" ? "page" : undefined}
            onClick={() => void openWorkspace("compare")}
            disabled={catalogueBusy}
          >
            Compare <span className="nav-count">{compareIds.length}</span>
          </button>
          <button
            className={`nav-item ${view === "equivalent" ? "active" : ""}`}
            aria-current={view === "equivalent" ? "page" : undefined}
            onClick={() => void openWorkspace("equivalent")}
            disabled={catalogueBusy}
          >
            Find equivalent
          </button>
        </nav>
        <div className="header-actions">
          <label className="global-search">
            <SearchIcon />
            <input
              ref={searchRef}
              value={query}
              onFocus={() => setView("browse")}
              onChange={(event) => {
                setQuery(event.target.value);
                setView("browse");
              }}
              placeholder="Search current catalogue…"
              aria-label="Search current catalogue"
            />
            <kbd>⌘K</kbd>
          </label>
          <button
            className="icon-button"
            onClick={() => setUnitSystem((current) => (current === "metric" ? "imperial" : "metric"))}
            aria-label={`Switch to ${unitSystem === "metric" ? "imperial" : "metric"} units`}
            title="Switch units"
          >
            <ScaleIcon />
            <span>{unitSystem === "metric" ? "SI" : "US"}</span>
          </button>
          <button
            className="icon-button"
            onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
            aria-label={`Use ${theme === "light" ? "dark" : "light"} theme`}
            title="Toggle theme"
          >
            {theme === "light" ? <SunIcon /> : <MoonIcon />}
          </button>
          {canInstall && (
            <button className="icon-button" onClick={() => void install()} title="Install SecLib on this device">
              <DownloadIcon />
              <span>Install</span>
            </button>
          )}
          <div className={`offline-pill ${offlineReady ? "ready" : ""}`}>
            <span className="status-dot" />
            {offlineReady ? "Offline ready" : catalogueBusy ? "Loading catalogue…" : "Preparing offline…"}
          </div>
        </div>
      </header>

      {view === "browse" && <section className="page-heading">
        <div>
          <p className="section-kicker">Browse catalogue</p>
          <h1>Explore steel sections by region and shape.</h1>
          <p>
            Select a region, shape family, and designation to inspect dimensions
            and engineering properties.
          </p>
        </div>
        <div className="catalogue-stat">
          <strong>{catalogue?.meta.count.toLocaleString() ?? "—"}</strong>
          <span>metric section records</span>
        </div>
      </section>}

      {view === "browse" && (!catalogue || !selected ? (
        <section className="workspace skeleton" aria-label="Loading catalogue">
          <div />
          <div />
        </section>
      ) : (
        <section className="workspace">
          <aside className="catalogue-panel" aria-label="Section catalogue filters">
            <div className="filter-block">
              <div className="filter-label">
                <span>1</span>
                Region or standard
              </div>
              <div className="region-grid">
                {catalogue.regions.map((item) => (
                  <button
                    key={item.database}
                    className={`region-button ${region === item.key ? "selected" : ""}`}
                    onClick={() => void chooseRegion(item.key)}
                    disabled={catalogueBusy}
                    aria-pressed={region === item.key}
                  >
                    <strong>{item.short}</strong>
                    <span>{item.label}</span>
                    <small>{item.count}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-block">
              <div className="filter-label">
                <span>2</span>
                Shape family
              </div>
              <div className="family-grid">
                {catalogue.families.map((item) => {
                  const count = catalogue.sections.filter(
                    (section) => section.region === region && section.family === item.key,
                  ).length;
                  return (
                    <button
                      key={item.key}
                      className={`family-button ${family === item.key ? "selected" : ""}`}
                      onClick={() => {
                        setFamily(item.key);
                        setQuery("");
                        const first = catalogue.sections.find(
                          (section) => section.region === region && section.family === item.key,
                        );
                        if (first) setSelectedId(first.id);
                      }}
                      disabled={count === 0}
                      aria-pressed={family === item.key}
                    >
                      <span className="family-glyph">{familyGlyph[item.key]}</span>
                      <span>{item.label}</span>
                      <small>{count}</small>
                      {family === item.key && <CheckIcon />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-block designation-block">
              <div className="filter-label">
                <span>3</span>
                Designation
              </div>
              <label className="designation-search">
                <SearchIcon />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter designations…"
                  aria-label="Filter designations"
                />
              </label>
              <div className="designation-meta">
                <span>{filteredSections.length} matches</span>
                {query && <button onClick={() => setQuery("")}>Clear</button>}
              </div>
              <div className="designation-list">
                {filteredSections.slice(0, 120).map((section) => (
                  <button
                    key={section.id}
                    className={selectedId === section.id ? "selected" : ""}
                    onClick={() => setSelectedId(section.id)}
                  >
                    <span>
                      <strong>{section.designation}</strong>
                      <small>{section.database}{section.variant > 1 ? ` · variant ${section.variant}` : ""}</small>
                    </span>
                    <ChevronIcon />
                  </button>
                ))}
                {filteredSections.length === 0 && (
                  <div className="empty-list">
                    <SearchIcon />
                    <p>No matching designation in this region and family.</p>
                  </div>
                )}
              </div>
            </div>
          </aside>

          <article className="section-workspace">
            <div className="section-toolbar">
              <div>
                <div className="title-line">
                  <h2>{selected.designation}</h2>
                </div>
                <p>{selected.regionLabel} · {selected.standard} · {selected.familyLabel}</p>
              </div>
              <div className="toolbar-actions">
                <button className="secondary-button square" onClick={toggleFavorite} aria-label="Toggle favorite">
                  <BookmarkIcon filled={favorites.includes(selected.id)} />
                </button>
                <button className="secondary-button" onClick={addToCompare}>
                  <ScaleIcon />
                  {compareIds.includes(selected.id) ? "In compare" : "Add to compare"}
                </button>
                <button className="primary-button" onClick={printSelected}>
                  <PrintIcon />
                  Print A4 PDF
                </button>
              </div>
            </div>

            <div className="section-main-grid">
              <div className="diagram-card">
                <div className="card-heading">
                  <div>
                    <span className="card-kicker">Generated from dimensions</span>
                    <h3>Section geometry</h3>
                  </div>
                  <span className="axis-note">x = major · y = minor</span>
                </div>
                <SectionDiagram section={selected} unitSystem={unitSystem} />
                {!selected.geometryComplete && (
                  <div className="inline-warning">
                    <WarningIcon />
                    This source row does not contain enough dimensions for an accurate figure.
                  </div>
                )}
              </div>

              <div className="properties-card">
                <div className="card-heading">
                  <div>
                    <span className="card-kicker">{unitSystem === "metric" ? "Metric" : "US customary"}</span>
                    <h3>Section properties</h3>
                  </div>
                  <button className="text-action" onClick={downloadSelectedCsv}>
                    <DownloadIcon />
                    CSV
                  </button>
                </div>
                <dl className="property-list">
                  {propertyRows.map((row) => (
                    <div key={row.key}>
                      <dt>{row.label}</dt>
                      <dd>
                        <strong>{formatNumber(row.value)}</strong>
                        <span>{row.unit}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <PropertyAudit section={selected} unitSystem={unitSystem} />
              </div>
            </div>
          </article>
        </section>
      ))}

      {catalogue && view === "compare" && (
        <CompareWorkspace
          catalogue={catalogue}
          compareIds={compareIds}
          setCompareIds={setCompareIds}
          unitSystem={unitSystem}
          onBrowse={() => setView("browse")}
          onPrint={() => triggerPrint("compare")}
        />
      )}

      {catalogue && selected && view === "equivalent" && (
        <EquivalentWorkspace
          catalogue={catalogue}
          sourceId={selected.id}
          onSourceChange={chooseEquivalentSource}
          unitSystem={unitSystem}
          compareIds={compareIds}
          setCompareIds={setCompareIds}
          onPrint={() => triggerPrint("equivalent")}
          onBrowse={() => setView("browse")}
        />
      )}

      <footer className="trust-footer">
        <span><ShieldIcon /> No login · no tracking · no cookies</span>
        <span>All calculations and searches stay in your browser.</span>
      </footer>

      {selected && (
        <section className="print-report" data-report="section" aria-hidden="true">
          <header>
            <div>
              <span>OPEN ENGINEERING TOOLS</span>
              <h1>Steel section property report</h1>
            </div>
            <div className="print-meta">Generated locally when printed</div>
          </header>
          <div className="print-title">
            <div>
              <p>{selected.regionLabel} · {selected.standard}</p>
              <h2>{selected.designation}</h2>
              <span>{selected.familyLabel}</span>
            </div>
          </div>
          <div className="print-grid">
            <SectionDiagram section={selected} unitSystem={unitSystem} compact />
            <table>
              <thead><tr><th>Property</th><th>Value</th></tr></thead>
              <tbody>
                {propertyRows.map((row) => (
                  <tr key={row.key}>
                    <td>{row.label}</td>
                    <td>{formatNumber(row.value)} {row.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {notice && <div className="toast" role="status">{notice}</div>}
      {updateReady && !notice && (
        <div className="toast update-toast" role="status">
          <span>A new version of SecLib is ready.</span>
          <button onClick={applyUpdate}>Update</button>
        </div>
      )}
    </main>
  );
}
