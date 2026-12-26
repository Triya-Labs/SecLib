# SecLib

A steel section library that installs as an app and works offline. It holds 4,923 sections in 12 regional catalogues, with section diagrams, comparisons, equivalent-section ranking, SI/US units, favorites, CSV export and A4 print reports.

React, TypeScript and Vite. It is a static site: no server, database, login or API keys.

## Deploy to Cloudflare Pages

In the Cloudflare dashboard, create a **Pages** project (not a Worker), connect it to this GitHub repository, and use these settings:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | React (Vite), or None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank |
| Environment variables | None |

The Node version comes from `.node-version`. Cloudflare rebuilds the site on every push. Add your own domain on the project's **Custom domains** screen. The app must be served from the root of a domain or subdomain.

To deploy from a terminal instead:

```sh
npm ci
npx wrangler login
npx wrangler pages project create seclib --production-branch main   # once
npm run deploy
```

If you name the Pages project something other than `seclib`, change `name` in `wrangler.toml` to match.

## Run locally

Needs Node 22.13 or later.

```sh
npm ci
npm run dev       # development server, without offline support
npm run build     # production build in dist/
npm test          # checks dist/, so build first
npm run preview   # serves dist/, with offline support
```

## Install and offline use

- **Chrome and Edge:** use the Install button in the header, or the one in the address bar.
- **iPhone and iPad:** in Safari, choose Share, then Add to Home Screen.

The first online visit stores the app and all 12 catalogues, after which everything works offline. When a new version is deployed, the app downloads it in the background and offers an Update button. Favorites and comparisons are kept in the browser's local storage, so clearing site data removes them.

## Audit the section properties

```sh
npm run audit
```

This recalculates each section's area, inertia, elastic and plastic modulus (and torsion constant for closed shapes) from its dimensions, and compares them with the catalogue values. It also checks mass and radius of gyration against area and inertia. It prints a summary and writes every mismatch to `property-audit.csv`. It never changes the catalogue. The app shows the same check under each section's properties.

The calculation ignores fillets, rounded corners and flange taper, so each shape has a tolerance (see `app/lib/section-audit.ts`). Passing means the value is plausible, not certified. Torsion constant and warping constant of open shapes are not checked, and neither are sections that lack dimensions.

## Update the catalogue

The app reads the generated files in `public/catalogue/` and `app/lib/catalogue-manifest.ts`. The raw data they come from is not in this repository, because the repository is public. The generated files are obfuscated, which deters casual copying but does not prevent extraction.

The build applies the corrections in `scripts/catalogue-corrections.mjs`, which fixes errors in the raw data where the right value is clear. The raw file is never edited. Each corrected section keeps its source values, and the app shows them.

To change the data, put the raw file at `catalogue-source/sections.private.json` (ignored by git), then:

```sh
npm run catalogue:build
npm run build && npm test
```

Commit the regenerated files.

SecLib is a design aid. Check values against the governing national standard before using them in a design.
