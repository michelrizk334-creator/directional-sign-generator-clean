# Directional Sign Importer

| Civil 3D | DLL | Target framework |
|---|---|---|
| 2024 | DirectionalSignImporter-2024.dll | .NET Framework 4.8 |
| 2025 | DirectionalSignImporter-2025.dll | .NET 8 |
| 2026 | DirectionalSignImporter-2026.dll | .NET 8 |

1. In the sign editor, load your own licensed SANSSB__.TTF and sarb.shx using **Load local CAD fonts**.
2. Download **Export Civil 3D Package**. The ZIP contains a 2D sign DXF, editable project JSON, and the selected local fonts. Font files never go to GitHub.
3. Extract the build artifact for your Civil 3D year. In Civil 3D run `NETLOAD` and select that DLL.
4. Run `IMPORTSIGN`, select the sign ZIP (or DXF), and choose a NEW DWG filename. It creates a separate millimetre-scale DWG; it does not change the active drawing. Fonts supplied in the package are copied beside the DWG. No existing DWG or conflicting fonts are overwritten.
5. Install the licensed TTF in Windows if not installed. Add the DWG folder (or your licensed SHX folder) to AutoCAD Options > Files > Support File Search Path if needed. Open the new DWG and visually verify Arabic and English lettering, sign size, and geometry. Font files are not embedded in DWG; fonts must be available on every workstation that opens it.

## Native 3D solid export (updated DLL)

Choose **Export Civil 3D Package (3D)** in the web editor and load the ZIP with the same IMPORTSIGN command. The 3D package contains a strictly parsed profile recipe and editable sign project; it deliberately contains no 2D DXF or font binaries. Older DLLs reject it.

- Positive panel thickness = physical board thickness; back Z=0, front Z=panel thickness.
- Independent letter, arrow/route shield and white border depths start at the front face; positive depths become native Solid3d entities, zero depth becomes a flat REGION.
- Blue/green rim is a separate board-depth solid; nominal design width/height exclude it, as before.
- English and Arabic lettering are outlined from the locally loaded font glyphs, including Arabic joining shapes and supplemental Yeh dots. Curves are sampled at a controlled sub-millimetre grid at typical x; no runtime font dependence for the 3D geometry. Unsupported words fail explicitly.
- 3D letters are not CAD TEXT; the editable JSON remains the source for changing lettering. The original 2D export continues to preserve native TEXT.
- Open the DWG, choose an isometric view and shaded visual style, and inspect geometry/dimensions before use. No corridor insertion, mounting poles, or automatic sign placement are included.
- The DLL creates a new DWG without modifying the current drawing. Do not replace a loaded DLL until Civil 3D has closed.

The legacy ZIP/DXF workflow remains a native editable 2D export. Does not modify the web sign-generation algorithm. 
Build on Windows with the .NET 8 SDK: `dotnet build cad/DirectionalSignImporter.csproj -c Release -p:CadYear=2026`; use 2025 or 2024 for the other releases. Matching AutoCAD references are restored from NuGet and not redistributed with the add-in.
