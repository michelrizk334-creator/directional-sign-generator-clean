// User-provided dimensioned directional arrow drawings (data-entry phase).
// No layout or rendering code. 'x' denotes the project lettering reference length.
// 'specified' contains drawing labels; 'derived' and 'assumptions' are kept separate.
// Null means unspecified. Mirror entries inherit every dimension from their source.
// IDs 502-505 are not added in this batch. 510 is represented by its L/R variants.
// The dimensions are not a certified fabrication specification; unresolved items remain in notes.
export const ARROW_DIMENSIONS = Object.freeze({
  "501": {
    "label": "Straight upward",
    "unit": "x",
    "orientation": "up",
    "specified": {
      "overallWidth": 2.5,
      "overallHeight": 3,
      "headHeight": 1.75,
      "baseToHeadRear": 1.25,
      "shaftWidth": 0.7,
      "shoulderOffset": 0.2,
      "upperTipRadius": 0.1
    },
    "derived": {},
    "assumptions": {
      "lateralTipRadius": 0.1
    },
    "geometry": {
      "symmetry": "vertical",
      "roundedHeadCorners": 3,
      "sharpInnerShoulders": true,
      "flatShaftBase": true
    },
    "notes": [
      "The two lateral corner radii appear equal to the upper tip radius but are not separately dimensioned."
    ]
  },
  "506": {
    "label": "Sharp right turn",
    "unit": "x",
    "orientation": "right",
    "specified": {
      "overallWidth": 3,
      "overallHeight": 3.5,
      "headHeight": 2.5,
      "headWidth": 1.6,
      "baseToHeadBottom": 1,
      "shaftWidth": 0.8,
      "shoulderOffset": 0.2,
      "outerBendRadius": 0.9,
      "dimensionedHeadCornerRadius": 0.15
    },
    "derived": {
      "innerBendRadius": 0.1
    },
    "assumptions": {
      "otherHeadCornerRadii": 0.15
    },
    "geometry": {
      "turnDegrees": 90,
      "roundedHeadCorners": 3,
      "flatShaftBase": true
    },
    "notes": [
      "Dimensioned drawing points left; the numbered pair illustration identifies 506 as right and 507 as left. The 506 orientation follows the numbered pair. Inner radius is outer radius minus shaft width."
    ]
  },
  "507": {
    "label": "Sharp left turn",
    "unit": "x",
    "orientation": "left",
    "mirrorOf": "506",
    "mirrorAxis": "horizontal-coordinate (left/right)",
    "notes": [
      "Use precisely the same dimensions and assumptions as 506; mirror left to right."
    ]
  },
  "508": {
    "label": "U-turn",
    "unit": "x",
    "orientation": "down-left-of-stem",
    "specified": {
      "overallWidth": 4,
      "overallHeight": 4,
      "headWidth": 2.5,
      "headHeight": 1.75,
      "shaftWidth": 0.7,
      "outerBendRadius": 1.55,
      "innerHorizontalClearance": 1.7,
      "headLateralOverhang": 0.9,
      "shoulderOffset": 0.2,
      "rightVerticalStemHeight": 2.5,
      "topToHeadRear": 2.25
    },
    "derived": {
      "innerBendRadius": 0.85
    },
    "geometry": {
      "turnDegrees": 180,
      "roundedHeadCorners": 3,
      "headCornerRadius": null,
      "flatShaftBase": true
    },
    "notes": [
      "Outer radius + right vertical stem height = 4.05x rather than stated overall height 4x for a semicircular bend; retain all stated dimensions until resolved. Head corner radii are not dimensioned."
    ]
  },
  "509": {
    "label": "Roundabout",
    "unit": "x",
    "specified": {
      "ringThickness": 1,
      "exitBranchWidth": 1,
      "dimensionedUpperLeftExitLength": 3,
      "bottomApproachWidth": 1,
      "bottomApproachLength": 2.5,
      "branchJunctionFilletRadius": 0.25
    },
    "geometry": {
      "ringShape": "inclined oval",
      "exitBranches": 4,
      "bottomApproach": true,
      "ringOpening": true,
      "chamferedExitTips": true
    },
    "unspecified": {
      "overallWidth": null,
      "overallHeight": null,
      "outerOvalMajorAxis": null,
      "outerOvalMinorAxis": null,
      "inclinationDegrees": null,
      "individualExitAngles": null,
      "otherExitLengths": null
    },
    "notes": [
      "Only the upper-left exit length is explicitly dimensioned. Other branch lengths and exit angles are not assumed. Geometry incomplete pending further details."
    ]
  },
  "511": {
    "label": "Downward lane indication",
    "unit": "mm",
    "orientation": "down",
    "specified": {
      "overallWidth": 800,
      "overallHeight": 550,
      "headHeight": 400,
      "shaftWidth": 165,
      "shoulderOffset": 75,
      "lateralCornerRadius": 25
    },
    "derived": {
      "heightAboveHead": 150
    },
    "geometry": {
      "symmetry": "vertical",
      "roundedLateralCorners": 2,
      "sharpDownwardTip": true,
      "flatShaftBase": true
    },
    "notes": [
      "The drawing uses absolute dimensions without an explicit unit label; millimetres are assumed. Do not multiply these numbers by x."
    ]
  },
  "510-R": {
    "label": "Diagonal upward-right",
    "unit": "x",
    "orientation": "up-right",
    "standardId": "510",
    "specified": {
      "axialLength": 4,
      "transverseWidth": 2.5,
      "headAxialLength": 1.75,
      "baseToHeadRear": 2.25,
      "shaftBaseWidth": 0.9,
      "shaftNeckWidth": 0.7,
      "shoulderOffset": 0.2,
      "dimensionedHeadCornerRadius": 0.1
    },
    "derived": {},
    "assumptions": {
      "inclinationFromVerticalDegrees": 45,
      "otherHeadCornerRadii": 0.1
    },
    "geometry": {
      "taperedShaft": true,
      "roundedHeadCorners": 3,
      "flatShaftBase": true
    },
    "notes": [
      "Lengths are measured along or across the arrow axis, not the horizontal/vertical bounding box. The 45-degree orientation follows the drawing and prior project convention."
    ]
  },
  "510-L": {
    "label": "Diagonal upward-left",
    "standardId": "510",
    "unit": "x",
    "orientation": "up-left",
    "mirrorOf": "510-R",
    "mirrorAxis": "horizontal-coordinate (left/right)",
    "notes": [
      "Use precisely the same dimensions and assumptions as 510-R; mirror left to right."
    ]
  }
});
