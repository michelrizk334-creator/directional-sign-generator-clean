// Sign preview palette. Green preserves the previous preview color.
// Blue is a provisional visual shade, not a certified reflective sheeting specification.
export const SIGN_COLORS = Object.freeze({
  green: Object.freeze({ face: "#006b3a", side: "#004c2a" }),
  blue: Object.freeze({ face: "#0055a4", side: "#003975" })
});

export function getSignColor(value) {
  return value === "blue" ? "blue" : "green";
}
