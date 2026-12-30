import { kuwaitArrows } from "./kuwaitArrows.js";
import { generateSignLayout as generateKuwaitLayout } from "../lib/generateSignLayout.js";

// Keep the default stable for signs saved before highway codes were selectable.
export const DEFAULT_HIGHWAY_CODE = "kuwait";
export const HIGHWAY_CODES = Object.freeze([
  Object.freeze({
    id: "kuwait",
    label: "Kuwait Code",
    arrows: kuwaitArrows,
    generateLayout: generateKuwaitLayout
  })
]);

export function getHighwayCode(id = DEFAULT_HIGHWAY_CODE) {
  const code = HIGHWAY_CODES.find(entry => entry.id === id);
  if (!code) throw new Error("Unsupported highway code.");
  return code;
}
