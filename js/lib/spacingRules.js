import { SIGN_SPACING_RULES_X as S, SIGN_BORDER_RULES_X as B } from "../data/letteringRules.js";
export const spacingRules={
  borderWidthX:B.width, outerRimX:B.outerRim, cornerRadiusX:B.cornerRadius,
  horizontalBorderSpacingX:S.horizontalBorderToLegend,
  verticalBorderSpacingX:S.verticalBorderToLegend,
  wordSpacingX:S.sameLanguageWords,
  arabicEnglishSpacingX:S.arabicToEnglishSameLine,
  textToArrowSpacingX:S.textOrNumeralToArrowLogoCardinal,
  rowGapX:S.verticalStack, // For stacks of non-legend-only content; text tiles stack directly.
  textToNumeralSpacingX:S.textToNumeral,
  prefixToWordSpacingX:S.prefixToWord,
  betweenSymbolsSpacingX:S.betweenArrowLogoCardinal,
  horizontalStackX:S.horizontalStack
};
export function toMM(valueInX,xHeightMM){return Math.round(valueInX*xHeightMM);}
export function roundX(value){return Math.round(value*1000)/1000;}
