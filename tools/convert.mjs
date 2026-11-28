// Convertit les pages de la maquette (format x-dc, dossier tools/src) en pages Astro.
// Relancer avec `npm run convert` après avoir recopié une nouvelle version de la maquette dans tools/src.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "tools", "src");
const OUT_PAGES = path.join(ROOT, "src", "pages");
const OUT_COMP = path.join(ROOT, "src", "components", "gen");
const blobs = JSON.parse(fs.readFileSync(path.join(ROOT, "tools", "blobs.json"), "utf8").replace(/^﻿/, ""));

// fichier de la maquette -> adresse sur le site
export const ROUTES = {
  Main: "/",
  Modules: "/aplomb/modules/",
  FamilleDevis: "/aplomb/logiciel-devis-btp/",
  FamilleFacturation: "/aplomb/logiciel-facturation-btp/",
  FamilleChantier: "/aplomb/logiciel-suivi-chantier/",
  FamilleReputation: "/aplomb/avis-google-artisan/",
  FamilleSAV: "/aplomb/pv-reception-travaux/",
  FamilleAdministratif: "/aplomb/gestion-administrative-btp/",
  Receptionniste: "/receptionniste-ia/",
  SurMesure: "/aplomb/sur-mesure/",
  APropos: "/a-propos/",
  Contact: "/contact/",
  FAQ: "/faq/",
  MentionsLegales: "/mentions-legales/",
  Confidentialite: "/confidentialite/",
};
const COMPONENTS = ["CtaBanner", "Footer", "Famille", "Scene"]; // convertis en composants
const HANDWRITTEN = ["Header"]; // écrits à la main dans src/components
// conditions affichées/masquées par le script de la page (recherche) au lieu d'être tranchées au build
const CLIENT_IF = { Modules: ["noSearch", "searching", "empty"], FAQ: ["empty"] };

const read = (f) => fs.readFileSync(path.join(SRC, f), "utf8");

function linkify(html) {
  html = html.replace(/(["'])([A-Za-z]+)\.dc\.html(#[^"']*)?\1/g, (m, q, name, hash) => {
    if (!(name in ROUTES)) return m;
    return q + ROUTES[name] + (hash || "") + q;
  });
  html = html.replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => {
    if (!blobs[id]) throw new Error("image inconnue : " + id);
    return blobs[id];
  });
  // pas de page Visibilité locale sur le nouveau site
  html = html.replace(/\s*<a href="https:\/\/vivopartner\.com\/visibilite-locale\/">[^<]*<\/a>/g, "");
  // les boutons des formulaires envoient vraiment le formulaire sur le site
  html = html.replace(/<button type="button" class="btn btn-or cb-send">/g, '<button type="submit" class="btn btn-or cb-send">');
  return html;
}

function exprOf(raw, scope) {
  const e = raw.trim();
  if (/^(true|false|null|undefined|-?\d+(\.\d+)?)$/.test(e)) return e;
  const root = (e.match(/^([A-Za-z_$][\w$]*)/) || [])[1];
  if (root && scope.includes(root)) return e;
  return "v." + e;
}

function convertAttrs(attrs, scope) {
  // attrs : texte entre le nom de balise et '>'
  const out = [];
  const re = /([^\s=\/>]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+))?/g;
  let m;
  while ((m = re.exec(attrs))) {
    const name = m[1];
    const val = m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : m[2];
    if (/^hint-/.test(name)) continue;
    if (val === undefined) { out.push(name); continue; }
    if (val.includes("{{")) {
      if (/^on[A-Z]/.test(name)) continue; // gestionnaires d'événements : remplacés par les scripts de page
      const single = val.match(/^\s*\{\{([^}]*)\}\}\s*$/);
      if (single) out.push(`${name}={${exprOf(single[1], scope)}}`);
      else {
        const tpl = val.replace(/`/g, "\\`").replace(/\{\{([^}]*)\}\}/g, (_, x) => "${" + exprOf(x, scope) + "}");
        out.push(`${name}={\`${tpl}\`}`);
      }
    } else out.push(`${name}="${val}"`);
  }
  return out.join(" ");
}

function convertMarkup(html, file, used) {
  const clientIf = CLIENT_IF[file] || [];
  let out = "";
  const stack = []; // { kind, scopeAdd }
  let scope = [];
  const tagRe = /<!--[\s\S]*?-->|<(\/?)([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let last = 0, m;
  const text = (t) => t.replace(/\{\{([^}]*)\}\}/g, (_, x) => "{" + exprOf(x, scope) + "}");
  while ((m = tagRe.exec(html))) {
    out += text(html.slice(last, m.index));
    last = tagRe.lastIndex;
    const whole = m[0];
    if (whole.startsWith("<!--")) { out += whole; continue; }
    const closing = m[1] === "/";
    const tag = m[2];
    let attrs = m[3] || "";
    const selfClose = /\/\s*$/.test(attrs);
    if (selfClose) attrs = attrs.replace(/\/\s*$/, "");
    if (tag === "sc-for") {
      if (closing) { const s = stack.pop(); scope = s.prevScope; out += "</Fragment>))}"; continue; }
      const list = attrs.match(/list\s*=\s*"\{\{([^}]*)\}\}"/)[1];
      const as = attrs.match(/as\s*=\s*"([^"]+)"/)[1];
      const listExpr = exprOf(list, scope);
      stack.push({ prevScope: scope });
      scope = scope.concat([as]);
      out += `{(${listExpr} || []).map((${as}) => (<Fragment>`;
      continue;
    }
    if (tag === "sc-if") {
      if (closing) { const s = stack.pop(); out += s.client ? "</div>" : "</Fragment>)}"; continue; }
      const cond = attrs.match(/value\s*=\s*"\{\{([^}]*)\}\}"/)[1].trim();
      if (clientIf.includes(cond)) {
        stack.push({ client: true, prevScope: scope });
        out += `<div class="if-wrap" data-if="${cond}" hidden={!(${exprOf(cond, scope)})}>`;
      } else {
        stack.push({ client: false, prevScope: scope });
        out += `{(${exprOf(cond, scope)}) && (<Fragment>`;
      }
      continue;
    }
    if (tag === "dc-import") {
      if (closing) continue;
      const name = attrs.match(/name\s*=\s*"([^"]+)"/)[1];
      used.add(name);
      const rest = convertAttrs(attrs.replace(/name\s*=\s*"[^"]+"/, ""), scope);
      out += `<${name}${rest ? " " + rest : ""} />`;
      continue;
    }
    if (closing) { out += `</${tag}>`; continue; }
    const conv = convertAttrs(attrs, scope);
    out += `<${tag}${conv ? " " + conv : ""}${selfClose ? " /" : ""}>`;
  }
  out += text(html.slice(last));
  if (stack.length) throw new Error(file + " : balise sc-for/sc-if non fermée");
  return out;
}

function parse(file) {
  const src = linkify(read(file + ".dc.html"));
  const body = src.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1].replace(/<helmet>[\s\S]*?<\/helmet>/, "").trim();
  const sm = src.match(/<script type="text\/x-dc"[^>]*data-props='([^']*)'[^>]*>([\s\S]*?)<\/script>/);
  const propsDecl = sm ? JSON.parse(sm[1]) : {};
  const code = sm ? sm[2].trim() : "class Component extends DCLogic { renderVals() { return {}; } }";
  const defaults = {};
  for (const [k, d] of Object.entries(propsDecl)) if (!k.startsWith("$") && d && "default" in d) defaults[k] = d.default;
  const title = (src.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
  return { body, code, defaults, title };
}

// script client : reprend componentDidMount quand il ne dépend pas de l'état du composant.
// Les animations sont rassemblées dans src/scripts/mounts.gen.js (aucun script écrit dans les pages :
// la politique de sécurité du site, dans vercel.json, n'autorise que les scripts en fichier).
const mounts = [];
function mountScript(code, name) {
  const fn = mountBody(code);
  if (fn) mounts.push(`  // ${name}\n  function () {${fn}}`);
  return "";
}
function mountBody(code) {
  const i = code.indexOf("componentDidMount()");
  if (i < 0) return "";
  let j = code.indexOf("{", i), depth = 0, k = j;
  for (; k < code.length; k++) { if (code[k] === "{") depth++; else if (code[k] === "}") { depth--; if (!depth) break; } }
  const fn = code.slice(j + 1, k);
  if (fn.includes("setState")) return "";
  return fn;
}

function frontmatter({ code, defaults }, used, importBase, extra = "") {
  const imports = [...used].map((n) => {
    const p = HANDWRITTEN.includes(n) ? `${importBase}components/${n}.astro` : `${importBase}components/gen/${n}.astro`;
    return `import ${n} from "${p}";`;
  });
  return `---
// Fichier généré par tools/convert.mjs depuis la maquette : ne pas modifier à la main.
${imports.join("\n")}${extra}
const __props = { ...${JSON.stringify(defaults)}, ...Astro.props };
class DCLogic { constructor(p) { this.props = p; this.state = {}; } setState() {} }
${code}
const v = new Component(__props).renderVals() || {};
---
`;
}

fs.mkdirSync(OUT_COMP, { recursive: true });
for (const c of COMPONENTS) {
  const p = parse(c);
  const used = new Set();
  const markup = convertMarkup(p.body, c, used);
  fs.writeFileSync(path.join(OUT_COMP, c + ".astro"), frontmatter(p, used, "../../") + markup + "\n" + mountScript(p.code, c));
}

const pagesMeta = {};
for (const [file, route] of Object.entries(ROUTES)) {
  const p = parse(file);
  const used = new Set();
  // zone principale de la page (repère <main> pour l'accessibilité et le SEO)
  const markup = convertMarkup(p.body, file, used)
    .replace(/(<Header [^>]*\/>)/, "$1\n<main>")
    .replace(/(\n?<Footer[^>]*\/>)/, "\n</main>$1");
  const depth = route.split("/").filter(Boolean).length;
  const outFile = route === "/" ? path.join(OUT_PAGES, "index.astro") : path.join(OUT_PAGES, ...route.split("/").filter(Boolean), "index.astro");
  const base = "../".repeat(depth + 1);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const fm = frontmatter(p, used, base, `\nimport Base from "${base}layouts/Base.astro";`);
  fs.writeFileSync(outFile, fm + `<Base route="${route}" page="${file}">\n${markup}\n${mountScript(p.code, file)}</Base>\n`);
  pagesMeta[route] = { file, title: p.title };
}
fs.writeFileSync(
  path.join(ROOT, "src", "scripts", "mounts.gen.js"),
  "// Généré par tools/convert.mjs : animations reprises de la maquette (componentDidMount).\nexport const mounts = [\n" + mounts.join(",\n") + "\n];\n"
);
fs.mkdirSync(path.join(ROOT, "src", "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src", "data", "pages.json"), JSON.stringify(pagesMeta, null, 2));

// balises <head> de chaque page, reprises du kit SEO (seo/head-par-page.html)
const kit = fs.readFileSync(path.join(ROOT, "tools", "head-par-page.html"), "utf8").replace(/\r\n/g, "\n");
const heads = {};
const parts = kit.split(/<!-- =+ /).slice(1);
for (const part of parts) {
  const head = part.match(/^([^\n]*?) =+ -->\n/);
  if (!head) continue;
  const label = head[1];
  let html = part.slice(head[0].length).replace(/<!--[\s\S]*?-->\n?/g, "").trim();
  const r = label.match(/· (\/[^\s]*)/);
  // polices hébergées sur le site : plus besoin de se connecter à Google Fonts
  html = html.replace(/^<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>\n?/gm, "");
  if (label.startsWith("COMMUN")) { heads.common = html; continue; }
  if (!r) continue;
  let route = r[1] === "/aplomb/" ? "/" : r[1];
  // l'accueil d'Aplomb devient la page d'accueil du site
  html = html.replace(/https:\/\/vivopartner\.com\/aplomb\/"/g, 'https://vivopartner.com/"');
  heads[route] = html;
}
for (const r of Object.values(ROUTES)) if (!heads[r]) console.warn("Pas de balises SEO pour", r);
fs.writeFileSync(path.join(ROOT, "src", "data", "heads.json"), JSON.stringify(heads, null, 2));
console.log("Pages converties :", Object.keys(pagesMeta).length, "· composants :", COMPONENTS.length);
