// Comportements du site : menu mobile, accordéon et recherche des modules, recherche FAQ,
// calculateur de la page Réceptionniste et envoi des formulaires.

import "./motion.js";

const norm = (x) => String(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const plural = (n, one, many) => n + " " + (n > 1 ? many : one);

/* ---------- menu mobile ---------- */
const burger = document.querySelector(".hdr-burger");
const mnav = document.getElementById("hdr-mnav");
if (burger && mnav) {
  burger.addEventListener("click", () => {
    const open = mnav.hidden;
    mnav.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    burger.querySelector(".ic-open").hidden = open;
    burger.querySelector(".ic-close").hidden = !open;
  });
}

/* ---------- accordéon des modules ---------- */
document.querySelectorAll(".acc-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = btn.closest(".acc-item");
    const wasOpen = item.classList.contains("open");
    item.parentElement.querySelectorAll(".acc-item").forEach((it) => {
      it.classList.remove("open");
      it.querySelector(".acc-btn").setAttribute("aria-expanded", "false");
    });
    if (!wasOpen) {
      item.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
    }
  });
});

const setEmptyQuery = (wrap, q) => {
  if (!wrap) return;
  const walker = document.createTreeWalker(wrap, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.nodeValue.includes("«")) { n.nodeValue = n.nodeValue.replace(/«[^»]*»/, "« " + q + " »"); break; }
  }
};

/* ---------- recherche dans les modules ---------- */
const qMod = document.getElementById("q-mod");
if (qMod) {
  const ifs = (name) => document.querySelectorAll(`[data-if="${name}"]`);
  const run = () => {
    const raw = qMod.value.trim();
    const q = norm(raw);
    let total = 0;
    document.querySelectorAll(".fam-block").forEach((g) => {
      const label = g.getAttribute("aria-label") || "";
      let n = 0;
      g.querySelectorAll(".fam-item").forEach((it) => {
        const hit = !q || norm(it.textContent + " " + label).includes(q);
        it.hidden = !hit;
        if (hit) n++;
      });
      g.hidden = n === 0;
      total += n;
      const eb = g.querySelector(".eyebrow");
      if (eb) eb.textContent = eb.textContent.replace(/·.*$/, "· " + plural(n, "module", "modules"));
    });
    ifs("noSearch").forEach((w) => (w.hidden = !!q));
    ifs("searching").forEach((w) => {
      w.hidden = !q;
      const c = w.querySelector("[aria-live]");
      if (c) c.textContent = total === 0 ? "Aucun module trouvé" : plural(total, "module", "modules");
    });
    ifs("empty").forEach((w) => { w.hidden = !(q && total === 0); setEmptyQuery(w, raw); });
  };
  qMod.addEventListener("input", run);
  run();
}

/* ---------- recherche dans la FAQ ---------- */
const qFaq = document.getElementById("q-faq");
if (qFaq) {
  const count = document.querySelector(".faq-count");
  const run = () => {
    const raw = qFaq.value.trim();
    const q = norm(raw);
    let total = 0;
    document.querySelectorAll(".faq-group").forEach((g) => {
      let n = 0;
      g.querySelectorAll("details").forEach((d) => {
        const hit = !q || norm(d.textContent).includes(q);
        d.hidden = !hit;
        if (hit) n++;
      });
      g.hidden = n === 0;
      total += n;
    });
    if (count) count.textContent = q
      ? (total === 0 ? "Aucune question trouvée" : plural(total, "question trouvée", "questions trouvées"))
      : total + " questions, classées par thème";
    document.querySelectorAll('[data-if="empty"]').forEach((w) => { w.hidden = !(q && total === 0); setEmptyQuery(w, raw); });
  };
  qFaq.addEventListener("input", run);
}

/* ---------- calculateur (Réceptionniste IA) ---------- */
const rCalls = document.getElementById("r-calls");
if (rCalls) {
  const rRate = document.getElementById("r-rate");
  const rAvg = document.getElementById("r-avg");
  const nf = (n) => Math.round(n).toLocaleString("fr-FR");
  const out = (id) => document.querySelector(`output[for="${id}"]`);
  const calc = () => {
    const calls = +rCalls.value, rate = +rRate.value, avg = +rAvg.value;
    const jobs = (calls * 52 * rate) / 100;
    out("r-calls").textContent = calls;
    out("r-rate").textContent = rate + " %";
    out("r-avg").textContent = nf(avg) + " €";
    const big = document.querySelector(".calc-out .big-num");
    if (big) {
      big.textContent = nf(jobs * avg) + " €";
      const next = big.nextElementSibling;
      if (next) next.textContent = "soit environ " + nf(jobs) + " chantiers partis ailleurs.";
    }
  };
  [rCalls, rRate, rAvg].forEach((el) => el.addEventListener("input", calc));
}

/* ---------- animations reprises de la maquette (traits orange des étapes) ---------- */
import { mounts } from "./mounts.gen.js";
mounts.forEach((fn) => {
  try { fn.call({ props: {}, setState() {} }); } catch (e) { console.error(e); }
});

/* ---------- formulaires (diagnostic, contact, module sur mesure) ---------- */
// Envoyés à api/contact.js (fonction Vercel), qui transmet la demande par e-mail via Brevo.
// Aucun innerHTML : la politique de sécurité du site impose les « Trusted Types ».
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const k of kids) n.append(k);
  return n;
};
const phoneLink = () => el("a", { href: "tel:+33640202246" }, "06 40 20 22 46");
const serviceFor = (p) =>
  p.startsWith("/receptionniste-ia") ? "Réceptionniste IA" : p.startsWith("/aplomb/sur-mesure") ? "Module sur mesure" : "Aplomb";

document.querySelectorAll("form.cb-form").forEach((form) => {
  // champ piège invisible : les robots le remplissent, pas les humains
  form.append(
    el("label", { class: "cb-hp", "aria-hidden": "true" }, "Site web ",
      el("input", { type: "text", name: "site_web", tabindex: "-1", autocomplete: "off" }))
  );

  const btn = form.querySelector(".cb-send");
  const status = el("p", { class: "cb-status", role: "status" });
  btn.insertAdjacentElement("afterend", status);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const f = Object.fromEntries(new FormData(form).entries());
    const titre = (document.getElementById(form.getAttribute("aria-labelledby")) || {}).textContent || "";
    const message = [
      titre && "Formulaire : " + titre.trim() + " (" + location.pathname + ")",
      f.commentaire,
      f.besoin && "Module souhaité : " + f.besoin,
      f.aujourdhui && "Aujourd’hui : " + f.aujourdhui,
    ].filter(Boolean).join("\n\n");
    const data = {
      nom: [f.prenom, f.nom].filter(Boolean).join(" "),
      entreprise: f.entreprise || "",
      metier: f.metier || "",
      tel: f.telephone || "",
      email: f.email || "",
      message,
      service: serviceFor(location.pathname),
      site_web: f.site_web || "",
    };
    btn.disabled = true;
    status.className = "cb-status";
    status.textContent = "Envoi en cours…";
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        const msg = json.errors ? Object.values(json.errors).join(" ") : "";
        throw new Error(msg);
      }
      form.replaceChildren(
        el("div", { class: "cb-done", role: "status" },
          el("strong", {}, "Merci, c’est bien reçu !"),
          el("p", {}, "Nous vous rappelons très vite pour convenir d’un moment. En cas d’urgence : ", phoneLink(), "."))
      );
    } catch (err) {
      btn.disabled = false;
      status.className = "cb-status is-err";
      status.replaceChildren(
        (err.message ? err.message + " " : "L’envoi n’a pas fonctionné. ") + "Réessayez, ou appelez-nous au ",
        phoneLink(), "."
      );
    }
  });
});
