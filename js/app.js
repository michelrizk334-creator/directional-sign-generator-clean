import { newTravel, travelLayout } from "./lib/travelServices.js";
import { defaultSettings, sampleDestinations } from "./data/sampleSign.js";
import { getHighwayCode } from "./data/highwayCodes.js";
import { generate3DSign } from "./lib/generate3DSign.js";
import { exportDXF, downloadTextFile } from "./lib/exportDXF.js";
import { renderInputs } from "./components/renderInputs.js";
import { renderOutput } from "./components/renderOutput.js";
import { renderSign2D } from "./components/renderSign2D.js";
import { renderSign3D } from "./components/renderSign3D.js";
import { initProjectManager } from "./components/projectManager.js";
import { readEmbeddedProject } from "./lib/standaloneProject.js";
import { initLocalFonts, updateFontStatus, getLocalFontFiles } from "./lib/signFonts.js";
import { createProject, projectFilename } from "./lib/signProject.js";
import { createCivil3DPackage, createCivil3DModelPackage, downloadPackage } from "./lib/civil3dPackage.js";

const embeddedProject = readEmbeddedProject();
let state = {
  settings: { ...(embeddedProject?.settings ?? defaultSettings) },
  destinations: (embeddedProject?.destinations ?? sampleDestinations).map((destination) => ({ arrowIncreaseFactor:1, ...destination }))
};
const drafts=new Map();
const kind=s=>s.signType==="travel"?"travel":"directional";
function activate(type){
  if(type===kind(state.settings))return;
  drafts.set(kind(state.settings),state);
  state=drafts.get(type)??(type==="travel"?newTravel(defaultSettings):{
    settings:{...defaultSettings},destinations:sampleDestinations.map(d=>({...d,arrowIncreaseFactor:1}))});
  const status=document.getElementById("civil3d-export-status");
  if(status)status.textContent="";
}
let projects;

const roots = {
  inputPanel: document.getElementById("input-panel"),
  outputDimensions: document.getElementById("output-dimensions"),
  signPreview2D: document.getElementById("sign-preview-2d"),
  signPreview3D: document.getElementById("sign-preview-3d"),
  layoutPill: document.getElementById("layout-pill"),
  depthPill: document.getElementById("depth-pill"),
  exportJson: document.getElementById("export-json"),
  exportDxf: document.getElementById("export-dxf")
};

function newDestination() {
  return {
    id: `dest-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    arabic: "",
    english: "",
    arrowCode: "501",
    arrowIncreaseFactor: 1,
    showArrow: "yes",
    textSide: "right",
    routeNumber: ""
  };
}

function getGeneratedData() {
  const layout = state.settings.signType==="travel"?travelLayout(state.settings):getHighwayCode(state.settings.highwayCode).generateLayout(state.destinations, state.settings);
  const model = generate3DSign(layout);
  return { layout, model };
}

// Inputs are rebuilt only when the destination list structure changes.
// Ordinary edits update the output without replacing the active input or caret.
function renderInputPanel() {
  renderInputs(roots.inputPanel, state, {
    switchType: type=>{
      projects?.switchType(type);
      activate(type);
      render();
    },
    updateSettings: (patch,rebuild=false) => {
      state.settings = { ...state.settings, ...patch };
      if(rebuild)renderInputPanel();
      projects?.markChanged();
      renderPreviews();
    },
    updateDestination: (index, field, value) => {
      if (state.destinations[index][field] === value) return;
      state.destinations[index] = { ...state.destinations[index], [field]: value };
      projects?.markChanged();
      renderPreviews();
    },
    addDestination: () => {
      state.destinations = [...state.destinations, newDestination()];
      projects?.markChanged();
      render();
    },
    removeDestination: (index) => {
      state.destinations = state.destinations.filter((_, itemIndex) => itemIndex !== index);
      if (state.destinations.length === 0) state.destinations = [newDestination()];
      projects?.markChanged();
      render();
    }
  });
}

function renderPreviews() {
  const { layout, model } = getGeneratedData();
  renderOutput(roots.outputDimensions, layout, model);
  renderSign2D(roots.signPreview2D, layout);
  renderSign3D(roots.signPreview3D, layout, model);
  updateFontStatus(layout);

  roots.layoutPill.textContent = `Layout ${layout.layoutType}`;
  roots.depthPill.textContent = `Depth: ${model.depthMM} mm`;
}

function render() {
  renderInputPanel();
  renderPreviews();
}

roots.exportJson.addEventListener("click", () => {
  const generated = getGeneratedData();
  downloadTextFile("directional-sign-layout.json", JSON.stringify(generated, null, 2), "application/json");
});

roots.exportDxf.addEventListener("click", () => {
  const { layout } = getGeneratedData();
  downloadTextFile("directional-sign.dxf", exportDXF(layout), "application/dxf");
});

document.getElementById("export-civil3d")?.addEventListener("click", () => {
  const status = document.getElementById("civil3d-export-status");
  try {
    const { layout } = getGeneratedData();
    const project = createProject(document.getElementById("project-name")?.value || "Directional sign", state.settings, state.destinations);
    const fonts = layout.signType==="travel"?[]:getLocalFontFiles();
    // Explicit export includes only local, user-supplied font files.
    if (layout.signType!=="travel" && fonts.length < 2) throw new Error("Load SANSSB__.TTF and sarb.shx using Load local CAD fonts before exporting the Civil 3D package.");
    if (layout.signType!=="travel" && !window.confirm("Include your locally loaded font files in this ZIP for licensed use on your CAD workstation? The files are not uploaded to the website.")) return;
    downloadPackage(projectFilename(project.name + "-civil3d", "zip"), createCivil3DPackage(layout, project, fonts));
    status.textContent = "Package downloaded. Open Civil 3D, NETLOAD the matching DLL, and run IMPORTSIGN.";
  } catch (error) {
    status.textContent = error.message || String(error);
  }
});

document.getElementById("export-civil3d-3d")?.addEventListener("click", () => {
  const status=document.getElementById("civil3d-export-status");
  try {
    const {layout}=getGeneratedData();
    const project=createProject(document.getElementById("project-name")?.value||"Directional sign",state.settings,state.destinations);
    downloadPackage(projectFilename(project.name+"-civil3d-3d","zip"),createCivil3DModelPackage(layout,project,getLocalFontFiles()));
    status.textContent="3D package downloaded. Use IMPORTSIGN with the updated DLL and open the resulting DWG in an isometric shaded view.";
  } catch(error){status.textContent=error.message||String(error);}
});

projects = initProjectManager(document.getElementById("project-panel"), {
  initialName: embeddedProject?.name,
  offline: !!embeddedProject,
  getState: () => state,
  replaceState: (project) => {
    activate(kind(project.settings));
    state.settings = {...project.settings};
    state.destinations = project.destinations.map(destination => ({...destination}));
    render();
  },
  newSign: () => {
    state=state.settings.signType==="travel"?newTravel(defaultSettings):{settings:{...defaultSettings},destinations:[newDestination()]};
    render();
  }
});
initLocalFonts(document,renderPreviews);
render();
