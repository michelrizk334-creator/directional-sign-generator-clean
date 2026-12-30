using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.EditorInput;
using Autodesk.AutoCAD.Runtime;
using AcApp = Autodesk.AutoCAD.ApplicationServices.Core.Application;

[assembly: CommandClass(typeof(DirectionalSignImporter.SignCommands))]

namespace DirectionalSignImporter
{
    public class SignCommands
    {
        private const string DxfName = "directional-sign.dxf";
        private const string ModelName = "directional-sign-3d.txt";
        private const long MaxEntry = 64L * 1024 * 1024;
        private static readonly string[] FontNames = { "sanssb__.ttf", "sarb.shx" };

        [CommandMethod("IMPORTSIGN", CommandFlags.Modal)]
        public void ImportSign()
        {
            var doc = AcApp.DocumentManager.MdiActiveDocument;
            if (doc == null) return;
            var ed = doc.Editor;
            string staging = null;
            var createdFonts = new List<string>();
            bool saved = false;
            bool modeled = false;
            int solidCount = 0;
            try
            {
                var open = new PromptOpenFileOptions("\nSelect a directional sign ZIP or DXF:")
                { Filter = "Sign package (*.zip)|*.zip|Drawing exchange (*.dxf)|*.dxf" };
                var input = ed.GetFileNameForOpen(open);
                if (input.Status != PromptStatus.OK) return;
                string source = Path.GetFullPath(input.StringResult);
                string ext = Path.GetExtension(source);
                bool packaged = ext.Equals(".zip", StringComparison.OrdinalIgnoreCase);
                if (!packaged && !ext.Equals(".dxf", StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("Select a ZIP or DXF.");
                var save = new PromptSaveFileOptions("\nChoose a NEW DWG filename:")
                { Filter = "AutoCAD Drawing (*.dwg)|*.dwg" };
                var output = ed.GetFileNameForSave(save);
                if (output.Status != PromptStatus.OK) return;
                string target = Path.GetFullPath(output.StringResult);
                if (!Path.GetExtension(target).Equals(".dwg", StringComparison.OrdinalIgnoreCase))
                    target += ".dwg";
                if (File.Exists(target))
                    throw new IOException("The output DWG already exists. Choose a new filename to preserve the existing drawing.");
                string directory = Path.GetDirectoryName(target);
                if (!Directory.Exists(directory)) throw new DirectoryNotFoundException(directory);
                staging = Path.Combine(directory, ".sign-import-" + Guid.NewGuid().ToString("N"));
                Directory.CreateDirectory(staging);
                string dxf = Path.Combine(staging, DxfName);
                string model = Path.Combine(staging, ModelName);
                var fonts = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                if (packaged)
                {
                    using (var zip = ZipFile.OpenRead(source))
                    {
                        modeled = ExtractEntry(zip, ModelName, model, false);
                        if (!modeled) ExtractEntry(zip, DxfName, dxf, true);
                        foreach (string name in FontNames)
                        {
                            string local = Path.Combine(staging, name);
                            if (ExtractEntry(zip, name, local, false)) fonts.Add(name, local);
                        }
                    }
                }
                else
                {
                    if (new FileInfo(source).Length > MaxEntry) throw new InvalidDataException("DXF is too large.");
                    File.Copy(source, dxf);
                    foreach (string name in FontNames)
                    {
                        string file = Path.Combine(Path.GetDirectoryName(source), name);
                        if (File.Exists(file)) fonts.Add(name, file);
                    }
                }
                // Refuse to replace a different font in the destination folder.
                foreach (var font in fonts)
                {
                    string dest = Path.Combine(directory, font.Key);
                    if (File.Exists(dest) && !FilesEqual(font.Value, dest))
                        throw new IOException("A different " + font.Key + " exists in the output folder. Choose a new folder.");
                }
                string dwg = Path.Combine(staging, "sign.dwg");
                string log = Path.Combine(staging, "import.log");
                using (var db = new Database(modeled, true))
                {
                    if (modeled)
                        solidCount = SolidSignBuilder.Build(db, model);
                    else
                    {
                        db.DxfIn(dxf, log);
                        if (db.Insunits != UnitsValue.Millimeters)
                            throw new InvalidDataException("The DXF does not declare millimetres. Export it from the sign generator.");
                    }
                    // Native, separate AutoCAD drawing: no changes to the current document.
                    db.SaveAs(dwg, DwgVersion.AC1032);
                }
                foreach (var font in fonts)
                {
                    string dest = Path.Combine(directory, font.Key);
                    if (File.Exists(dest)) continue;
                    File.Copy(font.Value, dest, false);
                    createdFonts.Add(dest);
                }
                File.Move(dwg, target);
                saved = true;
                ed.WriteMessage("\nSaved native DWG: " + target);
                ed.WriteMessage("\nUnits: millimetres. Current drawing was not modified.");
                if (modeled)
                    ed.WriteMessage("\nNative 3D model: " + solidCount + " solids. Open the DWG, use Zoom Extents, choose an isometric view and a shaded visual style. Lettering is geometry; no font loading is required.");
                else
                {
                    ed.WriteMessage("\nInstall the licensed sanssb__.ttf in Windows and ensure sarb.shx is in the AutoCAD Support File Search Path if needed. Open the new DWG to verify lettering.");
                    if (fonts.Count < 2) ed.WriteMessage("\nWarning: one or both custom font files were not supplied.");
                }
            }
            catch (System.Exception ex)
            {
                ed.WriteMessage("\nIMPORTSIGN did not complete: " + ex.Message);
            }
            finally
            {
                if (!saved)
                    foreach (string font in createdFonts)
                        try { File.Delete(font); } catch { }
                if (staging != null)
                    try { Directory.Delete(staging, true); } catch { }
            }
        }
        private static bool ExtractEntry(ZipArchive archive, string name, string destination, bool required)
        {
            // Match only exact top-level, allowlisted names. No arbitrary path extraction.
            var matches = archive.Entries.Where(e => e.FullName.Equals(name, StringComparison.OrdinalIgnoreCase)).ToArray();
            if (matches.Length == 0)
            {
                if (required) throw new InvalidDataException("Missing " + name + " in sign ZIP.");
                return false;
            }
            if (matches.Length != 1 || matches[0].Length > MaxEntry)
                throw new InvalidDataException("Invalid or oversized " + name + " in sign ZIP.");
            using (var input = matches[0].Open())
            using (var output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write))
            {
                byte[] buffer = new byte[65536];
                long total = 0;
                int n;
                while ((n = input.Read(buffer, 0, buffer.Length)) > 0)
                {
                    total += n;
                    if (total > MaxEntry) throw new InvalidDataException("Oversized package entry.");
                    output.Write(buffer, 0, n);
                }
                if (total != matches[0].Length) throw new InvalidDataException("Incomplete package entry.");
            }
            return true;
        }
        private static bool FilesEqual(string a, string b)
        {
            if (new FileInfo(a).Length != new FileInfo(b).Length) return false;
            using (var l = File.OpenRead(a))
            using (var r = File.OpenRead(b))
            {
                int x;
                while ((x = l.ReadByte()) != -1) if (x != r.ReadByte()) return false;
                return r.ReadByte() == -1;
            }
        }
    }
}
