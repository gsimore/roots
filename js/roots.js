/* ROOTS — procedural roots, leaf litter, reveals.
   Everything here is decoration: the page reads fine without it. */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";

  // small seeded PRNG so the forest floor looks the same on every visit
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------
  // Leaf shapes (pointing up, stem at 50,100)
  // ---------------------------------------------------------------
  var LEAVES = [
    // ovate
    { d: "M50 100C30 80 10 55 22 30C32 12 45 4 50 0C55 4 68 12 78 30C90 55 70 80 50 100Z", rib: "M50 98L50 8" },
    // oak
    { d: "M50 100C46 92 44 88 40 86C30 88 26 80 32 74C20 74 16 64 26 58C16 54 16 42 28 42C22 32 28 22 38 26C38 14 46 8 50 2C54 8 62 14 62 26C72 22 78 32 72 42C84 42 84 54 74 58C84 64 80 74 68 74C74 80 70 88 60 86C56 88 54 92 50 100Z", rib: "M50 98L50 8" },
    // narrow beech / willow
    { d: "M50 100C38 72 36 40 50 0C64 40 62 72 50 100Z", rib: "M50 98L50 6" },
    // heart-shaped (sweet potato leaf)
    { d: "M50 100C49 90 48 84 46 80C30 82 10 70 8 48C6 30 24 22 36 30C40 18 46 8 50 0C54 8 60 18 64 30C76 22 94 30 92 48C90 70 70 82 54 80C52 84 51 90 50 100Z", rib: "M50 98L50 10" }
  ];
  var LITTER_COLORS = [
    "#5a3b22", "#6e4a2b", "#7a5530", "#4a3420", "#83602f", "#3b2a1a",
    "#8a6a35", "#3e4d2a", "#55653a", "#4a5a30", "#5a2f55", "#6b3a2a"
  ];

  function leafNode(shape, fill, x, y, size, rot, opacity) {
    var g = document.createElementNS(SVGNS, "g");
    var s = size / 100;
    g.setAttribute("transform",
      "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + rot.toFixed(1) + ") scale(" + s.toFixed(3) + ") translate(-50 -50)");
    g.setAttribute("opacity", opacity.toFixed(2));
    var p = document.createElementNS(SVGNS, "path");
    p.setAttribute("d", shape.d);
    p.setAttribute("fill", fill);
    var r = document.createElementNS(SVGNS, "path");
    r.setAttribute("d", shape.rib);
    r.setAttribute("stroke", "rgba(20,12,6,.55)");
    r.setAttribute("stroke-width", "2.5");
    r.setAttribute("fill", "none");
    g.appendChild(p); g.appendChild(r);
    return g;
  }

  // ---------------------------------------------------------------
  // Leaf litter along the bottom of the hero
  // ---------------------------------------------------------------
  function buildLitter() {
    var svg = document.getElementById("litter");
    if (!svg) return;
    var W = 1600, H = 240, rand = rng(42);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);

    var defs = document.createElementNS(SVGNS, "defs");
    defs.innerHTML =
      '<linearGradient id="litter-fade" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#1d1610" stop-opacity="0"/>' +
      '<stop offset=".55" stop-color="#1d1610" stop-opacity=".25"/>' +
      '<stop offset="1" stop-color="#1d1610" stop-opacity="1"/></linearGradient>' +
      '<linearGradient id="litter-shade" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#000" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#0d0906" stop-opacity=".55"/></linearGradient>';
    svg.appendChild(defs);

    // dark humus mound
    var mound = document.createElementNS(SVGNS, "path");
    var d = "M0 " + H + " L0 150";
    for (var x = 0; x <= W; x += 80) d += " Q" + (x + 40) + " " + (120 + rand() * 40) + " " + (x + 80) + " " + (140 + rand() * 25);
    d += " L" + W + " " + H + "Z";
    mound.setAttribute("d", d);
    mound.setAttribute("fill", "#140e0a");
    svg.appendChild(mound);

    // leaves: back to front, smaller/darker at the back
    var N = 130;
    for (var i = 0; i < N; i++) {
      var k = i / N;
      var y = 95 + Math.pow(rand(), .7) * 150 * (.55 + k * .5);
      var size = 26 + rand() * 46 + k * 18;
      var shape = LEAVES[(rand() * LEAVES.length) | 0];
      var col = LITTER_COLORS[(rand() * LITTER_COLORS.length) | 0];
      svg.appendChild(leafNode(shape, col, rand() * W, y, size, rand() * 360, .45 + k * .5));
    }

    var shade = document.createElementNS(SVGNS, "rect");
    shade.setAttribute("width", W); shade.setAttribute("height", H);
    shade.setAttribute("fill", "url(#litter-shade)");
    svg.appendChild(shade);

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
    var heroEl = document.querySelector(".hero");
    var top = heroEl ? heroEl.offsetTop + heroEl.offsetHeight - 40 : 0;
    var colHalf = Math.min(W, 1152) / 2, cx = W / 2;

    // keep roots faint behind the text column, bolder in the margins
    function fadeAt(x) {
      var d = Math.abs(x - cx) / colHalf;            // 0 centre … 1 edge of column
      var t = Math.max(0, Math.min(1, (d - .55) / .55));
      return .05 + .95 * t * t * (3 - 2 * t);
    }
    function depthAt(y) { return Math.max(0, Math.min(1, (y - top) / Math.max(1, H - top))); }

    // --- root seeds: a row under the leaf litter, plus side roots further down
    var seeds = [];
    var spacing = W < 700 ? 90 : 120;
    for (var x = -20; x < W + 20; x += spacing * (.6 + rand() * .8)) {
      seeds.push({ x: x, y: top - 50 - rand() * 50, a: Math.PI / 2 + (rand() - .5) * .8, w: 1.8 + rand() * 4.5 });
    }
    for (var y = top + 500; y < H - 300; y += 380 + rand() * 420) {
      var left = rand() < .5;
      seeds.push({ x: left ? -10 : W + 10, y: y, a: left ? .25 + rand() * .5 : Math.PI - .25 - rand() * .5, w: 2 + rand() * 4 });
    }

    var roots = growRoots({
      rand: rand, seeds: seeds, budget: W < 700 ? 14000 : 30000, W: W, H: H,
      step: 4, wiggle: .28, gravity: .018, taper: .9965, minW: .32, branch: .025, hair: 0, tubers: 0
    });

    roots.forEach(function (r) {
      var pts = r.pts;
      for (var i = 1; i < pts.length; i++) {
        var p0 = pts[i - 1], p1 = pts[i], w = p1[2];
        var f = fadeAt(p1[0]) * (1 - depthAt(p1[1]) * .45);
        var a = (w > 2 ? .5 : w > 1 ? .4 : .3) * f;
        ctx.strokeStyle = "rgba(146,108,74," + a.toFixed(3) + ")";
        ctx.lineWidth = Math.max(.4, w);
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        if (w > 2.2) {                                  // light catching the top of thick roots
          ctx.strokeStyle = "rgba(214,178,134," + (a * .45).toFixed(3) + ")";
          ctx.lineWidth = w * .28;
          ctx.beginPath(); ctx.moveTo(p0[0] - w * .25, p0[1]); ctx.lineTo(p1[0] - w * .25, p1[1]); ctx.stroke();
        }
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
  buildLitter();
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
