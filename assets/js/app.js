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
    /* the showreel plays his real reels (muted, inline, looped) inside the same frame animation */
    var sources = ['out-mg', 'out-dar', 'out-ben', 'out-brand'].map(function (n) {
      var v = document.createElement('video');
      v.src = 'assets/video/' + n + '.mp4';
      v.poster = 'assets/video/' + n + '.jpg';
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.preload = 'auto';
      v.addEventListener('canplay', function () { v.play().catch(function () {}); }, { once: true });
      v.load();
      return v;
    });
    var ready = false;
    var loaded = 0;
    sources.forEach(function (v) {
      function done() { if (++loaded >= sources.length) ready = true; }
      v.addEventListener('loadeddata', done, { once: true });
      v.addEventListener('error', done, { once: true });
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
        if (!im) return;
        var iw = im.videoWidth || im.width, ih = im.videoHeight || im.height;
        if (!iw || !ih || (im.readyState !== undefined && im.readyState < 2)) return;
        var scale = Math.max(w / iw, h / ih) * zoom;
        var dw = iw * scale, dh = ih * scale;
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

    scene.add(new THREE.HemisphereLight(0xd8f6ff, 0x050b10, 0.95));
    var key = new THREE.DirectionalLight(0xf2fbff, 2.6); key.position.set(3, 4, 5); scene.add(key);
    var rim = new THREE.DirectionalLight(0x38bdf8, 1.7); rim.position.set(-4, -2, 2); scene.add(rim);
    var fill = new THREE.PointLight(0x22d3ee, 14, 14); fill.position.set(1.6, -1.4, 2.4); scene.add(fill);

    var metal = new THREE.MeshStandardMaterial({ color: 0x101a20, metalness: 0.92, roughness: 0.32 });
    var black = new THREE.MeshStandardMaterial({ color: 0x070d11, metalness: 0.7, roughness: 0.5 });
    var gold = new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 1, roughness: 0.28 });
    var glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x04141c, metalness: 0.35, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05,
      transparent: true, opacity: 0.9
    });

    function textTexture(text, w, h, opts) {
      opts = opts || {};
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var x = cv.getContext('2d');
      x.fillStyle = opts.bg || '#000000';
      x.fillRect(0, 0, w, h);
      x.fillStyle = opts.fg || '#c9c2b6';
      x.font = (opts.weight || 700) + ' ' + (opts.size || Math.round(h * 0.5)) + 'px Arial, sans-serif';
      x.textBaseline = 'middle';
      x.letterSpacing = '2px';
      x.fillText(text, h * 0.1, h * 0.5);
      var tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = 4;
      return tex;
    }

    /* --- lens */
    function glassTexture() {
      var cv = document.createElement('canvas');
      cv.width = cv.height = 512;
      var x = cv.getContext('2d');
      var g1 = x.createRadialGradient(256, 250, 10, 256, 256, 256);
      g1.addColorStop(0, '#2b4d57');
      g1.addColorStop(0.35, '#142b34');
      g1.addColorStop(0.72, '#0a1418');
      g1.addColorStop(1, '#050708');
      x.fillStyle = g1; x.fillRect(0, 0, 512, 512);
      var g2 = x.createLinearGradient(60, 60, 300, 300);
      g2.addColorStop(0, 'rgba(190,225,235,0.42)');
      g2.addColorStop(0.5, 'rgba(120,170,190,0.06)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g2;
      x.beginPath(); x.ellipse(190, 170, 150, 120, -0.6, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(120,200,210,0.25)'; x.lineWidth = 6;
      x.beginPath(); x.arc(256, 256, 232, 0, Math.PI * 2); x.stroke();
      return new THREE.CanvasTexture(cv);
    }
    function buildLens(text) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 1.5, 64, 1, true), metal);
      body.rotation.x = Math.PI / 2; g.add(body);
      var rear = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.62, 0.55, 48), new THREE.MeshStandardMaterial({ color: 0x8d8b86, metalness: 0.95, roughness: 0.35 }));
      rear.rotation.x = Math.PI / 2; rear.position.z = -0.95; g.add(rear);
      var cap = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48), black);
      cap.position.z = -1.23; cap.rotation.y = Math.PI; g.add(cap);
      // front bezel
      var bezel = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 16, 96), new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 1, roughness: 0.3 }));
      bezel.position.z = 0.76; g.add(bezel);
      var inner = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.02, 12, 96), black);
      inner.position.z = 0.755; g.add(inner);
      var glass = new THREE.Mesh(new THREE.CircleGeometry(0.745, 72), new THREE.MeshBasicMaterial({ map: glassTexture() }));
      glass.position.z = 0.75; g.add(glass);
      // engraved barrel band
      var band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.868, 0.868, 0.34, 64, 1, true),
        new THREE.MeshStandardMaterial({ map: textTexture(text || 'AHMED ZIDAN · GRAPHIC & MOTION · CAIRO', 4096, 128, { bg: '#17150f', fg: '#cfc7b6', size: 62 }), metalness: 0.45, roughness: 0.6 })
      );
      band.rotation.x = Math.PI / 2; band.position.z = 0.28; g.add(band);
      // focus ring ribs
      var ribGroup = new THREE.Group();
      for (var i = 0; i < 56; i++) {
        var a = (i / 56) * Math.PI * 2;
        var rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.3), new THREE.MeshStandardMaterial({ color: 0x1c1a17, metalness: 0.85, roughness: 0.45 }));
        rib.position.set(Math.cos(a) * 0.885, Math.sin(a) * 0.885, -0.28);
        rib.rotation.z = a;
        ribGroup.add(rib);
      }
      g.add(ribGroup);
      var gripRing = new THREE.Mesh(new THREE.CylinderGeometry(0.855, 0.855, 0.3, 64, 1, true), black);
      gripRing.rotation.x = Math.PI / 2; gripRing.position.z = -0.28; g.add(gripRing);
      var goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.862, 0.016, 12, 96), gold);
      goldRing.position.z = -0.06; g.add(goldRing);
      return g;
    }

    /* --- film reel */
    function buildReel() {
      var g = new THREE.Group();
      function plate(z) {
        var p = new THREE.Group();
        var disc = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 16, 96), metal);
        p.add(disc);
        var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 32), gold);
        hub.rotation.x = Math.PI / 2; p.add(hub);
        for (var i = 0; i < 6; i++) {
          var a = (i / 6) * Math.PI * 2;
          var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.24, 0.05), metal);
          spoke.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0);
          spoke.rotation.z = a - Math.PI / 2;
          p.add(spoke);
          var hole = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 32), black);
          hole.position.set(Math.cos(a + 0.52) * 1.12, Math.sin(a + 0.52) * 1.12, 0);
          p.add(hole);
        }
        p.position.z = z;
        return p;
      }
      g.add(plate(-0.12));
      g.add(plate(0.12));
      var film = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.22, 40, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.4, roughness: 0.7, side: THREE.DoubleSide }));
      film.rotation.x = Math.PI / 2; g.add(film);
      return g;
    }

    /* --- clapperboard */
    function buildClapper(slate) {
      var g = new THREE.Group();
      var board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.7, 0.09), black);
      g.add(board);
      var cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 700;
      var x = cv.getContext('2d');
      x.fillStyle = '#14120f'; x.fillRect(0, 0, 1024, 700);
      x.strokeStyle = 'rgba(237,232,224,.35)'; x.lineWidth = 4;
      x.strokeRect(28, 28, 968, 644);
      x.fillStyle = '#22d3ee';
      x.font = '700 54px Arial, sans-serif';
      x.fillText((slate.prod || 'AHMED ZIDAN').toUpperCase(), 60, 120);
      x.fillStyle = '#ede8e0';
      x.font = '500 40px "Courier New", monospace';
      var rows = [
        ['SCENE', slate.scene || '07'], ['TAKE', slate.take || '01'],
        ['DIRECTOR', slate.director || 'You + Me'], ['CAMERA', slate.camera || 'A-Cam']
      ];
      rows.forEach(function (r, i) {
        x.fillStyle = '#8a847b';
        x.fillText(r[0], 60, 220 + i * 92);
        x.fillStyle = '#ede8e0';
        x.fillText(String(r[1]).toUpperCase(), 340, 220 + i * 92);
      });
      x.fillStyle = '#8a847b';
      x.font = '400 34px "Courier New", monospace';
      x.fillText(slate.foot || 'CAIRO · EGYPT', 60, 620);
      var tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = 4;
      var face = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.56), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.1 }));
      face.position.z = 0.051; g.add(face);
      // clap stick
      var stickPivot = new THREE.Group();
      stickPivot.position.set(0, 0.85, 0.06);
      var stick = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 0.09), black);
      stick.position.y = 0.17;
      stickPivot.add(stick);
      var stripeCv = document.createElement('canvas');
      stripeCv.width = 1024; stripeCv.height = 140;
      var sx = stripeCv.getContext('2d');
      sx.fillStyle = '#14120f'; sx.fillRect(0, 0, 1024, 140);
      sx.fillStyle = '#ede8e0';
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


    /* --- Adobe tool tiles: the only moving 3D objects (Ps, Ai, Ae, Pr, Id, Lr) */
    function toolTexture(label, color) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 512;
      var x = cv.getContext('2d');
      var m = 24, r = 92;
      x.beginPath();
      x.moveTo(m + r, m); x.lineTo(512 - m - r, m); x.quadraticCurveTo(512 - m, m, 512 - m, m + r);
      x.lineTo(512 - m, 512 - m - r); x.quadraticCurveTo(512 - m, 512 - m, 512 - m - r, 512 - m);
      x.lineTo(m + r, 512 - m); x.quadraticCurveTo(m, 512 - m, m, 512 - m - r);
      x.lineTo(m, m + r); x.quadraticCurveTo(m, m, m + r, m); x.closePath();
      x.fillStyle = '#08131a'; x.fill();
      x.lineWidth = 12; x.strokeStyle = color; x.stroke();
      x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '700 208px Arial, Helvetica, sans-serif';
      x.fillText(label, 256, 272);
      var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
      return tex;
    }
    function buildToolTile(label, color, size) {
      var geo = new THREE.BoxGeometry(size, size, size * 0.14);
      var face = new THREE.MeshStandardMaterial({ map: toolTexture(label, color), metalness: 0.32, roughness: 0.34, transparent: true, opacity: 0.97 });
      var edge = new THREE.MeshStandardMaterial({ color: 0x0a141a, metalness: 0.55, roughness: 0.5, transparent: true, opacity: 0.97 });
      return new THREE.Mesh(geo, [edge, edge, edge, edge, face, face]);
    }
    function buildToolGroup(defs) {
      var g = new THREE.Group();
      defs.forEach(function (d) {
        var t = buildToolTile(d.label, d.color, d.size);
        t.position.set(d.x, d.y, d.z || 0);
        t.rotation.set(d.rx || 0, d.ry || 0, d.rz || 0);
        g.add(t);
      });
      return g;
    }

    var PS = '#31a8ff', AI = '#ff9a00', AE = '#9a9aff', PR = '#9a9aff', ID = '#ff3366', LR = '#31a8ff';
    var toolsA = buildToolGroup([
      { label: 'Ps', color: PS, size: 1.02, x: -0.30, y: 0.24, z: 0.05, rz: 0.10, ry: -0.12 },
      { label: 'Ai', color: AI, size: 0.92, x: 0.46, y: -0.16, z: 0.26, rz: -0.08, ry: 0.10 },
      { label: 'Lr', color: LR, size: 0.74, x: 0.58, y: 0.60, z: -0.22, rz: 0.16, ry: -0.16 }
    ]);
    var toolsB = buildToolGroup([
      { label: 'Ae', color: AE, size: 0.98, x: -0.24, y: 0.22, z: 0.05, rz: 0.09 },
      { label: 'Pr', color: PR, size: 0.86, x: 0.40, y: -0.22, z: 0.24, rz: -0.10 }
    ]);
    var toolsC = buildToolGroup([
      { label: 'Id', color: ID, size: 0.96, x: -0.26, y: 0.18, z: 0.05, rz: 0.08 },
      { label: 'Ps', color: PS, size: 0.80, x: 0.38, y: -0.24, z: 0.22, rz: -0.12 }
    ]);
    scene.add(toolsA); scene.add(toolsB); scene.add(toolsC);

    /* keyframes: p (0..1 of the whole page), position, rotation, scale, opacity */
    var K = {
      lens: [
        { p: 0.00, x: 1.42, y: -0.02, z: 0.0, rx: 0.16, ry: -0.82, rz: 0, s: 0.74, o: 1 },
        { p: 0.06, x: 0.95, y: 0.10, z: -0.6, rx: 0.10, ry: -0.35, rz: 0.5, s: 0.72, o: 1 },
        { p: 0.13, x: 0.00, y: 0.00, z: -2.6, rx: 0.00, ry: 0.00, rz: 3.6, s: 0.85, o: 0 },
        { p: 0.70, x: -1.60, y: -0.70, z: -1.0, rx: 0.2, ry: 0.8, rz: 0, s: 0.85, o: 0 },
        { p: 0.76, x: -1.35, y: -0.55, z: -1.0, rx: 0.2, ry: 0.8, rz: 0, s: 0.9, o: 1 },
        { p: 0.85, x: 1.70, y: 0.30, z: -1.4, rx: 0.0, ry: -1.4, rz: 0.8, s: 0.72, o: 1 },
        { p: 0.90, x: 1.70, y: 0.40, z: -1.4, rx: 0.0, ry: -1.4, rz: 0.8, s: 0.72, o: 0 }
      ],
      reel: [
        { p: 0.13, x: 2.30, y: -0.90, z: 0.0, rx: 0.15, ry: -0.9, rz: 0, s: 0.50, o: 0 },
        { p: 0.19, x: 0.95, y: -0.55, z: 0.0, rx: 0.15, ry: -0.45, rz: 0, s: 0.52, o: 1 },
        { p: 0.42, x: 1.10, y: 0.28, z: -0.6, rx: 0.08, ry: -0.20, rz: 0.4, s: 0.44, o: 1 },
        { p: 0.60, x: 1.20, y: 0.90, z: -0.6, rx: 0.1, ry: 0.4, rz: 0.8, s: 0.44, o: 0 },
        { p: 0.95, x: 0.90, y: 0.90, z: -0.6, rx: 0.1, ry: 0.4, rz: 0.8, s: 0.9, o: 0 }
      ],
      clapper: [
        { p: 0.84, x: 1.80, y: -0.95, z: 0.0, rx: 0.10, ry: -0.55, rz: -0.05, s: 0.60, o: 0 },
        { p: 0.93, x: 0.62, y: 0.05, z: -0.4, rx: 0.12, ry: -0.42, rz: -0.06, s: 0.62, o: 1 },
        { p: 1.00, x: 0.55, y: 0.10, z: -0.5, rx: 0.10, ry: -0.30, rz: -0.04, s: 0.60, o: 1 }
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
      obj.traverse(function (o) { if (o.material && o.material.opacity !== undefined && o.material.transparent) o.material.opacity = st.o * 0.95; });
    }

    var prog = 0, target = 0;
    function scrollProgress() {
      var max = document.documentElement.scrollHeight - innerHeight;
      return max > 0 ? clamp((lenis ? lenis.scroll : scrollY) / max, 0, 1) : 0;
    }

    function resize() {
      camera.aspect = innerWidth / innerHeight;
      var tall = innerWidth / innerHeight < 0.9;
      camera.fov = tall ? 52 : 38;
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
      var lensSt = sample(K.lens, prog);
      var reelSt = sample(K.reel, prog);
      var clapSt = sample(K.clapper, prog);
      apply(toolsA, lensSt, Math.sin(t * 0.35) * 0.08);
      apply(toolsB, reelSt, 0);
      apply(toolsC, clapSt, 0);
      /* only the section that owns an object shows it */
      var secs = $$('[data-lv]');
      var mid = innerHeight * 0.5, active = secs[0];
      secs.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) active = s; });
      var name = active ? active.getAttribute('data-lv') : 'hero';
      var wide = innerWidth >= 900;
      toolsA.visible = name === 'hero' && lensSt.o > 0.01;
      toolsB.visible = wide && name === 'services' && reelSt.o > 0.01;
      toolsC.visible = wide && name === 'cta' && clapSt.o > 0.01;
      if (!wide) {
        /* phones: keep the tool cluster small and clear of the hero copy */
        toolsA.scale.setScalar(lensSt.s * 0.62);
        toolsA.position.set(0.52, -1.28 + Math.sin(t * 0.6) * 0.02, -0.4);
      } else {
        toolsA.position.y += Math.sin(t * 0.6) * 0.02;
      }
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
