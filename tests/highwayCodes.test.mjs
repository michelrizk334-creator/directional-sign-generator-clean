import test from "node:test";
import assert from "node:assert/strict";
import { renderInputs } from "../js/components/renderInputs.js";
import { defaultSettings, sampleDestinations } from "../js/data/sampleSign.js";
import { createProject, parseProject } from "../js/lib/signProject.js";

test("the highway selector offers only Kuwait Code and updates the settings", () => {
  let change, patch;
  const root = {
    querySelector: id => ({ addEventListener(type, fn) {
      if (id === "#highway-code" && type === "change") change = fn;
    } }),
    querySelectorAll: () => []
  };
  renderInputs(root, { settings: defaultSettings, destinations: sampleDestinations },
    { updateSettings: value => { patch = value; } });
  const options = root.innerHTML.split('<select id="highway-code">')[1].split("</select>")[0];
  assert.equal(options.trim(), '<option value="kuwait" selected>Kuwait Code</option>');
  change({ target: { value: "kuwait" } });
  assert.deepEqual(patch, { highwayCode: "kuwait" });
});

test("legacy projects use Kuwait and unsupported codes fail explicitly", () => {
  const project = createProject("Test", defaultSettings, sampleDestinations);
  assert.equal(project.settings.highwayCode, "kuwait");
  delete project.settings.highwayCode;
  assert.equal(parseProject(JSON.stringify(project)).settings.highwayCode, "kuwait");
  project.settings.highwayCode = "unknown";
  assert.throws(() => parseProject(JSON.stringify(project)), /Unsupported highway code/);
});
