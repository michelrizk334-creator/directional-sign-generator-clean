import { picnicStyles, hospitalStyles, refreshmentsStyles, restaurantStyles, lodgingStyles, repairStyles, fuelStyles, crescentStyles, mosqueStyles } from "../lib/kuwait530.js";
import { airport } from "../lib/kuwait519.js";
import { cardinals } from "../lib/kuwaitCardinals.js";
import { defaultSettings } from "../data/sampleSign.js";
import { getHighwayCode } from "../data/highwayCodes.js";

export const PROJECT_FORMAT = "directional-sign-project";
export const PROJECT_VERSION = 1;
export const LIBRARY_KEY = "directional-sign-generator:projects:v1";

function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function choice(value, allowed, fallback) {
  if (value === undefined) return fallback;
  if (!allowed.includes(value)) throw new Error("The project contains an unsupported setting.");
  return value;
}

function numeric(value, fallback, minimum, exclusive = false) {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isFinite(value) || (exclusive ? value <= minimum : value < minimum)) {
    throw new Error("Check the sign's numeric settings before saving or loading.");
  }
  return value;
}

function string(value, fallback = "") {
  if (value === undefined) return fallback;
  if (typeof value !== "string") throw new Error("Invalid text in project file.");
  return value;
}

export function normalizeProject(data) {
  if (!record(data) || data.format !== PROJECT_FORMAT) {
    throw new Error("Choose an editable sign project JSON file, not a CAD layout export.");
  }
  if (data.version !== PROJECT_VERSION) throw new Error("This project format version is not supported by this editor.");
  if (!record(data.settings) || !Array.isArray(data.destinations) || !data.destinations.length) {
    throw new Error("The project is missing its sign inputs.");
  }
  const s = data.settings;
  const code = getHighwayCode(s.highwayCode);
  const arrowCodes = new Set(code.arrows.map(a => a.code));
  const settings = {
    highwayCode: code.id,
    xHeightMM: numeric(s.xHeightMM, defaultSettings.xHeightMM, 0, true),
    layoutType: choice(s.layoutType, ["4-10", "4-11", "4-12"], defaultSettings.layoutType),
    signColor: choice(s.signColor, ["green", "blue"], defaultSettings.signColor),
    arrowCitySpacingX: numeric(s.arrowCitySpacingX, defaultSettings.arrowCitySpacingX, 0),
    sharedArrowIncreaseFactor: numeric(s.sharedArrowIncreaseFactor, defaultSettings.sharedArrowIncreaseFactor, 1),
    boardThicknessX: numeric(s.boardThicknessX, defaultSettings.boardThicknessX, 0),
    raisedDepthX: numeric(s.raisedDepthX, defaultSettings.raisedDepthX, 0),
    shapeDepthX: numeric(s.shapeDepthX, s.raisedDepthX ?? defaultSettings.raisedDepthX, 0),
    borderDepthX: numeric(s.borderDepthX, s.raisedDepthX ?? defaultSettings.raisedDepthX, 0)
  };
  const used = new Set();
  const destinations = data.destinations.map((d, index) => {
    if (!record(d)) throw new Error("Invalid destination in project file.");
    let id = string(d.id, "dest-" + (index + 1));
    if (!id || used.has(id)) {
      id = "dest-loaded-" + (index + 1);
      while (used.has(id)) id += "-";
    }
    used.add(id);
    const arrowCode = string(d.arrowCode, "501");
    if (!arrowCodes.has(arrowCode)) throw new Error("Unknown arrow code: " + arrowCode);
    return {
      id, arabic: string(d.arabic), english: string(d.english),
      arrowCode, showArrow: choice(d.showArrow, ["yes", "no"], "yes"),
      textSide: choice(d.textSide, ["left", "right"], "right"),
      routeNumber: string(d.routeNumber),
      picnic: choice(d.picnic, ["none",...picnicStyles], "none"),
      hospital: choice(d.hospital, ["none",...hospitalStyles], "none"),
      refreshments: choice(d.refreshments, ["none",...refreshmentsStyles], "none"),
      restaurant: choice(d.restaurant, ["none",...restaurantStyles], "none"),
      lodging: choice(d.lodging, ["none",...lodgingStyles], "none"),
      repair: choice(d.repair, ["none",...repairStyles], "none"),
      fuel: choice(d.fuel, ["none",...fuelStyles], "none"),
      crescent: choice(d.crescent, ["none",...crescentStyles], "none"),
      mosque: choice(d.mosque, ["none",...mosqueStyles], "none"),
      airport: choice(d.airport, ["none",...airport.styles], "none"),
      cardinal: choice(d.cardinal, ["none",...cardinals.map(c=>c.key)], "none"),
      routeStyle: choice(d.routeStyle, ["standard","512","513A-blue","513A-green","513B-blue","513B-green","514-blue","514-green"], "standard"),
      ...(d.arrowIncreaseFactor===undefined?{}:{arrowIncreaseFactor:numeric(d.arrowIncreaseFactor,1,1)})
    };
  });
  // Migrate old projects without changing their generated sign. The legacy
  // global factor applied only to arrows with more than one city; use the
  // layout's already-resolved value rather than duplicating grouping rules.
  if(destinations.some(d=>d.arrowIncreaseFactor===undefined)){
    const layout=code.generateLayout(destinations,settings);
    const factors=new Map(layout.elements.filter(e=>e.type==="arrow").map(e=>[e.id,e.arrowIncreaseFactor]));
    for(const d of destinations)if(d.arrowIncreaseFactor===undefined)
      d.arrowIncreaseFactor=factors.get(d.id+"-arrow")??1;
  }
  return {
    format: PROJECT_FORMAT, version: PROJECT_VERSION,
    name: string(data.name, "Untitled sign").trim() || "Untitled sign",
    settings, destinations
  };
}

export function createProject(name, settings, destinations) {
  return normalizeProject({format: PROJECT_FORMAT, version: PROJECT_VERSION, name, settings, destinations});
}

export function parseProject(text) {
  return normalizeProject(JSON.parse(text));
}

export function projectFilename(name, extension = "json") {
  const safe = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").trim().replace(/[. ]+$/g, "").slice(0, 100);
  return (safe || "directional-sign") + "." + extension;
}

export function readLibrary(storage) {
  const raw = storage.getItem(LIBRARY_KEY);
  if (raw === null) return [];
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("The existing saved-sign library could not be read.");
  const ids = new Set();
  return data.map(entry => {
    if (!record(entry) || typeof entry.id !== "string" || !entry.id || ids.has(entry.id)) {
      throw new Error("The existing saved-sign library could not be read.");
    }
    ids.add(entry.id);
    return {id: entry.id, updatedAt: string(entry.updatedAt), project: normalizeProject(entry.project)};
  });
}

export function saveLibraryProject(storage, project, id, updatedAt = new Date().toISOString()) {
  const entries = readLibrary(storage);
  const saved = {id, updatedAt, project: normalizeProject(project)};
  const index = entries.findIndex(entry => entry.id === id);
  if (index === -1) entries.unshift(saved);
  else entries[index] = saved;
  storage.setItem(LIBRARY_KEY, JSON.stringify(entries));
  return saved;
}

export function removeLibraryProject(storage, id) {
  const entries = readLibrary(storage).filter(entry => entry.id !== id);
  storage.setItem(LIBRARY_KEY, JSON.stringify(entries));
}
