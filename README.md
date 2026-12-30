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
  - 2D CAD DXF export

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

The 2D and 3D previews use the supplied English and Arabic width tables, spacing/border rules and dimensioned arrow geometry. Arrow 502–505 use rotations of 501; 506/507 and 510-L/R are mirrored variants. Arrow 511 retains its fixed millimetre dimensions. The 509 roundabout outline is provisional and 508 uses 4x overall height with the stated bend radii (2.45x straight stem instead of the drawing's 2.5x). The website supports locally selected SARB and SansSerif Bold CAD fonts; until they are loaded, browser fonts provide a clearly marked preview fallback. Unsupported character widths are estimated with a warning. The current layout remains the existing stacked destination format; not all spacing rules apply to that format. The 2D DXF is a dimensioned CAD drawing of this same prototype layout; it is not a certified fabrication specification.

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
  **Export Layout JSON** and **Export 2D DXF** serve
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


## Civil 3D / AutoCAD 2D export

**Export 2D DXF** downloads an AutoCAD 2007-format (AC1021) drawing. Open the
DXF in Civil 3D, use Zoom Extents if needed, and save as DWG. The drawing uses
millimeters (INSUNITS = 4), with the sign's bottom-left corner at (0,0,0).
Coordinates use the unrounded x-based dimensions; the website displays
dimensions rounded to whole millimeters.

Layers:
- SIGN_PANEL — selected green or blue face, exact rounded outline and solid hatch.
- SIGN_BORDER — white 0.25x annular border at the nominal panel perimeter.
- SIGN_RIM — optional visible 0.05x colored external contour; the CAD panel and calculated dimensions exclude it. With this layer visible, overall drawing extents are 0.1x larger in each dimension.
- SIGN_ARROW — closed arrow contours and solid hatches; circular arcs are DXF
  polyline bulges. The provisional 509 Bézier trace is flattened adaptively
  (0.05 mm chord tolerance).
- SIGN_TEXT_EN — editable native TEXT using the supplied reference drawing's
  SansSerif Bold font (`sanssb__.ttf`). English words use FIT justification.
- SIGN_TEXT_AR — editable TEXT using `sarb.shx`, with contextual glyph codes
  and placement based on the font's negative (right-to-left) advances.
  Normal Arabic is retained in the project and JSON; the DXF contains legacy
  SARB-encoded text. The font has distinct dotless connected-final and
  isolated Yeh shapes; the editor selects the correct joining form and
  supplements it with two filled dots in both preview and DXF. The base CAD
  word is editable TEXT, but the supplemental dots are separate filled
  geometry on the same layer; regenerate the sign when changing these words.
  Alef Maqsura remains dotless. Two supplied reference words match the original DXF
  byte-for-byte in their ASCII codes. Words unsupported by the SARB mapping
  use the marked SIGN_ARABIC_UNICODE fallback (Tahoma Bold); verify these
  manually. Fonts must be installed or available on the Civil 3D computer.
  Verify the legacy extended-character mappings and word shapes in Civil 3D
  before design use.
- SIGN_ROUTE — route text and rounded outline.

The export is 2D, not a Civil 3D custom object or a 3D solid. Fills are separate,
non-associative HATCH entities, with closed polyline boundaries suitable for
later CAD operations. The original JSON project remains the source for editing
and regenerating the design.

The empty R2007 document structure in `js/data/dxfTemplate.js` includes
standard DXF tables, layouts and dictionaries. It was generated with ezdxf
1.4.5; the browser exporter requires no Python or external CAD libraries.

### Local font preview

Select **Load local CAD fonts** and choose your own `SANSSB__.TTF` and
`sarb.shx` files. They are parsed only in the browser, and remembered in
that device's browser storage where available. **Clear local fonts** removes
them. No font binaries or glyph outlines are included in GitHub, projects,
JSON or standalone HTML downloads. On another device, load the fonts again.
The app preserves the original x-based width and spacing calculations;
actual font glyphs are fitted to those existing allocated dimensions.
English legends preserve typed capitalization (A–Z and a–z) and use their
respective widths from the supplied Excel table. Both cases use a 2.0x tile
with a baseline 0.5x above the bottom and a nominal 1.4x cap/ascender
height. Lowercase body heights and descenders retain the original font
proportions; the 0.5x border-to-tile clearance and other spacing rules are unchanged.
The SARB preview uses its stroke geometry; visible stroke thickness may
vary slightly from CAD lineweight.

### Per-arrow increase factor

Each visible arrow has an **Increase factor** directly below its Arrow code.
A value of 1 preserves the original dimensions; larger values scale that arrow
uniformly, including when it is shared by several destinations. Hidden arrows
retain their saved value but do not affect the sign. Older projects migrate
the former shared-arrow setting into the relevant arrows without changing
the generated layout. The factor is saved per destination in project JSON.

### Vertical legend stacking
Consecutive city-name tiles stack without an extra interline gap: English
(uppercase or lowercase) is 2.0x high and Arabic is 2.8x high. The top and
bottom border clearances remain 0.5x, in addition to the 0.25x white border
on each side. The 0.05x coloured rim remains visible outside these nominal
dimensions and is not included in K.x. If a larger arrow or other content
requires extra height, its group still expands to keep all elements inside.
Non-legend-only content retains its existing vertical stack spacing.


## Civil 3D native 3D solids (updated importer)

Panel thickness, letter extrusion, arrow / symbol extrusion and white border extrusion are independent x-based settings. Depths are measured from the front face; e.g. x=200 mm, panel=0.10x, lettering=0.025x, arrows=0.03x, border=0.01x gives a 20 mm panel, 5 mm letters, 6 mm arrows and 2 mm white border. These are examples, not engineering specifications. The colored rim remains separate and outside nominal K.x dimensions. The 3D preview is still a simplified board visualisation.

Use **Export Civil 3D Package (3D)** and the updated IMPORTSIGN DLL. Loaded local fonts are needed to trace the lettering, but the resulting DWG uses outline solids rather than text entities (no font installation is needed to display them). Letter contours are sampled from the same glyphs as the website preview, using a grid of x/512 for typical word sizes; unusually long words are limited by canvas size. This is approximate geometry, not a fabrication-certified model. Exact circular arrow/board outlines remain arc bulges. Unsupported glyphs fail export rather than being substituted. Zero feature depth produces a flat region. The original 2D export and editable sign project remain available.
