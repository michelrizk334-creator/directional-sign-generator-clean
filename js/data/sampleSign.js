import { DEFAULT_HIGHWAY_CODE } from "./highwayCodes.js";
import { SIGN_SPACING_RULES_X } from "./letteringRules.js";

export const defaultSettings = {
  highwayCode: DEFAULT_HIGHWAY_CODE,
  xHeightMM: 200,
  layoutType: "4-10",
  signColor: "green",
  arrowCitySpacingX: SIGN_SPACING_RULES_X.textOrNumeralToArrowLogoCardinal,
  sharedArrowIncreaseFactor: 1,
  boardThicknessX: 0.4,
  raisedDepthX: 0.05,
  shapeDepthX: 0.05,
  borderDepthX: 0.05
};

export const sampleDestinations = [
  {
    id: "dest-1",
    arabic: "مدينة الكويت",
    english: "Kuwait City",
    arrowCode: "501",
    showArrow: "yes",
    textSide: "right",
    routeNumber: "40"
  },
  {
    id: "dest-2",
    arabic: "السالمية",
    english: "Salmiya",
    arrowCode: "510-R",
    showArrow: "yes",
    textSide: "right",
    routeNumber: "30"
  }
];
