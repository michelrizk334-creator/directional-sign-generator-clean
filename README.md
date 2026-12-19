# Kuwait Directional Sign Generator — Code Only Static App

This is a clean Phase 1 web app prototype for a Kuwait Road Code directional sign generator.

It is intentionally built as a static HTML/CSS/JavaScript application to avoid build errors and dependency issues.
There are no media files, no images, no videos, and no TypeScript files.

## What it does

- User enters sign content, not final sign dimensions.
- User enters x height in millimeters.
- Layout dimensions are calculated proportionally from x.
- User selects arrows by code from a code-driven arrow list.
- App generates:
  - calculated width and height
  - 2D sign front preview
  - basic 3D sign board preview with thickness
  - JSON export
  - basic DXF export foundation

## Files

```text
index.html
css/styles.css
js/app.js
js/data/kuwaitArrows.js
js/data/sampleSign.js
js/lib/spacingRules.js
js/lib/textMeasure.js
js/lib/generateSignLayout.js
js/lib/generate3DSign.js
js/lib/exportDXF.js
js/components/renderInputs.js
js/components/renderArrowPreview.js
js/components/renderOutput.js
js/components/renderSign2D.js
js/components/renderSign3D.js
```

## Local use

Open `index.html` in a browser.

For best results with JavaScript modules, run a simple local server from the project folder:

```bash
python -m http.server 3000
```

Then open:

```text
http://localhost:3000
```

## GitHub upload

Upload the contents of this folder directly to the root of your GitHub repository.
The repository root should show:

```text
index.html
css/
js/
README.md
MANIFEST.txt
.gitignore
```

## Vercel deployment

Create a new Vercel project from the GitHub repository.
Use:

```text
Framework Preset: Other
Build Command: leave empty
Output Directory: leave empty or use .
```

This is a static app, so there is no `npm install`, no `npm run build`, and no dependency build step.

## Important Phase 1 limitation

The 2D and 3D previews use the supplied English and Arabic width tables, spacing/border rules and dimensioned arrow geometry. Arrow 502–505 use rotations of 501; 506/507 and 510-L/R are mirrored variants. Arrow 511 retains its fixed millimetre dimensions. The 509 roundabout outline is provisional and 508 uses 4x overall height with the stated bend radii (2.45x straight stem instead of the drawing's 2.5x). Arabic glyph shaping and lettering visuals use browser fonts rather than official vector glyphs; unsupported character widths are estimated with a warning. The current layout remains the existing stacked destination format; not all spacing rules apply to that format. The DXF remains a Phase 1 placeholder, not fabrication-ready geometry.

Data and geometry modules:
- `js/data/englishCharacters.js`, `js/data/arabicCharacters.js`, `js/data/letteringRules.js`, `js/data/arrowDimensions.js`
- `js/lib/arrowGeometry.js`

Numerical regression tests (Node.js 22+):
```sh
node --test tests/layout.test.mjs
```

## Saving and reopening projects

The **Sign project** panel preserves all editable inputs separately from the CAD
layout export.

- **Save Sign** saves a named editable project to this browser's local storage.
  Loading a saved project and saving it again updates the same entry.
- **Save As** creates a separate named copy.
- **Load Sign** restores a selected local project. **New Sign** starts with
  default settings and one empty destination.
- **Download JSON** creates a portable, versioned project file; **Load JSON**
  reopens it, including in a newer website version which supports its format.
  The existing **Export Layout JSON** and **Export DXF** are unchanged and serve
  CAD preparation, not editable project restoration.
- **Export Standalone HTML** packages the selected sign, styles and the current
  editor modules into one editable HTML document. Open the downloaded file
  directly in a modern browser, without a server or internet connection.
  In that offline editor, Save Sign downloads a JSON file and Export Standalone
  HTML creates another self-contained copy. The website's local library is not
  synchronized with standalone files.

Local browser storage is device/browser-specific, not cloud storage; clearing
site data removes it. Keep JSON backups for important designs. Standalone HTML
uses the code version at export time and does not update itself. The existing
Phase 1 geometry and export limitations still apply.

Run all automated tests with `node --test tests/*.test.mjs`.
