// Sign preview palette. Green preserves the previous preview color.
// Blue is sampled from the supplied Kafar Suseh / Marota City reference image (RGB 0,41,166).
// The darker side is a preview shading choice, not a certified sheeting specification.
export const SIGN_COLORS = Object.freeze({
  green: Object.freeze({ face: "#006b3a", side: "#004c2a" }),
  blue: Object.freeze({ face: "#0029a6", side: "#001c73" })
});

export function getSignColor(value) {
  return value === "blue" ? "blue" : "green";
}
