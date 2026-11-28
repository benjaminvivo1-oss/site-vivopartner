// Traits orange qui relient les étapes (Réceptionniste IA, Sur-mesure, « Comment ça marche » de l'accueil).
// Schéma de haut en bas : le trait suit le défilement, avec un peu d'avance sur le regard, en douceur
// (il glisse vers sa cible au lieu de sauter) ; remonter la page fait reculer le trait.
// Schéma de gauche à droite : le défilement ne le pilote pas (la page descendrait avant la fin) ;
// dès qu'il est à l'écran, le trait se dessine tout seul de gauche à droite, une seule fois.
// Dans les deux cas, chaque étape apparaît quand le trait l'atteint.

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const LEAD = 0.72; // pointe du trait aux 72 % de la hauteur de l'écran : un peu en avance sur la lecture
const SAMPLES = 400;

// Tracé passant par le centre de chaque repère (chiffres), en coordonnées du bloc
function buildPath(pts, horizontalBias) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let j = 1; j < pts.length; j++) {
    const a = pts[j - 1], b = pts[j];
    if (horizontalBias && Math.abs(b.x - a.x) > Math.abs(b.y - a.y)) {
      const mx = (a.x + b.x) / 2;
      d += ` C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
    } else {
      const my = (a.y + b.y) / 2;
      d += ` C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`;
    }
  }
  return d;
}

// Position d'un repère dans le bloc, d'après la mise en page (sans les décalages des animations en cours)
function layoutPos(el, wrap) {
  let x = 0, y = 0, n = el;
  while (n && n !== wrap) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  if (n !== wrap) { const r = el.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return { x: r.left - w.left, y: r.top - w.top }; }
  return { x, y };
}
function center(el, wrap) {
  const p = layoutPos(el, wrap);
  return { x: p.x + el.offsetWidth / 2, y: p.y + el.offsetHeight / 2 };
}

function flow({ wrap, paths, markers, items, revealDelay = [], drawPath = null, animClass, point = center }) {
  if (!wrap || !paths.length || markers.length < 2) return;
  let geo = null, current = 0, target = 0, running = false, visible = false, played = false, playing = false;

  const measure = () => {
    const ref = wrap.getBoundingClientRect();
    if (!ref.height) { geo = null; return; }
    if (drawPath) paths.forEach((p) => p.setAttribute("d", drawPath(markers.map((m) => point(m, wrap)))));
    const p = paths[0];
    if (!p.getBBox || p.getBoundingClientRect().height + p.getBoundingClientRect().width === 0) { geo = null; return; }
    const len = p.getTotalLength();
    const ctm = p.getScreenCTM();
    if (!len || !ctm) { geo = null; return; }
    const svgPt = p.ownerSVGElement.createSVGPoint();
    const ys = [], xy = [];
    for (let s = 0; s <= SAMPLES; s++) {
      const q = p.getPointAtLength((len * s) / SAMPLES);
      svgPt.x = q.x; svgPt.y = q.y;
      const sp = svgPt.matrixTransform(ctm);
      ys.push(sp.y - ref.top);
      xy.push({ x: sp.x - ref.left, y: sp.y - ref.top });
    }
    // position de chaque repère le long du trait (fraction de 0 à 1)
    const at = markers.map((m) => {
      const c = point(m, wrap);
      let best = 0, bd = Infinity;
      xy.forEach((pt, s) => { const dd = (pt.x - c.x) ** 2 + (pt.y - c.y) ** 2; if (dd < bd) { bd = dd; best = s; } });
      return best / SAMPLES;
    });
    // longueur du trait à l'écran (en pixels) : juste aussi pour les courbes étirées de l'accueil
    let px = 0;
    for (let s = 1; s < xy.length; s++) px += Math.hypot(xy[s].x - xy[s - 1].x, xy[s].y - xy[s - 1].y);
    paths.forEach((pp) => { pp.removeAttribute("pathLength"); pp.style.strokeDasharray = px + " " + px; });
    // trait qui descend régulièrement : il suit la ligne de lecture ; sinon (cartes côte à côte,
    // courbe qui monte), il avance avec le défilement du bloc
    let drops = 0;
    for (let s = 1; s < ys.length; s++) if (ys[s] < ys[s - 1] - 0.5) drops++;
    const spanY = Math.max(...ys) - Math.min(...ys), spanX = Math.max(...xy.map((q) => q.x)) - Math.min(...xy.map((q) => q.x));
    const byLine = drops < ys.length * 0.05 && spanY > spanX * 0.6;
    geo = { ys, at, px, byLine, h: ref.height };
  };

  const computeTarget = () => {
    if (!geo) return;
    const top = wrap.getBoundingClientRect().top;
    const lineY = window.innerHeight * LEAD - top;
    if (geo.byLine) {
      // première portion du trait encore sous la ligne de lecture
      const idx = geo.ys.findIndex((y) => y > lineY);
      target = idx === -1 ? 1 : idx / SAMPLES;
    } else {
      target = Math.max(0, Math.min(1, lineY / (geo.h * 0.85 + window.innerHeight * 0.35)));
    }
  };

  const paint = () => {
    paths.forEach((p) => (p.style.strokeDashoffset = String(geo.px * (1 - current))));
    geo.at.forEach((a, i) => {
      if (current >= a - 0.015 && items[i]) items[i].forEach((el) => el && el.classList.add("is-in"));
    });
  };

  // haut en bas : le trait suit le défilement
  const tick = () => {
    if (!geo || !geo.byLine) { running = false; return; }
    computeTarget();
    const diff = target - current;
    // glisse vers la cible : rapide quand l'écart est grand, doux à l'arrivée
    current += Math.abs(diff) < 0.0015 ? diff : diff * 0.14;
    paint();
    if (visible || Math.abs(target - current) > 0.0015) requestAnimationFrame(tick);
    else running = false;
  };

  // gauche à droite : le trait se dessine tout seul, de la première à la dernière étape
  const play = () => {
    playing = true;
    const from = current, t0 = performance.now(), dur = 500 + 450 * markers.length;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // départ et arrivée en douceur
      current = from + (1 - from) * e;
      if (geo) paint();
      if (p < 1) requestAnimationFrame(step);
      else { playing = false; played = true; }
    };
    requestAnimationFrame(step);
  };

  const start = () => {
    if (!geo) return;
    if (geo.byLine) {
      if (!running) { running = true; requestAnimationFrame(tick); }
    } else if (!played && !playing) {
      // lancé quand le schéma est bien entré à l'écran
      const r = wrap.getBoundingClientRect(), vh = window.innerHeight;
      if (r.top < vh * 0.7 && r.bottom > vh * 0.25) play();
    }
  };

  measure();
  if (!geo) return; // trait masqué (petits écrans) : les étapes restent affichées normalement
  if (reduce) {
    current = 1; paint();
    items.flat().forEach((el) => el && el.classList.add("is-in"));
    return;
  }
  wrap.classList.add(animClass);
  revealDelay.forEach(([sel, delay]) => wrap.querySelectorAll(sel).forEach((el) => (el.style.transitionDelay = delay)));
  if (geo.byLine) { computeTarget(); current = Math.min(target, current); }
  paint();
  start();

  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "30% 0px 30% 0px" }).observe(wrap);
  window.addEventListener("scroll", start, { passive: true });
  const remeasure = () => { measure(); if (geo) { paint(); start(); } };
  window.addEventListener("resize", remeasure);
  if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(wrap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
}

/* Réceptionniste IA : chiffre + texte, puis le message, puis le trait descend vers l'étape suivante */
const rc = document.getElementById("rc-wrap");
if (rc) {
  const steps = [...rc.querySelectorAll(".rc-step")];
  flow({
    wrap: rc,
    paths: [...rc.querySelectorAll(".rc-line path")],
    markers: steps.map((s) => s.querySelector(".rc-num")),
    items: steps.map((s) => [s.querySelector(".rc-tx"), s.querySelector(".rc-vis")]),
    revealDelay: [[".rc-vis", ".25s"]],
    drawPath: (pts) => buildPath(pts, false),
    animClass: "rc-anim",
  });
}

/* Sur-mesure : trait en vague de l'étape 1 à 4 */
const sm = document.getElementById("sm-wrap");
if (sm) {
  const steps = [...sm.querySelectorAll(".sm-step")];
  flow({
    wrap: sm,
    paths: [...sm.querySelectorAll(".rc-line path")],
    markers: steps.map((s) => s.querySelector(".sm-num")),
    items: steps.map((s) => [s]),
    drawPath: (pts) => buildPath(pts, true),
    animClass: "sm-anim",
  });
}

/* Accueil, « Comment ça marche » : la courbe se dessine et chaque étape apparaît à son passage */
const proc = document.querySelector(".proc");
if (proc && proc.querySelector(".proc-curve")) {
  const steps = [...proc.querySelectorAll(".proc-step")];
  flow({
    wrap: proc,
    paths: [...proc.querySelectorAll(".proc-curve path")],
    markers: steps,
    items: steps.map((s) => [s]),
    animClass: "flow-anim",
    point: (el, w) => layoutPos(el, w), // le point de chaque étape est son coin haut-gauche (centre du repère)
  });
}
