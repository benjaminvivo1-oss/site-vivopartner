// Animations du site (voir src/styles/motion.css) : barre de lecture, en-tête compact,
// apparitions au défilement, chiffres qui défilent, léger relief du visuel d'accueil, halo sur les cartes.
// Rien ne s'anime quand le visiteur a demandé moins d'animations.

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- en-tête et barre de lecture ---------- */
const header = document.querySelector(".hdr-bar");
const bar = document.createElement("div");
bar.className = "scroll-progress";
bar.setAttribute("aria-hidden", "true");
document.body.append(bar);
const heroImg = document.querySelector(".hero-bg img");
let ticking = false;
let catchUp = () => {};
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (header) header.classList.toggle("is-scrolled", y > 12);
    // la photo du haut de page descend un peu moins vite que la page (effet de profondeur)
    catchUp();
    if (heroImg && !reduce && y < window.innerHeight * 1.2) heroImg.style.transform = `translateY(${y * 0.18}px) scale(1.04)`;
  });
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- apparitions au défilement ---------- */
// [sélecteur, variante] : les éléments d'un même parent apparaissent l'un après l'autre.
const GROUPS = [
  [".sec h2, .sec .eyebrow, .sec .lead, .fp-gain h2, .fp-gain .eyebrow, section > .wrap > h2, section > .wrap > .eyebrow", ""],
  [".mcard, .benefit, .fp-mod, .fp-gain-it, .fp-how li, .fp-prob li, .faq-group, .fam-block, .acc-item, .card.calc, .mod-new, .ch-more, .ef-band, .faq-help", ""],
  [".fp-cmp-col:nth-child(odd)", "rv-left"],
  [".fp-cmp-col:nth-child(even)", "rv-right"],
  [".fp-met li, .cities li, .fp-other, .ch-app", "rv-pop"],
  [".side-photo, .sm-photo, .photo-band, .wrap > div > img, section [style*='overflow: hidden'] > img", "rv-img"],
  [".faq > details, .legal-sec, .cb-form, .tr-founder, .proc-intro", ""],
];
// zones qui ont déjà leurs propres animations
const SKIP = ".hero, .fp-hero, .legal-hero, .faq-hero, .rc-wrap, .sm-wrap, .proc-steps, .hdr-bar, .ft, .hero-vis";

if (!reduce && "IntersectionObserver" in window) {
  const reveal = (el) => {
    if (el.classList.contains("is-in")) return;
    io.unobserve(el);
    el.classList.add("is-in");
    // une fois arrivé, on rend l'élément à ses effets de survol habituels
    const done = () => { el.classList.remove("rv", "is-in", "rv-left", "rv-right", "rv-pop", "rv-img"); el.style.removeProperty("--rv-d"); };
    el.addEventListener("transitionend", done, { once: true });
    setTimeout(done, 1600);
  };
  const io = new IntersectionObserver(
    (entries) => { for (const e of entries) if (e.isIntersecting) reveal(e.target); },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );
  const seen = new Set();
  const counters = new Map();
  for (const [sel, variant] of GROUPS) {
    document.querySelectorAll(sel).forEach((el) => {
      if (seen.has(el) || el.closest(SKIP)) return;
      // déjà à l'écran au chargement : on le laisse tel quel (pas de clignotement)
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
      seen.add(el);
      const parent = el.parentElement;
      const i = counters.get(parent) || 0;
      counters.set(parent, i + 1);
      el.style.setProperty("--rv-d", Math.min(i, 6) * 0.08 + "s");
      el.classList.add("rv");
      if (variant) el.classList.add(variant);
      io.observe(el);
    });
  }
  // filet de sécurité : défilement très rapide ou saut vers une ancre, tout bloc déjà passé apparaît
  catchUp = () => {
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    document.querySelectorAll(".rv:not(.is-in)").forEach((el) => { if (atBottom || el.getBoundingClientRect().top < window.innerHeight * 0.94) reveal(el); });
  };
}

/* ---------- chiffres qui défilent (tableau de bord de l'accueil) ---------- */
const parseNum = (t) => {
  const m = t.replace(/ | /g, " ").match(/^([^\d]*)([\d ]+(?:,\d+)?)(.*)$/);
  if (!m) return null;
  return { pre: m[1], val: parseFloat(m[2].replace(/ /g, "").replace(",", ".")), dec: (m[2].split(",")[1] || "").length, post: m[3] };
};
const fmt = (v, dec) => v.toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const countEls = [...document.querySelectorAll(".kpi strong")].filter((el) => parseNum(el.textContent));
if (!reduce && countEls.length) {
  const run = (el) => {
    const n = parseNum(el.textContent);
    const start = performance.now(), dur = 1400;
    el.classList.add("count-up");
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = n.pre + fmt(n.val * eased, n.dec) + n.post;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io2 = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { io2.unobserve(e.target); run(e.target); } });
  }, { threshold: 0.6 });
  countEls.forEach((el) => io2.observe(el));
}

/* ---------- notifications du haut de l'accueil ---------- */
// Placées à la main pour un très grand écran : en dessous de 1500 px, on les range autour de l'ordinateur.
const heroIn = document.querySelector(".hero-in");
const heroVis = document.querySelector(".hero-vis");
const outerCards = heroIn ? [...heroIn.querySelectorAll(":scope > .ncard")] : [];
if (heroVis && outerCards.length) {
  const mq = window.matchMedia("(max-width: 1499px)");
  const place = () => outerCards.forEach((c, i) => {
    const inVis = mq.matches;
    c.classList.toggle("ncard-in-vis", inVis);
    c.classList.toggle(i === 0 ? "ncard-a" : "ncard-b", inVis);
    (inVis ? heroVis : heroIn).append(c);
  });
  place();
  mq.addEventListener("change", place);
}

/* ---------- léger relief du visuel d'accueil qui suit la souris ---------- */
const vis = document.querySelector(".hero-vis .laptop");
if (vis && !reduce && finePointer) {
  const zone = document.querySelector(".hero");
  vis.style.transition = "transform .6s cubic-bezier(.2,.7,.2,1)";
  zone.addEventListener("pointermove", (e) => {
    const r = zone.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    vis.style.transform = `perspective(1200px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)`;
  });
  zone.addEventListener("pointerleave", () => { vis.style.transform = ""; });
}

/* ---------- halo orange qui suit la souris sur les cartes ---------- */
if (finePointer && !reduce) {
  document.querySelectorAll(".card:not(form)").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
      card.classList.add("glow");
    });
    card.addEventListener("pointerleave", () => card.classList.remove("glow"));
  });
}
