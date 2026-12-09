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
    var sources = ['out-mg', 'out-dar', 'out-ben', 'out-brand-v'].map(function (n) {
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
    if (!CFG.threeD || !window.THREE) { document.documentElement.classList.add('lv-static'); return; }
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
    function rgbOf(hex) {
      var h = hex.replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    function rgba(hex, a) { var c = rgbOf(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

    /* a soft environment so the glass tiles catch light on every face */
    (function env() {
      var cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
      var x = cv.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, '#0d3040'); g.addColorStop(.55, '#061018'); g.addColorStop(1, '#02060a');
      x.fillStyle = g; x.fillRect(0, 0, 128, 64);
      x.fillStyle = 'rgba(165,243,252,.95)'; x.beginPath(); x.arc(28, 12, 11, 0, 7); x.fill();
      x.fillStyle = 'rgba(56,189,248,.8)'; x.beginPath(); x.arc(96, 22, 8, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(70, 6, 5, 0, 7); x.fill();
      var tex = new THREE.CanvasTexture(cv);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = tex;
    })();

    function toolTexture(label, color) {
      var S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
      var x = cv.getContext('2d');
      var m = 26, r = 110;
      function path() {
        x.beginPath();
        x.moveTo(m + r, m); x.lineTo(S - m - r, m); x.quadraticCurveTo(S - m, m, S - m, m + r);
        x.lineTo(S - m, S - m - r); x.quadraticCurveTo(S - m, S - m, S - m - r, S - m);
        x.lineTo(m + r, S - m); x.quadraticCurveTo(m, S - m, m, S - m - r);
        x.lineTo(m, m + r); x.quadraticCurveTo(m, m, m + r, m); x.closePath();
      }
      /* glass body */
      path();
      var g = x.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, rgba(color, .40));
      g.addColorStop(.42, rgba(color, .12));
      g.addColorStop(1, 'rgba(3,9,13,.97)');
      x.fillStyle = g; x.fill();
      x.save(); path(); x.clip();
      var h1 = x.createRadialGradient(S * .24, S * .14, 6, S * .24, S * .14, S * .46);
      h1.addColorStop(0, 'rgba(255,255,255,.34)');
      h1.addColorStop(.38, 'rgba(255,255,255,.06)');
      h1.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = h1; x.fillRect(0, 0, S, S);
      var h2 = x.createRadialGradient(S * .82, S * 1.02, 10, S * .82, S * 1.02, S * .72);
      h2.addColorStop(0, rgba(color, .38)); h2.addColorStop(1, rgba(color, 0));
      x.fillStyle = h2; x.fillRect(0, 0, S, S);
      x.restore();
      /* lit edge */
      path(); x.lineWidth = 11; x.strokeStyle = rgba(color, .92); x.stroke();
      path(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.40)'; x.stroke();
      /* glyph */
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      var fs = label.length > 2 ? 150 : 205;
      x.font = '800 ' + fs + 'px Arial, Helvetica, sans-serif';
      /* centre the glyph's ink, not its advance box, so the label sits dead centre of the tile */
      var mm = x.measureText(label);
      var inkL = mm.actualBoundingBoxLeft, inkR = mm.actualBoundingBoxRight;
      var inkA = mm.actualBoundingBoxAscent, inkD = mm.actualBoundingBoxDescent;
      var gx = S / 2 + (inkL - inkR) / 2;
      var gy = S / 2 + (inkA - inkD) / 2;
      x.shadowColor = rgba(color, .95); x.shadowBlur = 30;
      x.fillStyle = color;
      x.fillText(label, gx, gy);
      x.shadowBlur = 0;
      x.fillStyle = 'rgba(255,255,255,.30)';
      x.fillText(label, gx, gy - 2);
      var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
      return tex;
    }
    function buildToolTile(label, color, size) {
      /* thin slab: no dark side strip, so the label reads dead centre of the tile */
      var geo = new THREE.BoxGeometry(size, size, size * 0.055);
      var face = new THREE.MeshPhysicalMaterial({
        map: toolTexture(label, color), metalness: 0.30, roughness: 0.14,
        clearcoat: 1, clearcoatRoughness: 0.06, reflectivity: 1, envMapIntensity: 1.1,
        transparent: true, opacity: 1
      });
      var edge = new THREE.MeshPhysicalMaterial({
        color: 0x0b1a22, metalness: 0.55, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: .9
      });
      return new THREE.Mesh(geo, [edge, edge, edge, edge, face, face]);
    }
    function buildToolGroup(defs) {
      var g = new THREE.Group();
      defs.forEach(function (d) {
        var t = buildToolTile(d.label, d.color, d.size);
        t.position.set(d.x, d.y, d.z || 0);
        /* gentle tilt only: a hard angle pushed the label off the tile's optical centre */
        t.rotation.set((d.rx || 0) * 0.6, (d.ry || 0) * 0.45, (d.rz || 0) * 0.45);
        t.userData.base = { x: d.x, y: d.y, z: d.z || 0, rx: d.rx || 0, ry: d.ry || 0, rz: d.rz || 0, size: d.size };
        g.add(t);
      });
      return g;
    }

    /* every tool Ahmed works in: Adobe suite, Behance, and the AI models */
    var C = {
      Ps: '#31a8ff', Ai: '#ff9a00', Ae: '#9999ff', Pr: '#9999ff', Id: '#ff3366', Lr: '#31a8ff',
      Ln: '#9ad6ff', Au: '#00e4bb', Ic: '#44d62c', Xd: '#ff61f6', Fg: '#a259ff', Be: '#1769ff',
      GPT: '#10a37f', Cl: '#d97757', Gm: '#8ab4f8', Rw: '#9be7ff', Kl: '#4da3ff', Ma: '#e6d3a3',
      Ag: '#b48cff', Fl: '#ff7a59'
    };
    var toolsA = buildToolGroup([
      { label: 'Ps', color: C.Ps, size: 1.06, x: -0.44, y: 0.30, z: 0.10, rz: 0.10, ry: -0.14 },
      { label: 'Ai', color: C.Ai, size: 0.96, x: 0.34, y: -0.08, z: 0.32, rz: -0.08, ry: 0.12 },
      { label: 'Lr', color: C.Lr, size: 0.80, x: 0.64, y: 0.62, z: -0.08, rz: 0.16, ry: -0.18 },
      { label: 'Ae', color: C.Ae, size: 0.74, x: -0.80, y: -0.58, z: -0.18, rz: -0.14, ry: 0.16 },
      { label: 'Pr', color: C.Pr, size: 0.68, x: 0.06, y: 0.92, z: -0.34, rz: 0.06, ry: -0.08 },
      { label: 'Id', color: C.Id, size: 0.62, x: -0.12, y: -0.96, z: 0.06, rz: 0.12, ry: 0.10 }
    ]);
    var toolsB = buildToolGroup([
      { label: 'Ln', color: C.Ln, size: 0.52, x: -0.16, y: 1.02, z: 0.10, rz: 0.08, ry: -0.14 },
      { label: 'Au', color: C.Au, size: 0.46, x: 0.22, y: 0.62, z: -0.10, rz: -0.07, ry: 0.12 },
      { label: 'Ic', color: C.Ic, size: 0.44, x: -0.10, y: 0.22, z: 0.12, rz: 0.10, ry: -0.10 },
      { label: 'Xd', color: C.Xd, size: 0.42, x: 0.20, y: -0.16, z: -0.08, rz: -0.09, ry: 0.14 },
      { label: 'Fg', color: C.Fg, size: 0.40, x: -0.08, y: -0.54, z: 0.08, rz: 0.07, ry: -0.12 },
      { label: 'B\u0113', color: C.Be, size: 0.46, x: 0.22, y: -0.92, z: -0.12, rz: -0.08, ry: 0.10 },
      { label: 'Fl', color: C.Fl, size: 0.38, x: -0.04, y: -1.28, z: 0.06, rz: 0.06, ry: -0.08 }
    ]);
    var toolsC = buildToolGroup([
      { label: 'GPT', color: C.GPT, size: 0.98, x: -0.38, y: 0.26, z: 0.08, rz: 0.09, ry: -0.12 },
      { label: 'Cl', color: C.Cl, size: 0.88, x: 0.30, y: -0.14, z: 0.30, rz: -0.09, ry: 0.12 },
      { label: 'Gm', color: C.Gm, size: 0.76, x: 0.60, y: 0.58, z: -0.10, rz: 0.14, ry: -0.16 },
      { label: 'Rw', color: C.Rw, size: 0.70, x: -0.76, y: -0.54, z: -0.16, rz: -0.13, ry: 0.15 },
      { label: 'Kl', color: C.Kl, size: 0.64, x: 0.02, y: 0.88, z: -0.30, rz: 0.07, ry: -0.07 },
      { label: 'Ma', color: C.Ma, size: 0.60, x: -0.12, y: -0.90, z: 0.04, rz: 0.10, ry: 0.09 },
      { label: 'Ag', color: C.Ag, size: 0.58, x: 0.78, y: -0.58, z: -0.24, rz: -0.10, ry: 0.18 }
    ]);
    scene.add(toolsA); scene.add(toolsB); scene.add(toolsC);

    /* a slow field of glowing stars behind every section */
    var starField = (function () {
      var g = new THREE.Group();
      /* a round glow sprite: soft core, wide halo, no hard edge */
      var sprite = (function () {
        var c = document.createElement('canvas'); c.width = c.height = 64;
        var x = c.getContext('2d');
        var gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(.16, 'rgba(236,251,255,.96)');
        gr.addColorStop(.34, 'rgba(165,243,252,.55)');
        gr.addColorStop(.62, 'rgba(56,189,248,.16)');
        gr.addColorStop(1, 'rgba(56,189,248,0)');
        x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 32, 0, 7); x.fill();
        var t = new THREE.CanvasTexture(c);
        t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
        return t;
      })();
      var mats = [];
      function layer(count, spread, zNear, zFar, size, color, op, twinkle) {
        var geo = new THREE.BufferGeometry();
        var p = new Float32Array(count * 3), ph = new Float32Array(count), sz = new Float32Array(count);
        for (var i = 0; i < count; i++) {
          p[i * 3] = (Math.random() - 0.5) * spread;
          p[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.78;
          p[i * 3 + 2] = zNear + Math.random() * (zFar - zNear);
          ph[i] = Math.random() * 6.2832;
          sz[i] = 0.42 + Math.random() * 1.25;
        }
        geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
        var mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 }, uTex: { value: sprite }, uSize: { value: size },
            uColor: { value: new THREE.Color(color) }, uOpacity: { value: op }, uTwinkle: { value: twinkle }
          },
          vertexShader: [
            'attribute float aPhase; attribute float aSize;',
            'uniform float uTime, uSize, uTwinkle;',
            'varying float vA;',
            'void main() {',
            '  vA = 0.45 + 0.55 * sin(uTime * uTwinkle + aPhase);',
            '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
            '  gl_PointSize = min(72.0, uSize * aSize * (300.0 / -mv.z));',
            '  gl_Position = projectionMatrix * mv;',
            '}'
          ].join('\n'),
          fragmentShader: [
            'uniform sampler2D uTex; uniform vec3 uColor; uniform float uOpacity;',
            'varying float vA;',
            'void main() {',
            '  vec4 t = texture2D(uTex, gl_PointCoord);',
            '  if (t.a < 0.01) discard;',
            '  gl_FragColor = vec4(uColor * (0.75 + 0.45 * vA), 1.0) * vec4(1.0, 1.0, 1.0, t.a) * vA * uOpacity;',
            '}'
          ].join('\n'),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        });
        var pts = new THREE.Points(geo, mat);
        pts.userData.base = op;
        mats.push(mat);
        g.add(pts);
        return pts;
      }
      layer(520, 30, -18, -6, 0.22, 0xa5f3fc, 0.95, 0.55);
      layer(300, 24, -11, -2, 0.34, 0x7dd3fc, 0.80, 0.85);
      layer(170, 20, -7, 2, 0.50, 0xe6f7ff, 0.70, 1.15);
      g.userData.mats = mats;
      scene.add(g);
      return g;
    })();

    /* the montage furniture that lives in the black space around the showreel */
    var reelScene = new THREE.Group();
    (function buildReelScene() {
      var kfMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 1.1, metalness: 0.9, roughness: 0.2 });
      var spin = [];
      for (var i = 0; i < 7; i++) {
        var d = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), kfMat);
        var side = i % 2 ? 1 : -1;
        d.position.set(side * (1.62 + (i % 3) * 0.34), 1.22 - i * 0.42, -0.7 + (i % 3) * 0.45);
        d.userData.spin = 0.5 + (i % 4) * 0.35;
        d.userData.kind = 'kf';
        spin.push(d); reelScene.add(d);
      }
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.05, 0.50, -0.2), new THREE.Vector3(-2.45, 0.82, -0.5),
        new THREE.Vector3(-2.95, 1.08, -0.3), new THREE.Vector3(-2.15, 1.24, -0.6)
      ]);
      reelScene.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 70, 0.012, 8, false),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0b6b80, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.3 })
      ));
      var cardMat = new THREE.MeshPhysicalMaterial({ color: 0x081820, metalness: 0.45, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.92 });
      var edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
      for (var k = 0; k < 3; k++) {
        var w = 0.32, h = 0.56;
        var card = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.018), cardMat);
        card.position.set(2.0 + (k % 2) * 0.30, 0.95 - k * 0.88, -0.9 - k * 0.25);
        card.rotation.set(0.12, -0.55, 0.1 + k * 0.04);
        card.userData.kind = 'card';
        reelScene.add(card);
        var wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, 0.018)), edgeMat);
        wire.position.copy(card.position); wire.rotation.copy(card.rotation);
        wire.userData.kind = 'card';
        reelScene.add(wire);
      }
      var bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.016, 0.016), new THREE.MeshStandardMaterial({ color: 0x0e7490, metalness: 0.6, roughness: 0.45 }));
      bar.position.set(0, -1.52, -1.0); bar.userData.kind = 'bar'; reelScene.add(bar);
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.17, 0.028), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1.2 }));
      head.position.set(-1.05, -1.52, -1.0); head.userData.kind = 'bar'; reelScene.add(head);
      reelScene.userData.head = head;
      reelScene.userData.spin = spin;
      scene.add(reelScene);
    })();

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
      var mats = obj.userData._mats;
      if (!mats) {
        mats = obj.userData._mats = [];
        obj.traverse(function (o) {
          if (o.material && o.material.transparent && o.material.opacity !== undefined) mats.push(o.material);
        });
      }
      for (var i = 0; i < mats.length; i++) mats[i].opacity = st.o * 0.95;
    }

    var prog = 0, target = 0;
    /* prefers-reduced-motion keeps the same rig at a fraction of the travel */
    var amp = reduced ? 0.16 : 1;
    var scroller = document.scrollingElement || document.documentElement;
    function scrollTop() { return window.pageYOffset || scroller.scrollTop || 0; }
    function scrollProgress() {
      var max = scroller.scrollHeight - innerHeight;
      return max > 0 ? clamp(scrollTop() / max, 0, 1) : 0;
    }
    /* sections are measured on resize only: the frame loop never reads layout */
    var secs = [];
    function measureSections() {
      secs = [].slice.call(document.querySelectorAll('[data-lv]')).map(function (el) {
        var top = 0, n = el;
        while (n) { top += n.offsetTop; n = n.offsetParent; }
        return { el: el, name: el.getAttribute('data-lv'), top: top, h: el.offsetHeight || 1, vis: true };
      });
    }
    measureSections();
    if ('IntersectionObserver' in window) {
      var secObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          for (var i = 0; i < secs.length; i++) if (secs[i].el === en.target) secs[i].vis = en.isIntersecting;
        });
      }, { rootMargin: '25% 0px 25% 0px', threshold: 0 });
      secs.forEach(function (s) { secObs.observe(s.el); });
    }

    function resize() {
      measureSections();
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
      if (document.hidden) return;
      var t = (now - t0) / 1000;
      target = scrollProgress();
      prog = mix(prog, target, 0.08);
      var lensSt = sample(K.lens, prog);
      var reelSt = sample(K.reel, prog);
      var clapSt = sample(K.clapper, prog);
      apply(toolsA, lensSt, Math.sin(t * 0.35) * 0.08);
      /* keep the hero tool cluster clear of the headline at every width */
      var vw = innerWidth;
      var tScale = vw < 1150 ? 0.70 : (vw < 1300 ? 0.90 : 1);
      var tPush = vw < 1150 ? 0.10 : (vw < 1300 ? 0.40 : 0.36);
      toolsA.scale.multiplyScalar(tScale);
      toolsA.position.x += tPush;
      toolsA.position.y += 0.14;
      apply(toolsB, reelSt, 0);
      apply(toolsC, clapSt, 0);
      /* only the section that owns an object shows it (cached offsets, no layout read) */
      var st = scrollTop(), mid = st + innerHeight * 0.5, active = secs[0] || null;
      for (var si = 0; si < secs.length; si++) { if (secs[si].top <= mid) active = secs[si]; }
      var name = active ? active.name : 'hero';
      var ap = active ? clamp((st + innerHeight - active.top) / (innerHeight + active.h), 0, 1) : 0;
      var wide = innerWidth >= 900;
      starField.rotation.z = t * 0.012 * amp;
      starField.children.forEach(function (pts, i) {
        /* nearer layers travel further: that difference is what reads as depth */
        var depth = 0.5 + i * 0.8;
        pts.position.y = Math.sin(t * 0.09) * 0.18 + (prog - 0.5) * depth * 1.9 * amp;
        pts.position.x = Math.sin(prog * 4 + i * 1.6) * 0.12 * depth * amp;
        var u = pts.material.uniforms;
        u.uTime.value = t;
        u.uOpacity.value = pts.userData.base * (0.80 + 0.20 * Math.sin(t * (0.35 + i * 0.28) + i));
      });
      reelScene.visible = name === 'reel' && cReel > 0.45;
      if (reelScene.visible && active) {
        var rp = ap;
        reelScene.position.y = (rp - 0.5) * 0.85;
        reelScene.rotation.y = (rp - 0.5) * 0.55;
        reelScene.userData.spin.forEach(function (d, i) {
          d.rotation.x = t * d.userData.spin * 0.6 + i;
          d.rotation.y = t * d.userData.spin * 0.45;
          if (!wide) {
            /* phones: the furniture would sit off-screen, so the keyframes gather above and below the reel */
            /* beside the vertical frame, never over the two words */
            var leftSide = i < 3;
            d.position.set(leftSide ? -0.62 : 0.62, leftSide ? (0.52 - i * 0.52) : (0.60 - (i - 3) * 0.40), -0.4);
          }
        });
        reelScene.children.forEach(function (o) {
          if (o.userData.kind && o.userData.kind !== 'kf') o.visible = wide;
        });
        reelScene.userData.head.position.x = -1.15 + rp * 2.3;
      }
      /* a group only shows while its own section still fills the frame: nothing rides over the next section's text */
      function cover(secName) {
        for (var q = 0; q < secs.length; q++) {
          if (secs[q].name !== secName) continue;
          var s0 = secs[q];
          var ov = Math.min(st + innerHeight, s0.top + s0.h) - Math.max(st, s0.top);
          return ov / innerHeight;
        }
        return 0;
      }
      var cHero = cover('hero'), cReel = cover('reel'), cAbout = cover('about'), cCta = cover('cta');
      toolsA.visible = wide ? (name === 'hero' && lensSt.o > 0.01 && cHero > 0.45) : (name === 'hero' && lensSt.o > 0.01 && cHero > 0.75);
      toolsB.visible = wide && name === 'about' && cAbout > 0.45;
      toolsC.visible = wide && name === 'cta' && cCta > 0.35;
      /* the about and cta clusters ride the scroll: they climb and turn as their section passes */
      if (wide && active) {
        var sp = ap;
        var drift = (sp - 0.5) * 1.25;
        if (toolsB.visible) {
          toolsB.scale.setScalar(1);
          toolsB.position.set(2.14, 0.10 - drift * 0.9, -0.55);
          toolsB.rotation.set(0.05, drift * 0.8, drift * 0.08);
        }
        if (toolsC.visible) {
          toolsC.scale.setScalar(1);
          toolsC.position.set(1.40, 0.20 - drift, -0.55);
          toolsC.rotation.set(0.04, drift * 0.9, drift * 0.10);
        }
      }
      if (!wide) {
        /* phones: the hero cluster becomes a tidy two-row shelf clear of the copy */
        toolsA.scale.setScalar(0.60);
        toolsA.rotation.set(0, 0, 0);
        toolsA.position.set(0, -0.92 + Math.sin(t * 0.6) * 0.02, -0.5);
        toolsA.children.forEach(function (tl, i) {
          var per = 3, row = Math.floor(i / per), col = i % per;
          var cnt = Math.min(per, toolsA.children.length - row * per);
          var bx = (col - (cnt - 1) / 2) * 0.78;
          tl.position.set(bx, 0.42 - row * 0.80, (i % 2 ? 0.18 : -0.18));
          tl.rotation.set(0, bx * 0.30, bx * 0.10);
        });
      } else {
        toolsA.position.y += Math.sin(t * 0.6) * 0.02;
      }
      /* scroll-driven camera: dolly in, lift and a breath of roll as the page travels */
      var camZ = 5.2 - prog * 1.05 * amp;
      var camY = -prog * 0.22 * amp;
      var camX = Math.sin(prog * Math.PI) * 0.18 * amp;
      camera.position.x = mix(camera.position.x, camX, 0.10);
      camera.position.y = mix(camera.position.y, camY, 0.10);
      camera.position.z = mix(camera.position.z, camZ, 0.10);
      camera.rotation.x = mix(camera.rotation.x, -prog * 0.055 * amp, 0.10);
      camera.rotation.z = mix(camera.rotation.z, Math.sin(prog * Math.PI * 2) * 0.012 * amp, 0.10);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);
    window.scene3d = scene3d = { scene: scene, camera: camera, renderer: renderer, tools: { A: toolsA, B: toolsB, C: toolsC } };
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
    if (!frames.length) return;
    var n = frames.length;
    /* a second copy of the set makes the loop seamless */
    track.insertAdjacentHTML('beforeend', track.innerHTML);
    var step = 0, setW = 0, pos = 0, drag = 0, dragging = false, startX = 0, lastT = 0;
    var SPEED = 34; /* px per second, the strip always travels */
    function measure() {
      var f = frames[0];
      var cs = getComputedStyle(track);
      var g = parseFloat(cs.columnGap || cs.gap) || 0;
      var w = f.getBoundingClientRect().width;
      if (w > 1) { step = w + g; setW = step * n; }
    }
    measure();
    addEventListener('resize', measure);
    addEventListener('load', measure);
    track.addEventListener('pointerdown', function (e) {
      dragging = true; startX = e.clientX; drag = 0;
      if (track.setPointerCapture) { try { track.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      drag = -(e.clientX - startX);
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false; pos += drag; drag = 0;
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('pointerleave', endDrag);
    function tick(now) {
      requestAnimationFrame(tick);
      if (!setW) measure();
      if (!lastT) lastT = now;
      var dt = Math.min(64, now - lastT) / 1000;
      lastT = now;
      if (!setW) return;
      var r = sec.getBoundingClientRect();
      var p = clamp(-r.top / (r.height * 0.85), 0, 1);
      if (!dragging) pos += SPEED * dt;
      var total = pos + drag + p * setW * 0.5;
      var off = ((total % setW) + setW) % setW;
      track.style.transform = 'translate3d(' + (-off).toFixed(2) + 'px,0,0)';
      if (count) {
        var idx = (Math.round(off / step) % n) + 1;
        count.textContent = ('0' + idx).slice(-2);
      }
    }
    requestAnimationFrame(tick);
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
    if (!stats) return;
    var els = $$('[data-count]', stats).map(function (el) {
      return { el: el, end: parseInt(el.dataset.count, 10) || 0, pad: parseInt(el.dataset.pad, 10) || 0, cur: -1 };
    });
    if (!els.length) return;
    var sc = document.scrollingElement || document.documentElement;
    var statsTop = 0, statsH = 1;
    function measure() {
      var top = 0, n = stats;
      while (n) { top += n.offsetTop; n = n.offsetParent; }
      statsTop = top; statsH = stats.offsetHeight || 1;
    }
    measure();
    addEventListener('resize', measure);
    (function tick() {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      var st = window.pageYOffset || sc.scrollTop || 0;
      /* 0 while the block is still below the fold, 1 once it has climbed into the upper third;
         the same number runs backwards when the page scrolls back up */
      var raw = (st + innerHeight * 0.90 - statsTop) / (innerHeight * 0.62);
      var p = raw < 0 ? 0 : (raw > 1 ? 1 : raw);
      p = p * p * (3 - 2 * p);
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        var v = Math.round(e.end * p);
        if (v === e.cur) continue;
        e.cur = v;
        var s = String(v);
        while (s.length < e.pad) s = '0' + s;
        e.el.textContent = s;
      }
    })();
  })();

  /* ---------------------------------------------------------------- every word rides the scroll */
  (function scrollWords() {
    if (reduced || !document.createTreeWalker) return;
    var sc = document.scrollingElement || document.documentElement;
    function splitWords(el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) if (n.nodeValue && n.nodeValue.trim()) nodes.push(n);
      var out = [];
      nodes.forEach(function (node) {
        var parts = node.nodeValue.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span'); w.className = 'lv-w';
          var i2 = document.createElement('i'); i2.textContent = part;
          w.appendChild(i2); frag.appendChild(w); out.push(i2);
        });
        node.parentNode.replaceChild(frag, node);
      });
      return out;
    }
    var blocks = [];
    $$('[data-lv]').forEach(function (sec) {
      /* the hero and the closing slate carry their own intro animation */
      if (sec.getAttribute('data-lv') === 'hero' || sec.getAttribute('data-lv') === 'cta') return;
      $$('h2,h3,h4,p', sec).forEach(function (el) {
        if (el.closest('.lv-hero__title') || el.closest('.lv-cta__title')) return;
        if (el.closest('.lv-player') || el.closest('.lv-nav')) return;
        if (el.closest('.lv-strip')) return;
        var words = splitWords(el);
        if (words.length) blocks.push({ el: el, words: words, top: 0, h: 1, last: -1 });
      });
    });
    if (!blocks.length) return;
    function measure() {
      blocks.forEach(function (b) {
        var top = 0, n = b.el;
        while (n) { top += n.offsetTop; n = n.offsetParent; }
        b.top = top; b.h = b.el.offsetHeight || 1;
      });
    }
    measure();
    addEventListener('resize', measure);
    setTimeout(measure, 1200);
    (function tick() {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      var st = window.pageYOffset || sc.scrollTop || 0, vh = innerHeight;
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        /* enters early and stays open: no closing, no fading on the way out */
        /* the reveal finishes within the first ~16% of entry, so the words are already readable as the block lands */
        var raw = (st + vh - b.top) / (vh * 0.16);
        if (raw <= -0.2) continue;
        var p = raw < 0 ? 0 : (raw > 1 ? 1 : raw);
        if (b.done && p < 1) p = 1;
        if (p >= 1) b.done = true;
        /* fully out of frame: allow it to play again next time */
        if (st > b.top + b.h + vh * 0.4 || st + vh < b.top - vh * 0.4) b.done = false;
        var q = Math.round(p * 40) / 40;
        if (q === b.last) continue;
        b.last = q;
        var step = 0.55 / Math.max(1, b.words.length);
        for (var k = 0; k < b.words.length; k++) {
          var t = (q - k * step) / 0.45;
          t = t < 0 ? 0 : (t > 1 ? 1 : t);
          t = t * t * (3 - 2 * t);
          var s2 = b.words[k].style;
          s2.setProperty('--y', ((1 - t) * 108).toFixed(1) + '%');
          s2.setProperty('--o', t.toFixed(2));
        }
      }
    })();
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

  /* ---------------------------------------------------------------- phone nav: steps out of the way while reading */
  (function navAutoHide() {
    var nav = $('.lv-nav');
    if (!nav) return;
    var last = scrollY, hidden = false;
    nav.style.transition = 'transform .32s ease';
    function onScroll() {
      if (innerWidth >= 900) {
        if (hidden) { nav.style.transform = ''; hidden = false; }
        last = scrollY; return;
      }
      var y = scrollY;
      if (y > last + 6 && y > 120 && !hidden) { nav.style.transform = 'translateY(-110%)'; hidden = true; }
      else if (y < last - 6 && hidden) { nav.style.transform = ''; hidden = false; }
      last = y;
    }
    addEventListener('scroll', onScroll, { passive: true });
  })();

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

  /* ---------------------------------------------------------------- light trails (scroll only, own layer) */
  (function trails() {
    var wrap = document.getElementById('lv-trails');
    if (!wrap) return;
    var els = [].slice.call(wrap.querySelectorAll('i'));
    if (!els.length) return;
    function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function mx(a, b, t) { return a + (b - a) * t; }
    var amp = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
    var yTop = [14, 34, 58, 72, 88, 46], speed = [0.55, 0.95, 1.40, 0.72, 1.15, 0.42];
    var ang = [-13, 9, -6, 16, -11, 4];
    var scroller = document.scrollingElement || document.documentElement;
    function top() { return window.pageYOffset || scroller.scrollTop || 0; }
    var p = 0, tp = 0;
    (function tick() {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      var max = scroller.scrollHeight - innerHeight;
      tp = max > 0 ? cl(top() / max, 0, 1) : 0;
      p = mx(p, tp, 0.10);
      for (var i = 0; i < els.length; i++) {
        var travel = (p * speed[i] * 240 * amp + i * 41) % 210;
        var x = -55 + travel;
        var fade = Math.sin(Math.min(1, Math.max(0, travel / 210)) * Math.PI);
        els[i].style.transform = 'translate3d(' + x + 'vw,' + (yTop[i] + Math.sin(p * 5 + i) * 3) + 'vh,0) rotate(' + ang[i] + 'deg)';
        els[i].style.opacity = (0.34 * fade).toFixed(3);
      }
    })();
  })();
