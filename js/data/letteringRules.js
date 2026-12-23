// User-provided Kuwait guide sign dimensional rules and character drawings.
// x is the common reference length for English and Arabic lettering and other elements.
// The manual defines x by lowercase English letter height. Both cases share the same English tile.
// All numerical distances below are multipliers of x, not absolute lengths.
// Data only: no layout, rendering, or word-width algorithms are defined here.
export const LETTERING_RULES_X = Object.freeze({
  english: Object.freeze({
    lowercaseReferenceHeight: 1.0, // Nominal body height; ascenders and descenders follow the font.
    uppercaseHeight: 1.4,
    strokeWidth: 0.2,
    tileHeight: 2.0,
    baselineToBottom: 0.5,
    baselineToTop: 1.5,
    uppercaseTopClearance: 0.1,
    uppercaseOnly: false,
  }),
  arabic: Object.freeze({
    alefHeight: 1.4,
    strokeWidth: 0.3,
    // General text rules and dimensioned character drawing grid are retained separately.
    generalTileHeight: 2.0,
    generalBackgroundGridWidth: 0.2,
    drawingGridHeight: 2.8,
    drawingGridIncrement: 0.14,
    baselineToBottom: 1.26,
    baselineToTop: 1.54,
    alefTopClearance: 0.14,
  }),
});

export const SIGN_SPACING_RULES_X = Object.freeze({
  prefixToWord: 0.5,
  sameLanguageWords: 1.0,
  arabicToEnglishSameLine: 2.5,
  textToNumeral: 1.0,
  textOrNumeralToArrowLogoCardinal: 1.0,
  betweenArrowLogoCardinal: 0.5,
  horizontalBorderToLegend: 0.5,
  verticalBorderToLegend: 0.5,
  verticalStack: 0.5,
  horizontalStack: 1.0,
});

export const SIGN_BORDER_RULES_X = Object.freeze({
  width: 0.25,
  outerRim: 0.05, // User-specified visible perimeter outside the nominal dimensions; not counted in K.x.
  cornerRadius: 0.75,
});
