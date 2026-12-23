export function renderOutput(root, layout, model) {
  root.innerHTML = `
    <div class="panel-heading">
      <p class="eyebrow">Calculated output</p>
      <h2>Generated dimensions</h2>
    </div>
    <div class="output-grid">
      <div class="metric">
        <span>Width (excl. rim)</span>
        <strong>${layout.widthMM} mm</strong>
      </div>
      <div class="metric">
        <span>Height (excl. rim)</span>
        <strong>${layout.heightMM} mm</strong>
      </div>
      <div class="metric">
        <span>Thickness</span>
        <strong>${model.depthMM} mm</strong>
      </div>
      <div class="metric">
        <span>Elements</span>
        <strong>${model.elementCount}</strong>
      </div>
    </div>
    ${layout.warnings?.length ? `<p role="status" style="color:#8a5411;font-size:13px;line-height:1.5">${layout.warnings.map(w=>String(w).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")).join("<br>")}</p>` : ""}
  `;
}
