/* Ahmed Zidan — portfolio. Scroll choreography, WebGL objects, loader, cursor. */
(function () {
  'use strict';

  var CFG = window.LV_CFG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(hover: none)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  document.body.classList.add('lv');
  if (reduced) document.documentElement.classList.add('lv-static');

  var hasGSAP = !!window.gsap;
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------------- smooth scroll */
  var lenis = null;
  if (CFG.smooth && window.Lenis && !reduced) {
    try {
      lenis = new Lenis({ duration: 1.1, smoothWheel: true, wheelMultiplier: 1 });
      if (hasGSAP) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
      }
    } catch (e) { lenis = null; }
  }

  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      var el = document.getElementById(id.slice(1));
      if (!el) return;
      e.preventDefault();
      closeMenu();
      scrollToEl(el);
    });
  });

  /* ---------------------------------------------------------------- grain + flash */
  var grain = $('.lv-grain');
  if (grain && CFG.grain) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var gx = c.getContext('2d');
    var img = gx.createImageData(128, 128);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 26;
    }
    gx.putImageData(img, 0, 0);
    grain.style.backgroundImage = 'url(' + c.toDataURL() + ')';
    grain.classList.add('is-on');
  }

  /* ---------------------------------------------------------------- custom cursor */
  var cursor = $('.lv-cursor');
  var cur = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, on: false };
  if (cursor && CFG.cursor && !isTouch && !reduced) {
    var label = cursor.firstElementChild;
    addEventListener('mousemove', function (e) {
      cur.tx = e.clientX; cur.ty = e.clientY;
      if (!cur.on) { cur.on = true; cursor.classList.add('is-on'); }
      var hit = e.target.closest('[data-lv-cursor], a, button');
      var text = hit && hit.getAttribute && hit.getAttribute('data-lv-cursor');
      if (text) { label.textContent = text; cursor.classList.add('is-big'); }
      else if (hit) { cursor.classList.remove('is-big'); label.textContent = ''; }
      else { cursor.classList.remove('is-big'); label.textContent = ''; }
    }, { passive: true });
    addEventListener('mouseleave', function () { cursor.classList.remove('is-on'); cur.on = false; });
    (function follow() {
      cur.x = mix(cur.x, cur.tx, 0.18);
      cur.y = mix(cur.y, cur.ty, 0.18);
      cursor.style.transform = 'translate3d(' + cur.x + 'px,' + cur.y + 'px,0)';
      requestAnimationFrame(follow);
    })();
  } else if (cursor) {
    cursor.style.display = 'none';
  }

  /* ---------------------------------------------------------------- menu */
  var menu = $('#lv-menu');
  var burger = $('.lv-burger');
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    var mc = $('.lv-menu__close', menu);
    if (mc) mc.addEventListener('click', closeMenu);
    addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------------------------------------------------------------- hero reveal */
  function splitChars(el) {
    if (!el || el.dataset.split) return [];
    el.dataset.split = '1';
    var text = el.textContent;
    el.textContent = '';
    var out = [];
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement('span');
      s.className = 'lv-char';
      s.textContent = text[i] === ' ' ? '\u00A0' : text[i];
      el.appendChild(s);
      out.push(s);
    }
    return out;
  }

  var heroChars = [];
  $$('.lv-hero__title .lv-chars').forEach(function (el) { heroChars = heroChars.concat(splitChars(el)); });
  var ctaChars = [];
  $$('.lv-cta__title .lv-chars').forEach(function (el) { ctaChars = ctaChars.concat(splitChars(el)); });

  function revealHero(instant) {
    var lines = $$('.lv-hero__title .lv-line');
    var bits = $$('.lv-hero__kicker, .lv-hero__sub, .lv-vf, .lv-hero__scroll');
    if (reduced) return;
    if (hasGSAP) {
      var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      if (!instant) {
        tl.fromTo('.lv-nav', { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0);
      }
      tl.fromTo(heroChars, { yPercent: 115 }, { yPercent: 0, duration: 1.25, stagger: 0.035 }, instant ? 0 : 0.15)
        .fromTo(bits, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08 }, (instant ? 0 : 0.15) + 0.35);
      if (lines[2]) tl.fromTo(lines[2].querySelector('.lv-serif') || lines[2], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1 }, (instant ? 0 : 0.15) + 0.5);
    } else {
      heroChars.forEach(function (s) { s.style.transform = 'none'; });
    }
  }
  if (hasGSAP && !reduced) gsap.set(heroChars, { yPercent: 115 });

  /* ---------------------------------------------------------------- loader */
  var loader = $('#lv-loader');
  var flash = $('.lv-flash');
  function runLoader(done) {
    if (!document.documentElement.classList.contains('lv-has-loader') || !loader || reduced) { done(); return; }
    var pctEl = $('[data-lv-pct]');
    var numEl = $('.lv-leader__num');
    var sweep = $('.lv-leader__sweep');
    var state = { v: 0 };
    var tl = gsap.timeline({
      onComplete: function () {
        try { sessionStorage.setItem('lvIntro', '1'); } catch (e) {}
        document.documentElement.classList.remove('lv-has-loader');
        done();
      }
    });
    tl.to(state, {
      v: 100, duration: 2.1, ease: 'power2.inOut',
      onUpdate: function () {
        var v = Math.round(state.v);
        if (pctEl) pctEl.textContent = ('00' + v).slice(-3);
        if (sweep) sweep.style.setProperty('--a', (v * 3.6) + 'deg');
      }
    }, 0);
    if (numEl) {
      tl.to({}, {
        duration: 2.1, ease: 'none', onUpdate: function () {
          var t = this.progress();
          numEl.textContent = String(3 - Math.min(2, Math.floor(t * 3)));
        }
      }, 0);
    }
    tl.to('.lv-leader', { scale: 1.06, duration: 2.1, ease: 'power2.inOut' }, 0)
      .to(flash, { opacity: 0.92, duration: 0.12, ease: 'power1.out' }, 2.05)
      .to(flash, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 2.17)
      .to('.lv-loader__half--top', { yPercent: -101, duration: 0.9, ease: 'power4.inOut' }, 2.15)
      .to('.lv-loader__half--bot', { yPercent: 101, duration: 0.9, ease: 'power4.inOut' }, 2.15)
      .to('.lv-leader', { opacity: 0, scale: 0.85, duration: 0.5, ease: 'power2.in' }, 2.15);
  }

  /* ---------------------------------------------------------------- reel canvas */
  (function reelCanvas() {
    var cv = $('.lv-reel__canvas');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var sources = ['reel-01', 'reel-02', 'reel-03', 'reel-04', 'reel-05'].map(function (n) {
      var im = new Image();
      im.src = 'assets/img/' + n + '.webp';
      return im;
    });
    var ready = false;
    var loaded = 0;
    sources.forEach(function (im) {
      im.onload = function () { if (++loaded === sources.length) ready = true; };
      im.onerror = function () { if (++loaded === sources.length) ready = true; };
    });
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() {
      var r = cv.getBoundingClientRect();
      cv.width = Math.max(2, Math.round(r.width * dpr));
      cv.height = Math.max(2, Math.round(r.height * dpr));
    }
    size();
    addEventListener('resize', size);

    var t0 = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      var w = cv.width, h = cv.height;
      if (!w || !h) return;
      var t = (now - t0) / 1000;
      var per = 2.8;
      var idx = Math.floor(t / per) % sources.length;
      var nxt = (idx + 1) % sources.length;
      var f = (t % per) / per;
      ctx.clearRect(0, 0, w, h);
      if (!ready) { ctx.fillStyle = '#0b0a09'; ctx.fillRect(0, 0, w, h); return; }
      function draw(im, alpha, zoom, pan) {
        if (!im || !im.width) return;
        var scale = Math.max(w / im.width, h / im.height) * zoom;
        var dw = im.width * scale, dh = im.height * scale;
        var dx = (w - dw) / 2 + pan * w * 0.02;
        var dy = (h - dh) / 2;
        ctx.globalAlpha = alpha;
        ctx.drawImage(im, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      var zoom = 1.02 + f * 0.06;
      draw(sources[idx], 1, zoom, -1 + 2 * f);
      if (f > 0.82) draw(sources[nxt], (f - 0.82) / 0.18, 1.02, 1);
      // scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (var y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
      // vignette
      var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // flicker
      if (Math.random() > 0.97) { ctx.fillStyle = 'rgba(237,232,224,0.04)'; ctx.fillRect(0, 0, w, h); }
      var scrub = $('.lv-reel__scrub i');
      if (scrub) scrub.style.transform = 'translateX(' + (-100 + f * 100) + '%)';
      var timeEl = $('.lv-reel__time');
      if (timeEl) {
        var sec = Math.floor(f * 134) + 12;
        timeEl.textContent = '00:' + ('0' + (sec % 60)).slice(-2);
      }
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- WebGL objects */
  var scene3d = null;
  (function three() {
    if (!CFG.threeD || reduced || !window.THREE) { document.documentElement.classList.add('lv-static'); return; }
    var canvas = $('#lv-gl');
    if (!canvas) return;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    } catch (e) { document.documentElement.classList.add('lv-static'); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(innerWidth, innerHeight, false);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    scene.add(new THREE.HemisphereLight(0xd8f6ff, 0x04070a, 0.85));
    var key = new THREE.DirectionalLight(0xeafcff, 2.4); key.position.set(3, 4, 5); scene.add(key);
    var rim = new THREE.DirectionalLight(0x22d3ee, 2.2); rim.position.set(-4, -1, 2); scene.add(rim);
    var fill = new THREE.PointLight(0x38bdf8, 14, 16); fill.position.set(1.6, -1.4, 2.6); scene.add(fill);

    var CY = 0x22d3ee, CY_HI = 0xa5f3fc, DEEP = 0x062a33;
    var shell = new THREE.MeshStandardMaterial({ color: 0x0a1418, metalness: 0.85, roughness: 0.35 });
    var neon = new THREE.MeshStandardMaterial({ color: CY, emissive: CY, emissiveIntensity: 1.6, metalness: 0.2, roughness: 0.3 });
    var neonSoft = new THREE.MeshBasicMaterial({ color: CY_HI, transparent: true, opacity: 0.35 });

    /* --- a rounded Adobe-style tool tile ------------------------------------ */
    function tileTexture(letters, bg, fg) {
      var S = 512;
      var cv = document.createElement('canvas');
      cv.width = cv.height = S;
      var x = cv.getContext('2d');
      x.fillStyle = bg; x.fillRect(0, 0, S, S);
      var grd = x.createLinearGradient(0, 0, S, S);
      grd.addColorStop(0, 'rgba(255,255,255,0.10)');
      grd.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      grd.addColorStop(1, 'rgba(0,0,0,0.22)');
      x.fillStyle = grd; x.fillRect(0, 0, S, S);
      x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 8;
      x.strokeRect(4, 4, S - 8, S - 8);
      x.fillStyle = fg;
      x.font = '700 250px Arial, Helvetica, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(letters, S / 2, S / 2 + 8);
      var t = new THREE.CanvasTexture(cv);
      t.anisotropy = 4;
      return t;
    }

    var TOOLS = [
      { l: 'Ps', bg: '#001e36', fg: '#31a8ff' },
      { l: 'Ai', bg: '#330000', fg: '#ff9a00' },
      { l: 'Ae', bg: '#00005b', fg: '#9999ff' },
      { l: 'Pr', bg: '#00005b', fg: '#ea77ff' },
      { l: 'Id', bg: '#49021f', fg: '#ff3366' },
      { l: 'Lr', bg: '#001e36', fg: '#31a8ff' }
    ];

    function buildTile(spec) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.11), shell);
      g.add(body);
      var face = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 0.97), new THREE.MeshStandardMaterial({ map: tileTexture(spec.l, spec.bg, spec.fg), roughness: 0.45, metalness: 0.15 }));
      face.position.z = 0.058; g.add(face);
      var glow = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), new THREE.MeshBasicMaterial({ color: CY, transparent: true, opacity: 0.10 }));
      glow.position.z = -0.08; g.add(glow);
      var edge = new THREE.Mesh(new THREE.BoxGeometry(1.03, 1.03, 0.02), new THREE.MeshBasicMaterial({ color: CY_HI, transparent: true, opacity: 0.22 }));
      edge.position.z = -0.05; g.add(edge);
      return g;
    }

    var cluster = new THREE.Group();
    var tiles = TOOLS.map(function (spec, i) {
      var t = buildTile(spec);
      var a = (i / TOOLS.length) * Math.PI * 2;
      t.position.set(Math.cos(a) * 1.55, Math.sin(a) * 1.55, Math.sin(a * 2) * 0.35);
      t.userData.a = a;
      cluster.add(t);
      return t;
    });
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: DEEP, emissive: CY, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.25, wireframe: true }));
    cluster.add(core);
    scene.add(cluster);

    /* --- neon motion trail --------------------------------------------------- */
    function trailTexture() {
      var cv = document.createElement('canvas');
      cv.width = 512; cv.height = 32;
      var x = cv.getContext('2d');
      x.clearRect(0, 0, 512, 32);
      var grd = x.createLinearGradient(0, 0, 512, 0);
      grd.addColorStop(0, 'rgba(34,211,238,0)');
      grd.addColorStop(0.35, 'rgba(165,243,252,0.95)');
      grd.addColorStop(0.55, 'rgba(34,211,238,0.9)');
      grd.addColorStop(1, 'rgba(34,211,238,0)');
      x.fillStyle = grd; x.fillRect(0, 0, 512, 32);
      var t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(3, 1);
      return t;
    }
    var trailTex = trailTexture();
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.2, -1.9, -1.2),
      new THREE.Vector3(-2.6, 0.7, -0.6),
      new THREE.Vector3(0.4, -0.5, -0.9),
      new THREE.Vector3(3.2, 1.2, -1.1),
      new THREE.Vector3(6.4, -0.9, -1.4)
    ]);
    var trail = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 180, 0.022, 8, false),
      new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scene.add(trail);
    var trail2 = trail.clone();
    trail2.material = new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    trail2.position.set(0, -0.9, -0.6);
    trail2.scale.set(1.02, 1.02, 1.02);
    scene.add(trail2);

    /* --- film reel ----------------------------------------------------------- */
    function buildReel() {
      var g = new THREE.Group();
      function plate(z) {
        var p = new THREE.Group();
        p.add(new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 16, 96), shell));
        var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 32), neon);
        hub.rotation.x = Math.PI / 2; p.add(hub);
        for (var i = 0; i < 6; i++) {
          var a = (i / 6) * Math.PI * 2;
          var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.24, 0.05), shell);
          spoke.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0);
          spoke.rotation.z = a - Math.PI / 2;
          p.add(spoke);
          var hole = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 32), neonSoft);
          hole.position.set(Math.cos(a + 0.52) * 1.12, Math.sin(a + 0.52) * 1.12, 0);
          p.add(hole);
        }
        p.position.z = z;
        return p;
      }
      g.add(plate(-0.12));
      g.add(plate(0.12));
      var film = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.22, 40, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x0b1a20, metalness: 0.4, roughness: 0.7, side: THREE.DoubleSide }));
      film.rotation.x = Math.PI / 2; g.add(film);
      return g;
    }
    var reel = buildReel();
    scene.add(reel);

    /* --- clapperboard -------------------------------------------------------- */
    function buildClapper(slate) {
      var g = new THREE.Group();
      var board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.7, 0.09), shell);
      g.add(board);
      var cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 700;
      var x = cv.getContext('2d');
      x.fillStyle = '#071318'; x.fillRect(0, 0, 1024, 700);
      x.strokeStyle = 'rgba(230,241,245,.35)'; x.lineWidth = 4;
      x.strokeRect(28, 28, 968, 644);
      x.fillStyle = '#22d3ee';
      x.font = '700 54px Arial, sans-serif';
      x.fillText((slate.prod || 'AHMED ZIDAN').toUpperCase(), 60, 120);
      x.font = '500 40px "Courier New", monospace';
      var rows = [
        ['SCENE', slate.scene || '07'], ['TAKE', slate.take || '01'],
        ['DIRECTOR', slate.director || 'You + Me'], ['CAMERA', slate.camera || 'A-Cam']
      ];
      rows.forEach(function (r, i) {
        x.fillStyle = '#7f96a0';
        x.fillText(r[0], 60, 220 + i * 92);
        x.fillStyle = '#e6f1f5';
        x.fillText(String(r[1]).toUpperCase(), 340, 220 + i * 92);
      });
      x.fillStyle = '#7f96a0';
      x.font = '400 34px "Courier New", monospace';
      x.fillText(slate.foot || 'CAIRO · EGYPT', 60, 620);
      var tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = 4;
      var face = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.56), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.1 }));
      face.position.z = 0.051; g.add(face);
      var stickPivot = new THREE.Group();
      stickPivot.position.set(0, 0.85, 0.06);
      var stick = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 0.09), shell);
      stick.position.y = 0.17;
      stickPivot.add(stick);
      var stripeCv = document.createElement('canvas');
      stripeCv.width = 1024; stripeCv.height = 140;
      var sx = stripeCv.getContext('2d');
      sx.fillStyle = '#071318'; sx.fillRect(0, 0, 1024, 140);
      sx.fillStyle = '#22d3ee';
      for (var s = -140; s < 1024; s += 140) {
        sx.beginPath();
        sx.moveTo(s, 140); sx.lineTo(s + 70, 0); sx.lineTo(s + 140, 0); sx.lineTo(s + 70, 140);
        sx.closePath(); sx.fill();
      }
      var stripeTex = new THREE.CanvasTexture(stripeCv);
      var stripes = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 0.33), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.7 }));
      stripes.position.set(0, 0.17, 0.051);
      stickPivot.add(stripes);
      stickPivot.rotation.x = -0.42;
      g.add(stickPivot);
      g.userData.stick = stickPivot;
      return g;
    }
    var ctaEl = $('.lv-cta');
    var slate = {};
    try { slate = JSON.parse(ctaEl.getAttribute('data-lv-slate') || '{}'); } catch (e) {}
    var clapper = buildClapper(slate);
    scene.add(clapper);

    /* keyframes over the whole page (p = 0..1) */
    var K = {
      tiles: [
        { p: 0.00, x: 1.38, y: 0.02, z: 0.2, rx: 0.10, ry: -0.55, rz: 0.04, s: 0.47, o: 1 },
        { p: 0.08, x: 1.20, y: 0.16, z: -0.6, rx: 0.04, ry: -0.20, rz: 0.30, s: 0.43, o: 1 },
        { p: 0.16, x: 0.30, y: 0.10, z: -2.6, rx: 0.00, ry: 0.60, rz: 0.60, s: 0.40, o: 0 },
        { p: 0.44, x: 1.35, y: 0.20, z: -0.8, rx: 0.05, ry: -0.35, rz: 0.20, s: 0.42, o: 1 },
        { p: 0.60, x: 1.70, y: 0.95, z: -0.8, rx: 0.05, ry: 0.30, rz: 0.40, s: 0.42, o: 0 },
        { p: 0.72, x: 2.05, y: 0.05, z: -0.9, rx: 0.06, ry: 0.35, rz: -0.10, s: 0.28, o: 1 },
        { p: 0.88, x: 0.10, y: 1.70, z: -1.2, rx: 0.10, ry: 0.20, rz: 0.50, s: 0.44, o: 0 }
      ],
      reel: [
        { p: 0.13, x: 2.30, y: -0.90, z: 0.0, rx: 0.15, ry: -0.9, rz: 0, s: 0.50, o: 0 },
        { p: 0.20, x: 0.98, y: -0.55, z: 0.0, rx: 0.15, ry: -0.45, rz: 0, s: 0.52, o: 1 },
        { p: 0.42, x: 1.10, y: 0.28, z: -0.6, rx: 0.08, ry: -0.20, rz: 0.4, s: 0.44, o: 1 },
        { p: 0.60, x: 1.20, y: 0.90, z: -0.6, rx: 0.1, ry: 0.4, rz: 0.8, s: 0.44, o: 0 },
        { p: 0.95, x: 1.20, y: 0.90, z: -0.6, rx: 0.1, ry: 0.4, rz: 0.8, s: 0.44, o: 0 }
      ],
      clapper: [
        { p: 0.84, x: 1.80, y: -0.95, z: 0.0, rx: 0.10, ry: -0.55, rz: -0.05, s: 0.60, o: 0 },
        { p: 0.93, x: 1.05, y: -0.35, z: -0.4, rx: 0.12, ry: -0.42, rz: -0.06, s: 0.50, o: 1 },
        { p: 1.00, x: 1.00, y: -0.30, z: -0.5, rx: 0.10, ry: -0.30, rz: -0.04, s: 0.48, o: 1 }
      ]
    };

    function sample(keys, p) {
      if (p <= keys[0].p) return keys[0];
      for (var i = 0; i < keys.length - 1; i++) {
        var a = keys[i], b = keys[i + 1];
        if (p >= a.p && p <= b.p) {
          var t = ease((p - a.p) / (b.p - a.p || 1));
          var out = {};
          Object.keys(a).forEach(function (k) { out[k] = k === 'p' ? p : mix(a[k], b[k], t); });
          return out;
        }
      }
      return keys[keys.length - 1];
    }

    function apply(obj, st, extraRot) {
      obj.position.set(st.x, st.y, st.z);
      obj.rotation.set(st.rx, st.ry + (extraRot || 0), st.rz);
      obj.scale.setScalar(st.s);
      obj.visible = st.o > 0.01;
    }

    var prog = 0, target = 0;
    function scrollProgress() {
      var max = document.documentElement.scrollHeight - innerHeight;
      return max > 0 ? clamp((lenis ? lenis.scroll : scrollY) / max, 0, 1) : 0;
    }

    function resize() {
      camera.aspect = innerWidth / innerHeight;
      var tall = innerWidth / innerHeight < 0.9;
      camera.fov = tall ? 54 : 38;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight, false);
    }
    addEventListener('resize', resize);
    resize();

    var t0 = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      var t = (now - t0) / 1000;
      target = scrollProgress();
      prog = mix(prog, target, 0.08);

      var tileSt = sample(K.tiles, prog);
      var reelSt = sample(K.reel, prog);
      var clapSt = sample(K.clapper, prog);
      if (innerWidth < 900) {
        tileSt = Object.assign({}, tileSt, { x: 0.62, y: -1.62, s: tileSt.s * 0.42 });
        reelSt = Object.assign({}, reelSt, { x: 2.05, y: 0.30, s: reelSt.s * 0.55 });
        clapSt = Object.assign({}, clapSt, { x: 0.72, y: 0.45, s: clapSt.s * 0.66 });
      }
      apply(cluster, tileSt, 0);
      apply(reel, reelSt, 0);
      reel.rotation.z = t * 0.55;
      apply(clapper, clapSt, 0);
      if (clapper.userData.stick) clapper.userData.stick.rotation.x = -0.42 + Math.sin(t * 0.8) * 0.05;

      /* tiles orbit and face the camera, and lean with the scroll */
      cluster.rotation.y = Math.sin(t * 0.25) * 0.18 + prog * 1.1;
      cluster.rotation.x = Math.sin(t * 0.18) * 0.06;
      tiles.forEach(function (tile, i) {
        var a = tile.userData.a + t * 0.28;
        var r = 1.55 + Math.sin(t * 0.6 + i) * 0.06;
        tile.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 2 + t * 0.4) * 0.35);
        tile.rotation.y = Math.sin(t * 0.4 + i) * 0.22;
        tile.rotation.x = Math.sin(t * 0.5 + i) * 0.10;
      });
      core.rotation.y = t * 0.4; core.rotation.x = t * 0.22;

      /* neon trail flows with the scroll */
      trailTex.offset.x = (t * 0.35 + prog * 2.2) % 1;
      trail.rotation.z = Math.sin(prog * 3.14) * 0.05;
      trail2.position.y = -0.9 + Math.sin(t * 0.4) * 0.05;
      trail.material.opacity = 0.55 + Math.sin(t * 1.2) * 0.1;

      var secs = $$('[data-lv]');
      var mid = innerHeight * 0.5, active = secs[0];
      secs.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) active = s; });
      var name = active ? active.getAttribute('data-lv') : 'hero';
      var wide = innerWidth >= 900;
      cluster.visible = (wide ? (name === 'hero' || name === 'services' || name === 'partners') : (name === 'hero')) && tileSt.o > 0.01;
      reel.visible = wide && (name === 'about' || name === 'services') && reelSt.o > 0.01;
      clapper.visible = (name === 'cta');
      var trailOn = wide || name === 'hero';
      trail.visible = trailOn; trail2.visible = trailOn;

      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);
    scene3d = { scene: scene, camera: camera, renderer: renderer };
  })();

  /* ---------------------------------------------------------------- hero timecode */
  (function timecode() {
    var el = $('[data-lv-tc]');
    if (!el || reduced) return;
    var f = 0;
    setInterval(function () {
      f = (f + 1) % 24;
      var s = Math.floor(f / 24);
      var secs = Math.floor(performance.now() / 1000);
      var hh = ('0' + (Math.floor(secs / 3600) % 24)).slice(-2);
      var mm = ('0' + (Math.floor(secs / 60) % 60)).slice(-2);
      var ss = ('0' + (secs % 60)).slice(-2);
      var ff = ('0' + f).slice(-2);
      el.textContent = hh + ':' + mm + ':' + ss + ':' + ff;
    }, 42);
  })();

  /* ---------------------------------------------------------------- reel frame */
  (function reelFrame() {
    var frame = $('.lv-reel__frame');
    if (!frame || reduced) return;
    function update() {
      var sec = $('.lv-reel');
      if (!sec) return;
      var r = sec.getBoundingClientRect();
      var p = clamp((innerHeight - r.top) / (r.height + innerHeight), 0, 1);
      var s = mix(0.42, 1, ease(clamp((p - 0.1) / 0.55, 0, 1)));
      frame.style.transform = 'translate(-50%,-50%) scale(' + s.toFixed(3) + ')';
    }
    addEventListener('scroll', update, { passive: true });
    if (lenis) lenis.on('scroll', update);
    update();
  })();

  /* ---------------------------------------------------------------- services strip */
  (function servicesStrip() {
    var sec = $('.lv-services');
    var track = $('.lv-strip__track');
    var count = $('[data-lv-count]');
    if (!sec || !track) return;
    var frames = $$('.lv-frame', track);
    var x = 0, tx = 0, maxX = 0;
    function measure() {
      maxX = Math.max(0, track.scrollWidth - innerWidth + (innerWidth * 0.12));
    }
    measure();
    addEventListener('resize', measure);
    function update() {
      var r = sec.getBoundingClientRect();
      var p = clamp(-r.top / (r.height * 0.85), 0, 1);
      tx = -p * maxX;
      if (count && frames.length) {
        var idx = clamp(Math.round((p * maxX) / (frames[0].offsetWidth + 22)) + 1, 1, frames.length);
        count.textContent = ('0' + idx).slice(-2);
      }
    }
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    if (lenis) lenis.on('scroll', update);
    (function tick() {
      requestAnimationFrame(tick);
      x = mix(x, tx, 0.12);
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
    })();
    update();
  })();

  /* ---------------------------------------------------------------- work ring */
  (function workRing() {
    var ring = $('.lv-ring');
    var sec = $('.lv-work');
    if (!ring || !sec) return;
    var cards = $$('.lv-card', ring);
    var n = cards.length;
    if (!n) return;
    var idxEl = $('[data-lv-idx]');
    var nameEl = $('[data-lv-name]');
    var descEl = $('[data-lv-desc]');
    var linkEl = $('[data-lv-link]');
    var rot = 0, rotTarget = 0, lastFront = -1;
    var hover = -1;

    function layout() {
      var cs = getComputedStyle(sec);
      var cw = parseFloat(cs.getPropertyValue('--cw')) || 220;
      var ch = parseFloat(cs.getPropertyValue('--ch')) || 290;
      var radius = Math.max(cw, ch) * (innerWidth < 900 ? 1.85 : 1.35);
      cards.forEach(function (card, i) {
        var a = (i / n) * Math.PI * 2;
        card.style.transform = 'rotateY(' + (a * 180 / Math.PI) + 'deg) translateZ(' + radius + 'px)';
        card.dataset.angle = String(a * 180 / Math.PI);
      });
      return radius;
    }
    var radius = layout();
    addEventListener('resize', function () { radius = layout(); });

    function setFront(i) {
      if (i === lastFront) return;
      lastFront = i;
      var card = cards[i];
      if (!card) return;
      if (idxEl) idxEl.textContent = ('0' + (i + 1)).slice(-2);
      if (nameEl) nameEl.textContent = card.dataset.name || '';
      if (descEl) descEl.textContent = card.dataset.desc || '';
      if (linkEl && card.dataset.link) linkEl.setAttribute('href', card.dataset.link);
      cards.forEach(function (c, k) { c.classList.toggle('is-front', k === i); c.classList.toggle('is-away', innerWidth < 900 && k !== i); });
    }

    function update() {
      var r = sec.getBoundingClientRect();
      var total = r.height + innerHeight;
      var p = clamp((innerHeight - r.top) / total, 0, 1);
      rotTarget = -p * 360 * 1.35;
    }
    addEventListener('scroll', update, { passive: true });
    if (lenis) lenis.on('scroll', update);
    update();

    cards.forEach(function (card, i) {
      card.addEventListener('mouseenter', function () { hover = i; });
      card.addEventListener('mouseleave', function () { if (hover === i) hover = -1; });
    });

    (function tick() {
      requestAnimationFrame(tick);
      rot = mix(rot, rotTarget, 0.09);
      ring.style.transform = 'rotateY(' + rot + 'deg)';
      cards.forEach(function (card, i) {
        var base = parseFloat(card.dataset.angle || '0');
        var extra = (hover === i) ? 180 : 0;
        card.style.transform = 'rotateY(' + (base + extra) + 'deg) translateZ(' + radius + 'px)';
      });
      var step = 360 / n;
      var front = ((Math.round(-rot / step) % n) + n) % n;
      setFront(front);
    })();
  })();

  /* ---------------------------------------------------------------- marquees */
  (function marquees() {
    var m1 = $('.lv-m1 .lv-marquee__t');
    var m2 = $('.lv-m2 .lv-marquee__t');
    if (!m1 && !m2) return;
    var x1 = 0, x2 = 0;
    (function tick() {
      requestAnimationFrame(tick);
      if (m1) {
        var w1 = m1.scrollWidth / 2 || 1;
        x1 -= 0.45;
        if (-x1 >= w1) x1 += w1;
        m1.style.transform = 'translate3d(' + x1 + 'px,0,0)';
      }
      if (m2) {
        var w2 = m2.scrollWidth / 2 || 1;
        x2 += 0.55;
        if (x2 >= 0) x2 -= w2;
        m2.style.transform = 'translate3d(' + x2 + 'px,0,0)';
      }
    })();
  })();

  /* ---------------------------------------------------------------- counters + player + scenes */
  (function counters() {
    var stats = $('.lv-stats');
    if (!stats || !hasGSAP) return;
    var els = $$('[data-count]', stats);
    ScrollTrigger.create({
      trigger: stats, start: 'top 85%', once: true,
      onEnter: function () {
        els.forEach(function (el) {
          var end = parseInt(el.dataset.count, 10) || 0;
          var pad = parseInt(el.dataset.pad, 10) || 0;
          var o = { v: 0 };
          gsap.to(o, {
            v: end, duration: 1.6, ease: 'power2.out',
            onUpdate: function () {
              var s = String(Math.round(o.v));
              while (s.length < pad) s = '0' + s;
              el.textContent = s;
            }
          });
        });
      }
    });
  })();

  (function playerBar() {
    var bar = $('.lv-player__bar i');
    var sceneEl = $('.lv-player__scene');
    var tcEl = $('.lv-player__tc');
    var sections = $$('[data-scene]');
    if (!bar) return;
    function update() {
      var max = document.documentElement.scrollHeight - innerHeight;
      var p = max > 0 ? clamp((lenis ? lenis.scroll : scrollY) / max, 0, 1) : 0;
      bar.style.transform = 'translateX(' + (-100 + p * 100) + '%)';
      if (tcEl) {
        var total = 134;
        var sec = Math.floor(p * total);
        tcEl.textContent = '00:' + ('0' + (sec % 60)).slice(-2) + ':' + ('0' + (sec % 24)).slice(-2);
      }
      if (sceneEl) {
        var mid = innerHeight * 0.5, cur = sections[0];
        sections.forEach(function (s) {
          var r = s.getBoundingClientRect();
          if (r.top <= mid) cur = s;
        });
        var label = cur ? cur.getAttribute('data-scene') : '';
        if (label && sceneEl.textContent !== label) sceneEl.textContent = label;
      }
    }
    addEventListener('scroll', update, { passive: true });
    if (lenis) lenis.on('scroll', update);
    update();
  })();

  /* ---------------------------------------------------------------- CTA title reveal */
  if (hasGSAP && !reduced && ctaChars.length) {
    gsap.set(ctaChars, { yPercent: 115 });
    ScrollTrigger.create({
      trigger: '.lv-cta', start: 'top 70%', once: true,
      onEnter: function () {
        gsap.to(ctaChars, { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.04 });
      }
    });
  }

  /* ---------------------------------------------------------------- section parallax bits */
  if (hasGSAP && !reduced) {
    gsap.utils.toArray('.lv-reel__word').forEach(function (w, i) {
      gsap.fromTo(w, { xPercent: i ? 12 : -12 }, {
        xPercent: i ? -12 : 12, ease: 'none',
        scrollTrigger: { trigger: '.lv-reel', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
    gsap.fromTo('.lv-work__bg', { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.lv-work', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.utils.toArray('.lv-about__text, .lv-about__tags, .lv-h2, .lv-services__head').forEach(function (el) {
      gsap.fromTo(el, { y: 40, opacity: 0 }, {
        y: 0, opacity: 1, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });
  }

  /* ---------------------------------------------------------------- boot */
  function start() {
    runLoader(function () { revealHero(false); if (hasGSAP) ScrollTrigger.refresh(); });
  }
  if (document.readyState === 'complete') start();
  else addEventListener('load', start);
  // safety: never leave the loader stuck
  setTimeout(function () {
    if (document.documentElement.classList.contains('lv-has-loader')) {
      document.documentElement.classList.remove('lv-has-loader');
      revealHero(true);
    }
  }, 6000);
})();
