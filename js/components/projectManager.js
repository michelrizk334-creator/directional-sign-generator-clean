import { createProject, parseProject, projectFilename, readLibrary, saveLibraryProject, removeLibraryProject } from "../lib/signProject.js";
import { readEditorAssets, buildStandaloneHTML } from "../lib/standaloneProject.js";
import { downloadTextFile } from "../lib/exportDXF.js";

function newId() {
  return globalThis.crypto?.randomUUID?.() || "sign-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

export function initProjectManager(root, {getState, replaceState, newSign, initialName, offline = false}) {
  if (!root) return null;
  const $ = id => root.querySelector("#" + id);
  const name = $("project-name"), select = $("saved-signs"), status = $("project-status");
  const fileInput = $("project-file"), standaloneButton = $("export-standalone");
  const saveButton = $("save-sign"), downloadButton = $("download-project");
  let currentId = null, dirty = false;
  const cached=new Map();
  const typeOf=s=>s?.signType==="travel"?"travel":"directional";
  let active=typeOf(getState()?.settings);
  function switchType(type){
    if(type===active)return;
    cached.set(active,{currentId,dirty,name:name.value,selection:select.value,message:status.textContent,error:status.dataset.error});
    const target=cached.get(type);
    cached.delete(type);
    active=type;
    currentId=target?.currentId??null;
    dirty=target?.dirty??false;
    name.value=target?.name??(type==="travel"?"Travel Services":"Untitled sign");
    select.value=target?.selection??"";
    $("load-saved-sign").disabled=!select.value;
    $("delete-saved-sign").disabled=!select.value;
    message(target?.message??"",target?.error==="true");
  }
  name.value = initialName || "Untitled sign";

  function message(text, error = false) {
    status.textContent = text;
    status.dataset.error = error ? "true" : "false";
  }
  function markChanged() {
    if (!dirty) message("Unsaved changes");
    dirty = true;
  }
  function mayReplace() {
    return !dirty || window.confirm("This sign has unsaved changes. Continue without saving?");
  }
  function snapshot(newName = name.value) {
    const {settings, destinations} = getState();
    return createProject(newName, settings, destinations);
  }
  function refreshLibrary() {
    if (offline) return;
    const selection = currentId || select.value;
    const entries = readLibrary(window.localStorage);
    select.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = entries.length ? "Select a saved sign" : "No saved signs yet";
    select.append(placeholder);
    for (const entry of entries.sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))) {
      const option = document.createElement("option");
      option.value = entry.id;
      option.textContent = (entry.project.settings.signType==="travel"?"Travel Services · ":"")+entry.project.name + (entry.updatedAt ? " · " + new Date(entry.updatedAt).toLocaleString() : "");
      select.append(option);
    }
    select.value = entries.some(e => e.id === selection) ? selection : "";
    $("load-saved-sign").disabled = !select.value;
    $("delete-saved-sign").disabled = !select.value;
  }
  function showFailure(error) {
    message(error?.message || "The project operation failed.", true);
  }
  function run(action) {
    try { action(); } catch (error) { showFailure(error); }
  }
  function downloadProject(project) {
    downloadTextFile(projectFilename(project.name), JSON.stringify(project, null, 2), "application/json");
    name.value = project.name;
    dirty = false;
    message("Editable project JSON downloaded.");
  }
  function save(project, asNew = false) {
    if (offline) {
      downloadProject(project);
      return;
    }
    const id = asNew || !currentId ? newId() : currentId;
    saveLibraryProject(window.localStorage, project, id);
    currentId = id;
    name.value = project.name;
    dirty = false;
    refreshLibrary();
    message("Saved on this device: " + project.name);
  }
  function load(project, id = null) {
    const type=typeOf(project.settings);
    if(type===active){if(!mayReplace())return;}
    else if(cached.get(type)?.dirty&&!window.confirm("Replace unsaved changes in the other sign of this type?"))return;
    switchType(type);
    replaceState(project);
    currentId = id;
    name.value = project.name;
    dirty = false;
    if (!offline) select.value = id || "";
    $("load-saved-sign").disabled = !select.value;
    $("delete-saved-sign").disabled = !select.value;
    message("Loaded: " + project.name);
  }

  if (offline) {
    $("project-library").hidden = true;
    downloadButton.hidden = true;
    saveButton.textContent = "Save Sign (JSON)";
    $("project-storage-note").textContent = "Offline editor. Save a JSON file or export a new standalone HTML file to keep your changes.";
    message("Standalone sign loaded");
  } else {
    run(refreshLibrary);
  }
  name.addEventListener("input", markChanged);
  $("new-sign").addEventListener("click", () => {
    if (!mayReplace()) return;
    newSign();
    currentId = null;
    name.value = "Untitled sign";
    dirty = false;
    select.value = "";
    $("load-saved-sign").disabled = true;
    $("delete-saved-sign").disabled = true;
    message("New sign");
  });
  saveButton.addEventListener("click", () => run(() => save(snapshot())));
  $("save-sign-as").addEventListener("click", () => run(() => {
    const proposed = window.prompt("Name of the new sign", (name.value.trim() || "Untitled sign") + " copy");
    if (proposed?.trim()) save(snapshot(proposed), true);
  }));
  downloadButton.addEventListener("click", () => run(() => downloadProject(snapshot())));
  $("load-project").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("The project file exceeds 5 MB.");
      load(parseProject(await file.text()));
    } catch (error) { showFailure(error); }
  });
  select.addEventListener("change", () => {
    $("load-saved-sign").disabled = !select.value;
    $("delete-saved-sign").disabled = !select.value;
  });
  $("load-saved-sign").addEventListener("click", () => run(() => {
    const entry = readLibrary(window.localStorage).find(entry => entry.id === select.value);
    if (!entry) throw new Error("That saved sign is no longer available.");
    load(entry.project, entry.id);
  }));
  $("delete-saved-sign").addEventListener("click", () => run(() => {
    const entry = readLibrary(window.localStorage).find(entry => entry.id === select.value);
    if (!entry || !window.confirm("Delete the saved copy of " + entry.project.name + "?")) return;
    removeLibraryProject(window.localStorage, entry.id);
    for(const draft of cached.values())if(draft.currentId===entry.id){
      draft.currentId=null;draft.dirty=true;draft.selection="";draft.message="Saved copy deleted. Unsaved changes";
    }
    if (currentId === entry.id) {
      currentId = null;
      dirty = true;
    }
    refreshLibrary();
    message("Saved copy deleted. The open sign is unchanged.");
  }));
  standaloneButton.addEventListener("click", async () => {
    standaloneButton.disabled = true;
    try {
      const project = snapshot();
      const assets = await readEditorAssets(document);
      const html = buildStandaloneHTML(assets, project);
      downloadTextFile(projectFilename(project.name, "html"), html, "text/html;charset=utf-8");
      // Do not mark further edits made during the async export as saved.
      if (JSON.stringify(snapshot()) === JSON.stringify(project)) dirty = false;
      message("Standalone editable HTML downloaded.");
    } catch (error) { showFailure(error); }
    finally { standaloneButton.disabled = false; }
  });
  window.addEventListener("beforeunload", event => {
    if (dirty||[...cached.values()].some(d=>d.dirty)) { event.preventDefault(); event.returnValue = ""; }
  });
  if (!offline) window.addEventListener("storage", event => {
    // Other tabs may change the library; the open sign is never replaced.
    if (event.key === "directional-sign-generator:projects:v1") run(refreshLibrary);
  });
  return {markChanged,switchType};
}
