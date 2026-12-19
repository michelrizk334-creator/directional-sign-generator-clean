import { normalizeProject } from "./signProject.js";

// A standalone export packages the app's own trusted static assets. The
// imported project is data only; it is never interpreted as code or markup.
const ENTRY = "js/app.js";
const MODULE_IMPORT = /^(\s*import\s+[^;\r\n]+?\s+from\s+)(["'])(\.{1,2}\/[^"'\r\n]+)\2(?=\s*;)/gm;

function dependencies(source) {
  return [...source.matchAll(MODULE_IMPORT)].map(match => match[3]);
}

function resolveModule(path, specifier) {
  const resolved = new URL(specifier, "https://sign.invalid/" + path);
  if (resolved.origin !== "https://sign.invalid" || !resolved.pathname.startsWith("/js/") || !resolved.pathname.endsWith(".js")) {
    throw new Error("Unexpected dependency in standalone export.");
  }
  return resolved.pathname.slice(1);
}

async function getText(url) {
  const response = await fetch(url, {cache: "no-cache"});
  if (!response.ok) throw new Error("Could not download an editor asset. Try again while connected.");
  return response.text();
}

export async function readEditorAssets(doc = document) {
  const embedded = doc.getElementById("standalone-editor-assets");
  if (embedded) return JSON.parse(embedded.textContent);
  const base = new URL("./", doc.baseURI);
  const [html, css] = await Promise.all([
    getText(new URL("index.html", base)), getText(new URL("css/styles.css", base))
  ]);
  const modules = {};
  async function visit(path) {
    if (Object.hasOwn(modules, path)) return;
    const source = await getText(new URL(path, base));
    modules[path] = source;
    for (const specifier of dependencies(source)) await visit(resolveModule(path, specifier));
  }
  await visit(ENTRY);
  return {html, css, modules};
}

function dataModule(source) {
  const bytes = new TextEncoder().encode(source);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return "data:text/javascript;base64," + btoa(binary);
}

function scriptJSON(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function buildStandaloneHTML(assets, project) {
  const snapshot = normalizeProject(project);
  const cache = new Map();
  const visiting = new Set();
  function compile(path) {
    if (cache.has(path)) return cache.get(path);
    if (visiting.has(path)) throw new Error("Circular module dependency in standalone export.");
    const source = assets.modules[path];
    if (typeof source !== "string") throw new Error("Missing editor module: " + path);
    visiting.add(path);
    const rewritten = source.replace(MODULE_IMPORT, (_, prefix, quote, specifier) =>
      prefix + quote + compile(resolveModule(path, specifier)) + quote);
    const uri = dataModule(rewritten);
    visiting.delete(path);
    cache.set(path, uri);
    return uri;
  }
  const entry = compile(ENTRY);
  const stylesheet = '<link rel="stylesheet" href="./css/styles.css" />';
  const loader = '<script type="module" src="./js/app.js"></script>';
  if (!assets.html.includes(stylesheet) || !assets.html.includes(loader)) {
    throw new Error("The editor template could not be embedded.");
  }
  const replacement =
    '<script type="application/json" id="standalone-project">' + scriptJSON(snapshot) + '</script>\n' +
    '<script type="application/json" id="standalone-editor-assets">' + scriptJSON(assets) + '</script>\n' +
    '<script type="module">import "' + entry + '";</script>';
  return assets.html
    .replace(stylesheet, () => "<style>\n" + assets.css + "\n</style>")
    .replace(loader, () => replacement);
}

export function readEmbeddedProject(doc = document) {
  const element = doc.getElementById("standalone-project");
  return element ? normalizeProject(JSON.parse(element.textContent)) : null;
}
