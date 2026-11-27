// Vérifie que chaque lien interne et chaque image du site construit (dist/) existe.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const files = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (p.endsWith(".html")) files.push(p);
});
walk(DIST);
const exists = (u) => {
  const clean = decodeURI(u.split("#")[0].split("?")[0]);
  if (!clean) return true;
  const p = path.join(DIST, clean);
  return fs.existsSync(p) && (fs.statSync(p).isFile() || fs.existsSync(path.join(p, "index.html")));
};
let bad = 0;
for (const f of files) {
  const html = fs.readFileSync(f, "utf8");
  const page = "/" + path.relative(DIST, f).replace(/\\/g, "/").replace(/index\.html$/, "");
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"|\scontent="(\/[^"]*|https:\/\/vivopartner\.com\/[^"]*)"/g)) {
    m[1] = m[1] ?? m[2];
    let u = m[1];
    if (u.startsWith("https://vivopartner.com/")) u = u.slice("https://vivopartner.com".length);
    if (u.startsWith("#")) { if (u.length > 1 && !ids.has(u.slice(1))) { bad++; console.log(page, "ancre absente", u); } continue; }
    if (!u.startsWith("/") || u.startsWith("//")) continue;
    if (!exists(u)) { bad++; console.log(page, "introuvable", u); }
  }
}
console.log(files.length, "pages vérifiées,", bad, "problème(s)");
