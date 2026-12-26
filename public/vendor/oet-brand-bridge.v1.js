const OET_HOME = "https://openengtools.com";

const escapeHtml = (value = "") => String(value).replace(/[&<>'"]/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "'": "&#39;",
  '"': "&quot;",
}[character]));

const safeUrl = (value, fallback) => {
  try {
    const url = new URL(value || fallback, window.location.href);
    return ["http:", "https:"].includes(url.protocol) ? url.href : fallback;
  } catch {
    return fallback;
  }
};

const logo = `
  <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="10.5"></circle>
    <path d="M16 2v28M2 16h28"></path>
    <circle class="logo-hole" cx="16" cy="16" r="3.2"></circle>
  </svg>`;

const styles = `
  :host {
    --oet-bridge-height: 42px;
    --oet-bridge-surface: #f4f0e6;
    --oet-bridge-text: #111510;
    --oet-bridge-muted: #5e655c;
    --oet-bridge-border: #1454ff;
    --oet-bridge-accent: #1454ff;
    --oet-bridge-highlight: #c8ff2e;
    --oet-bridge-font: Arial, "Helvetica Neue", sans-serif;
    --oet-bridge-mono: Consolas, "SFMono-Regular", monospace;
    --oet-bridge-z: 2147483000;
    --oet-bridge-offset: 16px;
    color-scheme: light;
    display: block;
    position: relative;
    z-index: var(--oet-bridge-z);
    font-family: var(--oet-bridge-font);
    line-height: 1;
    text-rendering: geometricPrecision;
  }

  :host([behavior="sticky"]) { position: sticky; top: 0; }
  :host([data-oet-fullscreen-hidden]) { display: none !important; }
  :host([tone="dark"]) {
    --oet-bridge-surface: #0d1b2a;
    --oet-bridge-text: #f7fafc;
    --oet-bridge-muted: #aab7c7;
    --oet-bridge-border: #668dff;
    color-scheme: dark;
  }

  *, *::before, *::after { box-sizing: border-box; }
  a, button { font: inherit; -webkit-tap-highlight-color: transparent; }
  a:focus-visible, button:focus-visible { outline: 3px solid var(--oet-bridge-highlight); outline-offset: 2px; }

  .bar {
    min-height: var(--oet-bridge-height);
    display: grid;
    grid-template-columns: minmax(184px, auto) minmax(0, 1fr) auto;
    align-items: center;
    background: var(--oet-bridge-surface);
    color: var(--oet-bridge-text);
    border-bottom: 1px solid var(--oet-bridge-border);
    box-shadow: 0 1px 0 color-mix(in srgb, var(--oet-bridge-border) 18%, transparent);
  }

  .brand, .explore {
    min-height: var(--oet-bridge-height);
    display: inline-flex;
    align-items: center;
    color: inherit;
    text-decoration: none;
  }

  .brand { gap: 9px; padding: 0 13px; border-right: 1px solid color-mix(in srgb, var(--oet-bridge-border) 42%, transparent); }
  .logo { width: 24px; height: 24px; flex: 0 0 auto; fill: none; stroke: var(--oet-bridge-accent); stroke-width: 1.8; }
  .logo-hole { fill: var(--oet-bridge-highlight); stroke: var(--oet-bridge-text); stroke-width: 1.2; }
  .origin { display: grid; gap: 2px; }
  .origin small { color: var(--oet-bridge-muted); font: 700 8px/1 var(--oet-bridge-mono); letter-spacing: .09em; text-transform: uppercase; }
  .origin strong { font-size: 12px; line-height: 1; letter-spacing: .01em; white-space: nowrap; }
  .tool-name { min-width: 0; padding: 0 13px; overflow: hidden; color: var(--oet-bridge-muted); font: 700 10px/1 var(--oet-bridge-mono); text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
  .tool-name b { color: var(--oet-bridge-accent); margin-right: 7px; }
  .explore { gap: 11px; padding: 0 14px; border-left: 1px solid color-mix(in srgb, var(--oet-bridge-border) 42%, transparent); color: var(--oet-bridge-accent); font: 800 10px/1 var(--oet-bridge-mono); letter-spacing: .03em; text-transform: uppercase; white-space: nowrap; }
  .explore:hover { background: var(--oet-bridge-accent); color: #fff; }
  .explore span { font-size: 16px; }

  :host([mode="badge"]) {
    position: fixed;
    right: auto;
    bottom: var(--oet-bridge-offset);
    left: var(--oet-bridge-offset);
    width: max-content;
    height: max-content;
    pointer-events: none;
  }
  :host([mode="badge"][position="bottom-right"]) { right: var(--oet-bridge-offset); left: auto; }
  :host([mode="badge"][position="top-left"]) { top: var(--oet-bridge-offset); bottom: auto; }
  :host([mode="badge"][position="top-right"]) { top: var(--oet-bridge-offset); right: var(--oet-bridge-offset); bottom: auto; left: auto; }
  .badge-wrap { position: relative; pointer-events: auto; }
  .badge-button {
    min-width: 46px;
    height: 46px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 0 11px;
    border: 1px solid var(--oet-bridge-border);
    border-radius: 8px;
    background: var(--oet-bridge-surface);
    color: var(--oet-bridge-text);
    box-shadow: 0 5px 18px rgba(8, 17, 28, .18);
    cursor: pointer;
  }
  .badge-button:hover { transform: translateY(-1px); }
  .badge-button .logo { width: 25px; height: 25px; }
  .badge-button strong { font: 900 11px/1 var(--oet-bridge-mono); letter-spacing: .06em; }
  .panel {
    position: absolute;
    bottom: 55px;
    left: 0;
    width: min(310px, calc(100vw - 32px));
    padding: 16px;
    border: 1px solid var(--oet-bridge-border);
    border-radius: 9px;
    background: var(--oet-bridge-surface);
    color: var(--oet-bridge-text);
    box-shadow: 0 14px 38px rgba(8, 17, 28, .22);
  }
  :host([position="bottom-right"]) .panel, :host([position="top-right"]) .panel { right: 0; left: auto; }
  :host([position="top-left"]) .panel, :host([position="top-right"]) .panel { top: 55px; bottom: auto; }
  .panel[hidden] { display: none; }
  .panel-head { display: flex; align-items: center; gap: 10px; padding-bottom: 13px; border-bottom: 1px solid color-mix(in srgb, var(--oet-bridge-border) 35%, transparent); }
  .panel-head .logo { width: 30px; height: 30px; }
  .panel-head div { display: grid; gap: 3px; }
  .panel-head strong { font-size: 13px; }
  .panel-head span { color: var(--oet-bridge-muted); font: 700 9px/1.2 var(--oet-bridge-mono); text-transform: uppercase; }
  .panel-copy { margin: 13px 0; color: var(--oet-bridge-muted); font-size: 12px; line-height: 1.45; }
  .panel-links { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .panel-links a { min-height: 38px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--oet-bridge-border); border-radius: 5px; color: var(--oet-bridge-accent); text-decoration: none; font: 800 9px/1 var(--oet-bridge-mono); text-transform: uppercase; }
  .panel-links a:last-child { background: var(--oet-bridge-accent); color: #fff; }
  .privacy { margin: 12px 0 0; color: var(--oet-bridge-muted); font: 700 8px/1.3 var(--oet-bridge-mono); letter-spacing: .03em; text-transform: uppercase; }
  .privacy i { display: inline-block; width: 6px; height: 6px; margin-right: 5px; border-radius: 50%; background: var(--oet-bridge-highlight); border: 1px solid var(--oet-bridge-text); }

  @media (max-width: 560px) {
    .bar { grid-template-columns: minmax(154px, auto) minmax(0, 1fr) auto; }
    .origin small { display: none; }
    .origin strong { font-size: 11px; }
    .tool-name { font-size: 9px; }
    .explore { padding: 0 11px; }
    .explore em { display: none; }
  }

  @media print {
    :host([mode="badge"]) { display: none !important; }
    :host([mode="bar"]) { position: static !important; }
    .bar { box-shadow: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; }
  }
`;

class OetBrandBridge extends HTMLElement {
  static get observedAttributes() {
    return ["tool-name", "mode", "tone", "home-url", "explore-url", "position", "open-links", "behavior", "hide-in-fullscreen"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._handleFullscreen = () => this.updateFullscreenVisibility();
    this._handleShadowKeydown = (event) => {
      if (event.key === "Escape") {
        this.closePanel();
        this.shadowRoot?.querySelector(".badge-button")?.focus();
      }
    };
    this._handleDocumentPointer = (event) => {
      if (!event.composedPath().includes(this)) this.closePanel();
    };
  }

  connectedCallback() {
    if (!this.hasAttribute("mode")) this.setAttribute("mode", "bar");
    if (!this.hasAttribute("tone")) this.setAttribute("tone", "light");
    if (!this.hasAttribute("position")) this.setAttribute("position", "bottom-left");
    this.render();
    document.addEventListener("fullscreenchange", this._handleFullscreen);
    document.addEventListener("pointerdown", this._handleDocumentPointer);
    this.shadowRoot.addEventListener("keydown", this._handleShadowKeydown);
    this.updateFullscreenVisibility();
  }

  disconnectedCallback() {
    document.removeEventListener("fullscreenchange", this._handleFullscreen);
    document.removeEventListener("pointerdown", this._handleDocumentPointer);
    this.shadowRoot.removeEventListener("keydown", this._handleShadowKeydown);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue && this.isConnected && name !== "hide-in-fullscreen") {
      this.render();
    }
    if (name === "hide-in-fullscreen" && this.isConnected) this.updateFullscreenVisibility();
  }

  get linkTarget() {
    return this.getAttribute("open-links") === "same" ? "_self" : "_blank";
  }

  closePanel() {
    const panel = this.shadowRoot?.querySelector(".panel");
    const button = this.shadowRoot?.querySelector(".badge-button");
    if (panel && !panel.hidden) {
      panel.hidden = true;
      button?.setAttribute("aria-expanded", "false");
    }
  }

  updateFullscreenVisibility() {
    const shouldHide = this.hasAttribute("hide-in-fullscreen") && Boolean(document.fullscreenElement);
    this.toggleAttribute("data-oet-fullscreen-hidden", shouldHide);
  }

  render() {
    const mode = this.getAttribute("mode") === "badge" ? "badge" : "bar";
    const toolName = escapeHtml(this.getAttribute("tool-name") || "Engineering Tool");
    const homeUrl = safeUrl(this.getAttribute("home-url"), OET_HOME);
    const exploreUrl = safeUrl(this.getAttribute("explore-url"), `${OET_HOME}/#tools`);
    const target = this.linkTarget;
    const rel = target === "_blank" ? "noopener noreferrer" : "";

    const bar = `
      <div class="bar" part="surface">
        <a class="brand" part="brand-link" href="${escapeHtml(homeUrl)}" target="${target}" rel="${rel}" aria-label="Open the Open Engineering Tools homepage">
          ${logo}
          <span class="origin"><small>Part of</small><strong>Open Engineering Tools</strong></span>
        </a>
        <div class="tool-name"><b>OET /</b>${toolName}</div>
        <a class="explore" part="explore-link" href="${escapeHtml(exploreUrl)}" target="${target}" rel="${rel}"><em>Explore tools</em><span aria-hidden="true">↗</span></a>
      </div>`;

    const badge = `
      <div class="badge-wrap">
        <button class="badge-button" part="badge-button" type="button" aria-expanded="false" aria-controls="oet-brand-panel" aria-label="Open Open Engineering Tools links">
          ${logo}<strong>OET</strong>
        </button>
        <section class="panel" part="panel" id="oet-brand-panel" aria-label="Open Engineering Tools" hidden>
          <div class="panel-head">${logo}<div><strong>Open Engineering Tools</strong><span>${toolName}</span></div></div>
          <p class="panel-copy">This free, privacy-first application is part of the Open Engineering Tools workbench.</p>
          <div class="panel-links">
            <a href="${escapeHtml(homeUrl)}" target="${target}" rel="${rel}">OET home</a>
            <a href="${escapeHtml(exploreUrl)}" target="${target}" rel="${rel}">Explore tools ↗</a>
          </div>
          <p class="privacy"><i></i>No login · No tracking · Local processing</p>
        </section>
      </div>`;

    this.shadowRoot.innerHTML = `<style>${styles}</style>${mode === "badge" ? badge : bar}`;

    if (mode === "badge") {
      const button = this.shadowRoot.querySelector(".badge-button");
      const panel = this.shadowRoot.querySelector(".panel");
      button?.addEventListener("click", () => {
        panel.hidden = !panel.hidden;
        button.setAttribute("aria-expanded", String(!panel.hidden));
      });
    }

    this.dispatchEvent(new CustomEvent("oet-brand-ready", { bubbles: true, composed: true, detail: { mode, toolName: this.getAttribute("tool-name") || "Engineering Tool" } }));
  }
}

if (!customElements.get("oet-brand-bridge")) {
  customElements.define("oet-brand-bridge", OetBrandBridge);
}

export { OetBrandBridge };
