using System;
using System.IO;
using System.Globalization;
using System.Collections.Generic;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.Geometry;
using Autodesk.AutoCAD.Colors;

namespace DirectionalSignImporter
{
    // A small, strictly parsed, versioned format; no scripts or arbitrary CAD
    // commands are evaluated. Each profile has one outside loop and zero or
    // more holes. Millimetres, board back Z=0, front Z=panel thickness.
    internal static class SolidSignBuilder
    {
        private static readonly HashSet<string> Layers = new HashSet<string>(StringComparer.Ordinal)
            { "SIGN_PANEL", "SIGN_RIM", "SIGN_BORDER", "SIGN_TEXT_AR", "SIGN_TEXT_EN",
              "SIGN_ARROW", "SIGN_ROUTE", "SIGN_ROUTE_TEXT" };

        private static string[] Read(StreamReader r, int count)
        {
            string line = r.ReadLine();
            if (line == null) throw new InvalidDataException("Truncated 3D recipe.");
            string[] parts = line.Split('\t');
            if (parts.Length != count) throw new InvalidDataException("Invalid 3D recipe record.");
            return parts;
        }
        private static int Integer(string s, int min, int max)
        {
            int n;
            if (!int.TryParse(s, NumberStyles.None, CultureInfo.InvariantCulture, out n) || n < min || n > max)
                throw new InvalidDataException("Invalid 3D profile count.");
            return n;
        }
        private static double Number(string s)
        {
            double n;
            if (!double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out n) ||
                double.IsNaN(n) || double.IsInfinity(n) || Math.Abs(n) > 10000000)
                throw new InvalidDataException("Invalid 3D coordinate.");
            return n;
        }
        private static Region ReadRegion(StreamReader r, ref int totalVertices)
        {
            var head = Read(r, 2);
            if (head[0] != "LOOP") throw new InvalidDataException("Expected a closed profile loop.");
            int count = Integer(head[1], 3, 100000);
            totalVertices += count;
            if (totalVertices > 2000000) throw new InvalidDataException("3D model is too detailed.");
            using (var poly = new Polyline(count))
            {
                for (int i = 0; i < count; i++)
                {
                    var v = Read(r, 3);
                    double bulge = Number(v[2]);
                    if (Math.Abs(bulge) > 100) throw new InvalidDataException("Invalid arc bulge.");
                    poly.AddVertexAt(i, new Point2d(Number(v[0]), Number(v[1])), bulge, 0, 0);
                }
                poly.Closed = true;
                var curves = new DBObjectCollection(); curves.Add(poly);
                var regions = Region.CreateFromCurves(curves);
                if (regions.Count == 1 && regions[0] is Region)
                    return (Region)regions[0];
                foreach (DBObject obj in regions) obj.Dispose();
                throw new InvalidDataException("A sign outline could not be converted to a single closed region.");
            }
        }
        internal static int Build(Database db, string path)
        {
            db.Insunits = UnitsValue.Millimeters;
            int profiles = 0, vertices = 0, solids = 0;
            double panelDepth = -1;
            using (var reader = new StreamReader(path))
            using (var tr = db.TransactionManager.StartTransaction())
            {
                var header = Read(reader, 2);
                if (header[0] != "SIGN3D" || header[1] != "1")
                    throw new InvalidDataException("Unsupported 3D sign package.");
                var bt = (BlockTable)tr.GetObject(db.BlockTableId, OpenMode.ForRead);
                var ms = (BlockTableRecord)tr.GetObject(bt[BlockTableRecord.ModelSpace], OpenMode.ForWrite);
                var lt = (LayerTable)tr.GetObject(db.LayerTableId, OpenMode.ForRead);
                string line;
                while ((line = reader.ReadLine()) != null && line != "END")
                {
                    var fields = line.Split('\t');
                    if (fields.Length != 6 || fields[0] != "PROFILE" || !Layers.Contains(fields[1]) || ++profiles > 10000)
                        throw new InvalidDataException("Invalid or oversized 3D profile.");
                    var layer = fields[1];
                    int rgb;
                    if (fields[2].Length != 6 || !int.TryParse(fields[2], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out rgb))
                        throw new InvalidDataException("Invalid sign color.");
                    double z = Number(fields[3]), depth = Number(fields[4]);
                    if (z < 0 || depth < 0) throw new InvalidDataException("Negative solid depth.");
                    if (profiles == 1)
                    {
                        if (layer != "SIGN_PANEL" || z != 0 || depth <= 0)
                            throw new InvalidDataException("A positive panel solid is required.");
                        panelDepth = depth;
                    }
                    else if (layer == "SIGN_PANEL" ||
                             (layer == "SIGN_RIM" ? z != 0 || depth != panelDepth : Math.Abs(z-panelDepth)>1e-7))
                        throw new InvalidDataException("Raised geometry is not at the panel face.");
                    int count = Integer(fields[5], 1, 10000);
                    try
                    {
                        if (!lt.Has(layer))
                        {
                            if (!lt.IsWriteEnabled) lt.UpgradeOpen();
                            var lr = new LayerTableRecord { Name = layer, Color = Color.FromRgb((byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb) };
                            lt.Add(lr); tr.AddNewlyCreatedDBObject(lr, true);
                        }
                        using (var outer = ReadRegion(reader, ref vertices))
                        {
                            for (int i = 1; i < count; i++)
                                using (var hole = ReadRegion(reader, ref vertices))
                                    outer.BooleanOperation(BooleanOperationType.BoolSubtract, hole);
                            if (depth > 0)
                            {
                                using (var solid = new Solid3d())
                                {
                                    solid.SetDatabaseDefaults(db);
                                    solid.CreateExtrudedSolid(outer, new Vector3d(0, 0, depth), new SweepOptions());
                                    solid.TransformBy(Matrix3d.Displacement(new Vector3d(0,0,z)));
                                    solid.Layer = layer;
                                    solid.Color = Color.FromRgb((byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb);
                                    ms.AppendEntity(solid); tr.AddNewlyCreatedDBObject(solid, true);
                                    solids++;
                                }
                            }
                            else
                            {
                                using (var face = (Region)outer.Clone())
                                {
                                    // Flat decoration is a region on the panel front.
                                    face.SetDatabaseDefaults(db);
                                    face.TransformBy(Matrix3d.Displacement(new Vector3d(0,0,z)));
                                    face.Layer = layer;
                                    face.Color = Color.FromRgb((byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb);
                                    ms.AppendEntity(face); tr.AddNewlyCreatedDBObject(face, true);
                                }
                            }
                        }
                    }
                    catch (System.Exception ex)
                    {
                        throw new InvalidDataException("3D profile " + profiles + " (" + layer + "): " + ex.Message, ex);
                    }
                }
                if (line != "END" || reader.ReadLine() != null || profiles == 0 || solids == 0)
                    throw new InvalidDataException("Incomplete 3D recipe.");
                tr.Commit();
            }
            return solids;
        }
    }
}
