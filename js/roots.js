/* ROOTS — simple root lines in the background, scroll reveals.
   Everything here is decoration: the page reads fine without it. */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // small seeded PRNG so the roots look the same on every visit
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------
  // Generic root grower (returns list of polylines)
  // ---------------------------------------------------------------
  function growRoots(opts) {
    var rand = opts.rand, out = [];
    var per = Math.max(200, Math.floor(opts.budget / Math.max(1, opts.seeds.length)));
    for (var si = 0; si < opts.seeds.length; si++) {
    var budget = per, stack = [opts.seeds[si]];
    while (stack.length && budget > 0) {
      var r = stack.pop();
      var x = r.x, y = r.y, a = r.a, w = r.w, pts = [[x, y, w]], steps = 0;
      var curl = (rand() - .5) * .06;
      while (w > opts.minW && budget > 0) {
        var step = opts.step + w * 1.2;
        a += (rand() - .5) * opts.wiggle + curl + (Math.PI / 2 - a) * opts.gravity;
        x += Math.cos(a) * step; y += Math.sin(a) * step;
        w *= opts.taper;
        pts.push([x, y, w]); budget--; steps++;
        if (y > opts.H + 20 || x < -60 || x > opts.W + 60) break;
        if (w > opts.minW * 1.6 && rand() < opts.branch) {
          var side = rand() < .5 ? -1 : 1;
          stack.push({ x: x, y: y, a: a + side * (.45 + rand() * .7), w: w * (.45 + rand() * .25) });
        }
        if (w > 1.2 && rand() < opts.hair) {           // root hairs
          var hs = rand() < .5 ? -1 : 1;
          stack.push({ x: x, y: y, a: a + hs * (.9 + rand() * .6), w: Math.min(.9, w * .3) });
        }
      }
      out.push({ pts: pts, tuber: opts.tubers && steps > 25 && rand() < opts.tubers });
    }
    }
    return out;
  }

  // ---------------------------------------------------------------
  // Roots behind the whole page, kept to the side margins
  // ---------------------------------------------------------------
  var canvas = document.getElementById("roots-canvas");
  function pageHeight() {           // measured from content, never from the canvas itself
    var f = document.querySelector(".foot");
    return f ? f.offsetTop + f.offsetHeight : document.body.offsetHeight;
  }
  var lastW = 0, lastH = 0;

  function drawCanvas() {
    if (!canvas) return;
    var W = document.documentElement.clientWidth;
    var H = pageHeight();
    lastW = W; lastH = H;
    var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(40e6 / (W * H)));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    var rand = rng(1944);
    var top = 0;
    var colHalf = Math.min(W, 1152) / 2, cx = W / 2;

    // keep roots faint behind the text column, bolder in the margins
    function fadeAt(x) {
      var d = Math.abs(x - cx) / colHalf;            // 0 centre … 1 edge of column
      var t = Math.max(0, Math.min(1, (d - .55) / .55));
      return .05 + .95 * t * t * (3 - 2 * t);
    }

    // --- root seeds: a row along the top of the page, plus side roots further down
    var seeds = [];
    var spacing = W < 700 ? 90 : 120;
    for (var x = -20; x < W + 20; x += spacing * (.6 + rand() * .8)) {
      seeds.push({ x: x, y: top - 10, a: Math.PI / 2 + (rand() - .5) * .8, w: 1.8 + rand() * 4.5 });
    }
    for (var y = top + 500; y < H - 300; y += 380 + rand() * 420) {
      var left = rand() < .5;
      seeds.push({ x: left ? -10 : W + 10, y: y, a: left ? .25 + rand() * .5 : Math.PI - .25 - rand() * .5, w: 2 + rand() * 4 });
    }

    var roots = growRoots({
      rand: rand, seeds: seeds, budget: W < 700 ? 14000 : 30000, W: W, H: H,
      step: 4, wiggle: .28, gravity: .018, taper: .9965, minW: .32, branch: .025, hair: 0, tubers: 0
    });

    // simple lines: one colour, two weights, fainter behind the text column
    roots.forEach(function (r) {
      var pts = r.pts;
      if (pts.length < 2) return;
      ctx.lineWidth = pts[0][2] > 2.5 ? 1.4 : .8;
      for (var i = 1; i < pts.length; i++) {
        var p0 = pts[i - 1], p1 = pts[i];
        ctx.strokeStyle = "rgba(160,122,85," + (.45 * fadeAt(p1[0])).toFixed(3) + ")";
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }
    });
  }

  var timer = null;
  function schedule(force) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var W = document.documentElement.clientWidth;
      var H = pageHeight();
      if (force || W !== lastW || Math.abs(H - lastH) > 60) {
        drawCanvas();
      }
    }, 180);
  }

  // ---------------------------------------------------------------
  // Reveal on scroll + active nav link
  // ---------------------------------------------------------------
  function setupReveal() {
    var els = document.querySelectorAll(".layer h2, .layer .split > *, .sketch, .needs, .columns, .ring, .horizon");
    if (!("IntersectionObserver" in window) || reduceMotion) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    els.forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }

  function setupNav() {
    if (!("IntersectionObserver" in window)) return;
    var links = {};
    document.querySelectorAll(".nav li a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id === "needs" ? "look" : e.target.id === "team" ? "about" : e.target.id;
        Object.keys(links).forEach(function (k) { links[k].classList.toggle("is-active", k === id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { io.observe(s); });
  }

  // ---------------------------------------------------------------
  setupReveal();
  setupNav();

  function start() {
    drawCanvas();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  window.addEventListener("load", function () { schedule(true); });
  window.addEventListener("resize", function () { schedule(false); });
  if ("ResizeObserver" in window) new ResizeObserver(function () { schedule(false); }).observe(document.body);
})();
