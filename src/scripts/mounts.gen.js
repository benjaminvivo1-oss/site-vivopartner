// Généré par tools/convert.mjs : animations reprises de la maquette (componentDidMount).
export const mounts = [
  // Receptionniste
  function () {
    var self = this;
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var find = function (id) {
      var el = document.getElementById(id);
      if (el) return el;
      var roots = [document];
      while (roots.length) {
        var all = roots.pop().querySelectorAll("*");
        for (var i = 0; i < all.length; i++) {
          var sr = all[i].shadowRoot;
          if (!sr) continue;
          var f = sr.querySelector("#" + id);
          if (f) return f;
          roots.push(sr);
        }
      }
      return null;
    };
    var tries = 0;
    var setup = function () {
      var wrap = find("rc-wrap");
      if (!wrap) { if (tries++ < 40) self.t0 = setTimeout(setup, 150); return; }
      var nums = wrap.querySelectorAll(".rc-num");
      var txs = wrap.querySelectorAll(".rc-tx");
      var viss = wrap.querySelectorAll(".rc-vis");
      var paths = wrap.querySelectorAll(".rc-line path");
      if (nums.length < 2 || !paths.length) return;
      var geo = null;
      var measure = function () {
        var w = wrap.getBoundingClientRect();
        if (!w.width || !wrap.offsetWidth) return;
        // zoom du canevas : on repasse des pixels écran aux pixels de la page
        var k = w.width / wrap.offsetWidth;
        var pts = [];
        for (var i = 0; i < nums.length; i++) {
          var r = nums[i].getBoundingClientRect();
          pts.push({ x: (r.left + r.width / 2 - w.left) / k, y: (r.top + r.height / 2 - w.top) / k });
        }
        var d = "M" + pts[0].x + " " + pts[0].y;
        for (var j = 1; j < pts.length; j++) {
          var a = pts[j - 1], b = pts[j], m = (b.y - a.y) / 2;
          d += " C" + a.x + " " + (a.y + m) + " " + b.x + " " + (b.y - m) + " " + b.x + " " + b.y;
        }
        for (var k = 0; k < paths.length; k++) paths[k].setAttribute("d", d);
        var len = paths[0].getTotalLength();
        var ys = [];
        for (var s = 0; s <= 160; s++) ys.push(paths[0].getPointAtLength(len * s / 160).y);
        for (var q = 0; q < paths.length; q++) { paths[q].style.strokeDasharray = len; }
        geo = { pts: pts, len: len, ys: ys, k: k };
      };
      var update = function () {
        if (!geo) measure();
        if (!geo) return;
        var vh = window.innerHeight;
        // page affichée en entier (aperçu, grand écran) : tout est visible d'emblée
        var still = reduce || document.documentElement.scrollHeight <= vh + 4 || wrap.getBoundingClientRect().bottom <= vh;
        var tip = still ? 1e9 : vh * 0.62 - wrap.getBoundingClientRect().top;
        for (var i = 0; i < geo.pts.length; i++) {
          // apparition une seule fois, d'après la position réelle de chaque bloc
          if (txs[i] && (still || txs[i].getBoundingClientRect().top < vh * 0.82)) txs[i].classList.add("is-in");
          if (viss[i] && txs[i] && txs[i].classList.contains("is-in") && (still || viss[i].getBoundingClientRect().top < vh * 0.88)) viss[i].classList.add("is-in");
        }
        var lineY = (tip - 140) / geo.k, frac = 0;
        if (lineY >= geo.ys[geo.ys.length - 1]) frac = 1;
        else if (lineY > geo.ys[0]) { for (var s = 0; s < geo.ys.length; s++) { if (geo.ys[s] >= lineY) { frac = s / (geo.ys.length - 1); break; } } }
        for (var k = 0; k < paths.length; k++) paths[k].style.strokeDashoffset = geo.len * (1 - frac);
      };
      if (!reduce) wrap.classList.add("rc-anim");
      update();
      self.onScroll = function () {
        if (self.raf) return;
        self.raf = requestAnimationFrame(function () { self.raf = 0; update(); });
      };
      window.addEventListener("scroll", self.onScroll, { passive: true, capture: true });
      self.onResize = function () { geo = null; self.onScroll(); };
      window.addEventListener("resize", self.onResize);
      // re-mesure régulière : polices chargées, contenu modifié, nouveau rendu du composant
      self.tick = setInterval(function () {
        if (!reduce && !wrap.classList.contains("rc-anim")) wrap.classList.add("rc-anim");
        geo = null;
        update();
      }, 500);
    };
    setup();
  },
  // SurMesure
  function () {
    var self = this;
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var find = function (id) {
      var el = document.getElementById(id);
      if (el) return el;
      var roots = [document];
      while (roots.length) {
        var all = roots.pop().querySelectorAll("*");
        for (var i = 0; i < all.length; i++) {
          var sr = all[i].shadowRoot;
          if (!sr) continue;
          var f = sr.querySelector("#" + id);
          if (f) return f;
          roots.push(sr);
        }
      }
      return null;
    };
    var tries = 0;
    var setup = function () {
      var wrap = find("sm-wrap");
      if (!wrap) { if (tries++ < 40) self.t0 = setTimeout(setup, 150); return; }
      var nums = wrap.querySelectorAll(".sm-num");
      var steps = wrap.querySelectorAll(".sm-step");
      var paths = wrap.querySelectorAll(".rc-line path");
      if (nums.length < 2 || !paths.length) return;
      var geo = null;
      var measure = function () {
        var w = wrap.getBoundingClientRect();
        var pts = [];
        for (var i = 0; i < nums.length; i++) {
          var r = nums[i].getBoundingClientRect();
          pts.push({ x: r.left + r.width / 2 - w.left, y: r.top + r.height / 2 - w.top });
        }
        var d = "M" + pts[0].x + " " + pts[0].y;
        for (var j = 1; j < pts.length; j++) {
          var a = pts[j - 1], b = pts[j];
          var horiz = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
          if (horiz) { var mx = (a.x + b.x) / 2; d += " C" + mx + " " + a.y + " " + mx + " " + b.y + " " + b.x + " " + b.y; }
          else { var my = (a.y + b.y) / 2; d += " C" + a.x + " " + my + " " + b.x + " " + my + " " + b.x + " " + b.y; }
        }
        for (var k = 0; k < paths.length; k++) paths[k].setAttribute("d", d);
        var len = paths[0].getTotalLength();
        for (var q = 0; q < paths.length; q++) paths[q].style.strokeDasharray = len;
        // position de chaque chiffre le long du trait (en fraction de la longueur)
        var at = [0];
        var acc = 0, prev = paths[0].getPointAtLength(0), N = 200, idx = 1;
        for (var s = 1; s <= N && idx < pts.length; s++) {
          var p = paths[0].getPointAtLength(len * s / N);
          if (Math.hypot(p.x - pts[idx].x, p.y - pts[idx].y) < 14) { at.push(s / N); idx++; }
          prev = p;
        }
        while (at.length < pts.length) at.push(at.length / (pts.length - 1));
        geo = { len: len, at: at };
      };
      var update = function () {
        if (!geo) measure();
        var w = wrap.getBoundingClientRect();
        var vh = window.innerHeight;
        // 0 quand le haut du bloc arrive aux 3/4 de l'écran, 1 quand le bloc est bien remonté
        var p = reduce ? 1 : (vh * 0.78 - w.top) / Math.max(1, w.height * 0.9);
        p = Math.max(0, Math.min(1, p));
        for (var i = 0; i < steps.length; i++) steps[i].classList.toggle("is-in", reduce || p >= geo.at[i] - 0.02 || (i === 0 && p > 0));
        for (var k = 0; k < paths.length; k++) paths[k].style.strokeDashoffset = geo.len * (1 - p);
      };
      if (!reduce) wrap.classList.add("sm-anim");
      update();
      self.onScroll = function () {
        if (self.raf) return;
        self.raf = requestAnimationFrame(function () { self.raf = 0; update(); });
      };
      self.onResize = function () { geo = null; self.onScroll(); };
      window.addEventListener("scroll", self.onScroll, { passive: true, capture: true });
      window.addEventListener("resize", self.onResize);
      self.tick = setInterval(function () {
        if (!reduce && !wrap.classList.contains("sm-anim")) wrap.classList.add("sm-anim");
        geo = null;
        update();
      }, 500);
    };
    setup();
  }
];
