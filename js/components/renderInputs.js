import { typeSelector, renderTravel } from "./travelInputs.js";
import { services } from "../data/serviceCatalog.js";
import { serviceStyles } from "../lib/serviceSymbols.js";
import { cardinals } from "../lib/kuwaitCardinals.js";
import { SIGN_SPACING_RULES_X } from "../data/letteringRules.js";
import { HIGHWAY_CODES, getHighwayCode } from "../data/highwayCodes.js";
import { arrowPreviewSVG } from "./renderArrowPreview.js";

function serviceRows(rows){
  return rows.map(({code,color},i)=>`
    <div style="display:flex;align-items:end;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <label style="flex:2 1 165px;min-width:0">Service Symbols
        <select data-service="code" data-row="${i}">
          <option value="">None</option>
          ${services.filter(s=>s.code==="519"||s.code===code).map(s=>`<option value="${s.code}" ${code===s.code?"selected":""}>${s.code} – ${s.name}</option>`).join("")}
        </select>
      </label>
      <label style="flex:1 1 110px;min-width:0">Symbol Colour
        <select data-service="color" data-row="${i}">
          <option value="blue">Blue</option>
          <option value="green" ${color==="green"?"selected":""}>Green</option>
        </select>
      </label>
      ${rows.length>1||code?`<button type="button" class="danger-button" data-remove-service="${i}" aria-label="Remove service symbol ${i+1}">Remove</button>`:""}
    </div>`).join("")+
    '<button type="button" class="secondary-button" data-add-service>+ Add Symbol</button>';
}

function initialRows(d){
  const rows=serviceStyles(d).map(style=>({code:style.slice(0,3),color:style.slice(4)}));
  return rows.length?rows:[{code:"",color:"blue"}];
}

function bindServices(panel,d,handlers){
  const rows=initialRows(d);
  const save=()=>handlers.updateDestination(Number(panel.dataset.services),"services",
    rows.filter(r=>r.code).map(r=>r.code+"-"+r.color));
  function redraw(i){
    panel.innerHTML=serviceRows(rows);
    panel.querySelectorAll('[data-service="code"]')[i]?.focus();
  }
  panel.addEventListener("change",({target})=>{
    const {service,row}=target.dataset;
    if(service!=="code"&&service!=="color")return;
    rows[row][service]=target.value;
    save();
    if(service==="code")redraw(0);
  });
  panel.addEventListener("click",({target})=>{
    if(target.hasAttribute("data-add-service")){
      const empty=rows.findIndex(r=>!r.code);
      if(empty>=0){redraw(empty);return;}
      rows.push({code:"",color:"blue"});
      redraw(rows.length-1);
    }else if(target.hasAttribute("data-remove-service")){
      const i=Number(target.dataset.removeService);
      rows.splice(i,1);
      if(!rows.length)rows.push({code:"",color:"blue"});
      save();
      redraw(Math.min(i,rows.length-1));
    }
  });
}

function destinationCard(destination, index, arrows) {
  const showArrow = destination.showArrow !== "no";
  const options = arrows
    .map((arrow) => `<option value="${arrow.code}" ${arrow.code === destination.arrowCode ? "selected" : ""}>${arrow.code} - ${arrow.name}</option>`)
    .join("");

  return `
    <article class="destination-card" data-index="${index}">
      <div class="destination-card-header">
        <h3>Destination ${index + 1}</h3>
        <button class="danger-button" type="button" data-action="remove-destination" data-index="${index}">Remove</button>
      </div>
      <div class="destination-grid">
        <label>
          Arabic destination
          <input data-field="arabic" data-index="${index}" value="${escapeAttribute(destination.arabic)}" placeholder="مثال: مدينة الكويت" />
        </label>
        <label>
          English destination
          <input data-field="english" data-index="${index}" value="${escapeAttribute(destination.english)}" placeholder="Example: Kuwait City" />
        </label>
        <div data-services="${index}" style="grid-column:1/-1;min-width:0">${serviceRows(initialRows(destination))}</div>
        <label>
          Direction marker
          <select data-field="cardinal" data-index="${index}">
            <option value="none">None</option>
            ${cardinals.map(c=>`<option value="${c.key}" ${destination.cardinal===c.key?"selected":""}>${c.id} – ${c.name} / ${c.ar} – ${c.color}</option>`).join("")}
          </select>
        </label>
        <label>
          Route marker
          <select data-field="routeStyle" data-index="${index}">
            <option value="standard">Standard rectangle</option>
            <option value="512" ${destination.routeStyle === "512" ? "selected" : ""}>512 – Kuwait route shield</option>
            <option value="513A-blue" ${destination.routeStyle === "513A-blue" ? "selected" : ""}>513A – Blue on white</option>
            <option value="513B-blue" ${destination.routeStyle === "513B-blue" ? "selected" : ""}>513B – Blue on white (3 digits)</option>
            <option value="514-blue" ${destination.routeStyle === "514-blue" ? "selected" : ""}>514 – Blue on white (1 digit)</option>
            <option value="513A-green" ${destination.routeStyle === "513A-green" ? "selected" : ""}>513A – Green on white</option>
            <option value="513B-green" ${destination.routeStyle === "513B-green" ? "selected" : ""}>513B – Green on white (3 digits)</option>
            <option value="514-green" ${destination.routeStyle === "514-green" ? "selected" : ""}>514 – Green on white (1 digit)</option>
          </select>
        </label>
        <label>
          Route number and letters
          <input data-field="routeNumber" data-index="${index}" value="${escapeAttribute(destination.routeNumber)}" placeholder="Optional, e.g. 40 or A12" />
        </label>
        <label>
          Text position
          <select data-field="textSide" data-index="${index}">
            <option value="left" ${destination.textSide === "left" ? "selected" : ""}>Left</option>
            <option value="right" ${destination.textSide !== "left" ? "selected" : ""}>Right</option>
          </select>
        </label>
        <label>
          Show arrow
          <select data-field="showArrow" data-index="${index}">
            <option value="yes" ${showArrow ? "selected" : ""}>Yes</option>
            <option value="no" ${!showArrow ? "selected" : ""}>No</option>
          </select>
        </label>
        <div class="arrow-select-row" style="${showArrow ? "" : "display:none"}">
          <label>
            Arrow code
            <select data-field="arrowCode" data-index="${index}" ${showArrow ? "" : "disabled"}>
              ${options}
            </select>
          </label>
          <div class="arrow-preview-box">${arrowPreviewSVG(destination.arrowCode)}</div>
          <label class="arrow-increase-field">
            Increase factor
            <input data-field="arrowIncreaseFactor" data-index="${index}" type="number" min="1" step="any" value="${escapeAttribute(destination.arrowIncreaseFactor ?? 1)}" ${showArrow ? "" : "disabled"} />
            <small>1 = original arrow size</small>
          </label>
        </div>
      </div>
    </article>
  `;
}

function escapeAttribute(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderInputs(root, state, handlers) {
  if(state.settings.signType==="travel")return renderTravel(root,state,handlers);
  const code = getHighwayCode(state.settings.highwayCode);
  root.innerHTML = `
    <div class="panel-heading">
      <p class="eyebrow">Input</p>
      <h2>Sign content</h2>
      <p>Enter the content inside the sign. Final sign width and height are generated automatically.</p>
    </div>

    <div class="settings-grid">
      <label style="grid-column: 1 / -1">
        <span style="font-size: 1.25rem; font-weight: 700">Highway code</span>
        <select id="highway-code">
          ${HIGHWAY_CODES.map(c => `<option value="${c.id}"${c.id === code.id ? " selected" : ""}>${c.label}</option>`).join("")}
        </select>
      </label>
      ${typeSelector(false)}
      <label>
        x height (mm)
        <input id="x-height" type="number" min="1" value="${state.settings.xHeightMM}" />
      </label>
      <label>
        Layout type
        <select id="layout-type">
          <option value="4-10" ${state.settings.layoutType === "4-10" ? "selected" : ""}>4-10 Stack-Up</option>
          <option value="4-11" ${state.settings.layoutType === "4-11" ? "selected" : ""}>4-11 Overhead</option>
          <option value="4-12" ${state.settings.layoutType === "4-12" ? "selected" : ""}>4-12 Chevron</option>
        </select>
      </label>
      <label>
        Sign colour
        <select id="sign-color">
          <option value="green" ${state.settings.signColor !== "blue" ? "selected" : ""}>Green</option>
          <option value="blue" ${state.settings.signColor === "blue" ? "selected" : ""}>Blue</option>
        </select>
      </label>
      <label>
        Spacing between Arrows and City Name (x)
        <input id="arrow-city-spacing" type="number" min="0" step="any" value="${state.settings.arrowCitySpacingX ?? SIGN_SPACING_RULES_X.textOrNumeralToArrowLogoCardinal}" />
      </label>
      <label>
        Panel thickness (x)
        <input id="board-thickness" type="number" min="0" step="0.05" value="${state.settings.boardThicknessX}" />
      </label>
      <label>
        Letter extrusion from panel (x)
        <input id="raised-depth" type="number" min="0" step="0.01" value="${state.settings.raisedDepthX}" />
      </label>
      <label>
        Arrow / symbol extrusion from panel (x)
        <input id="shape-depth" type="number" min="0" step="any" value="${state.settings.shapeDepthX ?? state.settings.raisedDepthX}" />
      </label>
      <label>
        White border extrusion from panel (x)
        <input id="border-depth" type="number" min="0" step="any" value="${state.settings.borderDepthX ?? state.settings.raisedDepthX}" />
      </label>
    </div>

    <div class="destination-list">
      ${state.destinations.map((d, i) => destinationCard(d, i, code.arrows)).join("")}
      <p style="margin:0;color:var(--muted);font-size:12px;line-height:1.4">To share one arrow, choose Yes for the first destination and No for the following destinations on the same text side.</p>
    </div>

    <button class="primary-button" id="add-destination" type="button">Add destination</button>
  `;

  root.querySelector("#sign-type")?.addEventListener("change",e=>handlers.switchType(e.target.value));
  root.querySelector("#highway-code").addEventListener("change", (event) => {
    handlers.updateSettings({ highwayCode: getHighwayCode(event.target.value).id });
  });
  root.querySelector("#x-height").addEventListener("input", (event) => {
    handlers.updateSettings({ xHeightMM: Number(event.target.value) });
  });
  root.querySelector("#layout-type").addEventListener("change", (event) => {
    handlers.updateSettings({ layoutType: event.target.value });
  });
  root.querySelector("#sign-color").addEventListener("change", (event) => {
    handlers.updateSettings({ signColor: event.target.value });
  });
  // Commit after the user finishes editing, so decimal values can be typed freely.
  root.querySelector("#arrow-city-spacing").addEventListener("change", (event) => {
    const raw = event.target.value;
    const value = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(value) && value >= 0) {
      handlers.updateSettings({ arrowCitySpacingX: value });
    } else {
      event.target.value = state.settings.arrowCitySpacingX ?? SIGN_SPACING_RULES_X.textOrNumeralToArrowLogoCardinal;
    }
  });
  root.querySelector("#board-thickness").addEventListener("input", (event) => {
    handlers.updateSettings({ boardThicknessX: Number(event.target.value) });
  });
  root.querySelector("#raised-depth").addEventListener("input", (event) => {
    handlers.updateSettings({ raisedDepthX: Number(event.target.value) });
  });
  for(const [id,field] of [["shape-depth","shapeDepthX"],["border-depth","borderDepthX"]]){
    root.querySelector("#"+id).addEventListener("change",event=>{
      const raw=event.target.value,value=Number(raw);
      if(raw.trim()!==""&&Number.isFinite(value)&&value>=0) handlers.updateSettings({[field]:value});
      else event.target.value=state.settings[field]??state.settings.raisedDepthX;
    });
  }
  root.querySelector("#add-destination").addEventListener("click", handlers.addDestination);

  root.querySelectorAll("[data-services]").forEach(panel=>bindServices(panel,state.destinations[Number(panel.dataset.services)],handlers));
  root.querySelectorAll("[data-field]").forEach((input) => {
    const update = (event) => {
      const target = event.target;
      handlers.updateDestination(Number(target.dataset.index), target.dataset.field, target.value);
    };
    if (input.dataset.field === "arrowCode") {
      input.addEventListener("change", (event) => {
        update(event);
        // Update only this arrow icon, not the destination form.
        const preview = event.target.closest(".destination-card")?.querySelector(".arrow-preview-box");
        if (preview) preview.innerHTML = arrowPreviewSVG(event.target.value);
      });
    } else if (input.dataset.field === "showArrow") {
      input.addEventListener("change", (event) => {
        update(event);
        const card = event.target.closest(".destination-card");
        const selector = card?.querySelector('[data-field="arrowCode"]');
        const factor = card?.querySelector('[data-field="arrowIncreaseFactor"]');
        const arrowRow = card?.querySelector(".arrow-select-row");
        const visible = event.target.value !== "no";
        if (selector) selector.disabled = !visible;
        if (factor) factor.disabled = !visible;
        if (arrowRow) arrowRow.style.display = visible ? "" : "none";
      });
    } else if (input.dataset.field === "arrowIncreaseFactor") {
      input.addEventListener("change", (event) => {
        const target=event.target, index=Number(target.dataset.index);
        const raw=target.value, value=Number(raw);
        if(raw.trim()!==""&&Number.isFinite(value)&&value>=1){
          handlers.updateDestination(index,"arrowIncreaseFactor",value);
        }else{
          target.value=state.destinations[index].arrowIncreaseFactor??1;
        }
      });
    } else if (input.dataset.field === "textSide" || input.dataset.field === "routeStyle" || input.dataset.field === "cardinal") {
      input.addEventListener("change", update);
    } else {
      input.addEventListener("input", update);
      input.addEventListener("change", update);
    }
  });

  root.querySelectorAll('[data-action="remove-destination"]').forEach((button) => {
    button.addEventListener("click", () => handlers.removeDestination(Number(button.dataset.index)));
  });
}
