/**
 * ZAEVI — Maison 3D
 *
 * 1. Hero silk: a live WebGL scene of draped crimson satin with drifting champagne dust,
 *    shown only in the homepage banner. It follows the pointer, ripples when clicked and
 *    pauses when off screen. For visitors who prefer reduced motion it is drawn once and
 *    stays still. Without WebGL the banner keeps its CSS silk gradient.
 * 2. Coverflow: the New Season pieces on a 3D carousel that can be dragged, swiped,
 *    stepped with the arrow keys or buttons, and that flows continuously on its own until the visitor
 *    clicks a card (resting the cursor on the front card pauses it).
 * 3. Hero installation: real product photographs, framed and labelled, hung at different
 *    depths in front of the silk like a gallery installation. They are photographs, shown
 *    as photographs (not 3D models of the garments). Each links to its product page.
 * 4. House Signatures: the homepage grid shows the house-edit pieces in an editorial
 *    layout, so it does not repeat the New Season pieces of the coverflow.
 *
 * Site Studio drives the silk through window.zaeviStage.setLook(look):
 *   look.accent     rouge | sapphire | emerald | amber   (silk colour)
 *   look.silkColor  silk | monolith                      (brand colour or noir)
 *   look.motion     still | calm | normal | lively       (also the installation's drift)
 *   look.silkEnabled false hides the silk and shows the gradient instead.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var doc = document;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Studio can publish a look before the scene exists; the latest one is kept here.
  var pendingLook = null;
  var stage = null;
  var installation = null;
  window.zaeviStage = {
    setLook: function (look) {
      pendingLook = look || {};
      if (stage) stage.setLook(pendingLook);
      if (installation) installation.setMotion(pendingLook.motion);
    },
    ripple: function (x, y, strength) {
      if (stage) stage.ripple(x, y, strength);
    },
  };

  function webglAvailable() {
    try {
      var c = doc.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. Hero silk
  // ---------------------------------------------------------------------------
  var SILK_VERTEX = [
    'uniform float uTime, uPointerAmp, uRippleTime, uRippleAmp;',
    'uniform vec2 uPointer, uRippleOrigin;',
    'varying vec3 vWorld;',
    'varying vec3 vNormalW;',
    'varying float vFold;',
    'vec3 permute(vec3 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }',
    'float snoise(vec2 v){',
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);',
    '  vec2 i = floor(v + dot(v, C.yy));',
    '  vec2 x0 = v - i + dot(i, C.xx);',
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  vec4 x12 = x0.xyxy + C.xxzz;',
    '  x12.xy -= i1;',
    '  i = mod(i, 289.0);',
    '  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));',
    '  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);',
    '  m = m * m; m = m * m;',
    '  vec3 x = 2.0 * fract(p * C.www) - 1.0;',
    '  vec3 h = abs(x) - 0.5;',
    '  vec3 ox = floor(x + 0.5);',
    '  vec3 a0 = x - ox;',
    '  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);',
    '  vec3 g;',
    '  g.x = a0.x * x0.x + h.x * x0.y;',
    '  g.yz = a0.yz * x12.xz + h.yz * x12.yw;',
    '  return 130.0 * dot(m, g);',
    '}',
    // Long diagonal folds with a slowly wandering phase, so they read as draped satin.
    'float fold(vec2 p){',
    '  float t = uTime * 0.075;',
    '  float across = p.x * 0.8 + p.y * 0.6;',
    '  float along = -p.x * 0.6 + p.y * 0.8;',
    '  float wander = snoise(vec2(along * 0.07 + t * 0.5, across * 0.045 - t * 0.3)) * 2.4;',
    '  float h = sin(across * 0.46 + wander + t * 1.5) * 1.15;',
    '  h += sin(across * 0.93 + wander * 1.6 - t * 1.1 + 1.3) * 0.46;',
    '  h += snoise(vec2(across * 0.2 - t * 0.4, along * 0.1 + t * 0.2)) * 0.34;',
    '  float d = distance(p, uPointer);',
    '  h += uPointerAmp * exp(-d * d * 0.16) * sin(d * 1.9 - uTime * 1.6) * 0.55;',
    '  if (uRippleAmp > 0.001) {',
    '    float front = distance(p, uRippleOrigin) - uRippleTime * 7.0;',
    '    h += uRippleAmp * exp(-front * front * 0.22) * sin(front * 1.7) * 0.7;',
    '  }',
    '  return h;',
    '}',
    'void main(){',
    '  vec3 pos = position;',
    '  const float e = 0.12;',
    '  float h = fold(pos.xy);',
    '  vec3 n = normalize(vec3(h - fold(pos.xy + vec2(e, 0.0)), h - fold(pos.xy + vec2(0.0, e)), e));',
    '  pos.z += h;',
    '  vec4 world = modelMatrix * vec4(pos, 1.0);',
    '  vWorld = world.xyz;',
    '  vNormalW = normalize(mat3(modelMatrix) * n);',
    '  vFold = h;',
    '  gl_Position = projectionMatrix * viewMatrix * world;',
    '}',
  ].join('\n');

  var SILK_FRAGMENT = [
    'precision highp float;',
    'uniform vec3 uDeep, uBase, uSheen, uGlint, uFloor;',
    'uniform vec2 uRes, uFocus;',
    'varying vec3 vWorld;',
    'varying vec3 vNormalW;',
    'varying float vFold;',
    'void main(){',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 V = normalize(cameraPosition - vWorld);',
    '  vec3 L1 = normalize(vec3(0.5, 0.62, 0.62));',
    '  vec3 L2 = normalize(vec3(-0.75, -0.3, 0.55));',
    '  float wrap = clamp(dot(N, L1) * 0.6 + 0.4, 0.0, 1.0);',
    '  float n1 = max(dot(N, normalize(L1 + V)), 0.0);',
    '  float n2 = max(dot(N, normalize(L2 + V)), 0.0);',
    '  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);',
    // Satin: a wide soft lobe carries the fold, a tight champagne lobe adds the glint.
    '  vec3 c = mix(uDeep, uBase, wrap * wrap * wrap);',
    '  c += uSheen * pow(n1, 18.0) * 0.7 + uGlint * pow(n1, 160.0) * 0.26;',
    '  c += uGlint * pow(n2, 34.0) * 0.07 + uBase * fres * 0.2;',
    '  c *= 0.55 + 0.45 * smoothstep(-1.3, 1.2, vFold);',
    // Light gathers at the focus point, leaving the headline side in shadow.
    '  vec2 uv = gl_FragCoord.xy / uRes;',
    '  c *= mix(0.32, 1.0, smoothstep(1.1, 0.15, distance(uv, uFocus)));',
    '  c = c / (1.0 + c * 0.4);',
    '  vec3 g = pow(c, vec3(1.0 / 2.2));',
    '  gl_FragColor = vec4(uFloor + g, 1.0);',
    '}',
  ].join('\n');

  // sRGB values; converted to linear when applied.
  var PALETTES = {
    rouge: { deep: 0x0e0504, base: 0x6c0611, sheen: 0xb0122a, glint: 0xf1d6b4 },
    sapphire: { deep: 0x04060c, base: 0x13284e, sheen: 0x2c4e8e, glint: 0xe0e7f2 },
    emerald: { deep: 0x030907, base: 0x113a2c, sheen: 0x226c56, glint: 0xe2eee4 },
    amber: { deep: 0x0b0704, base: 0x4c371b, sheen: 0x977244, glint: 0xf6e5c8 },
    noir: { deep: 0x050404, base: 0x1d1815, sheen: 0x564b43, glint: 0xf1e3d0 },
  };
  var MOTION_SPEEDS = { still: 0, calm: 0.5, normal: 1, lively: 1.6 };

  function paletteFor(look) {
    if (look && look.silkColor === 'monolith') return PALETTES.noir;
    return PALETTES[look && look.accent] || PALETTES.rouge;
  }

  function initHeroSilk() {
    var hero = doc.querySelector('.home-page .hero');
    if (!hero || !window.THREE || !webglAvailable()) return null;
    var THREE = window.THREE;

    var canvas = doc.createElement('canvas');
    canvas.className = 'hero-silk';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
      canvas.remove();
      return null;
    }
    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.6));
    renderer.setClearColor(0x171311, 1);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.NoToneMapping;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(0, 0, 12);

    var linear = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); };
    var initial = paletteFor(pendingLook);
    var uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerAmp: { value: 0 },
      uRippleOrigin: { value: new THREE.Vector2(0, 0) },
      uRippleTime: { value: 0 },
      uRippleAmp: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uFocus: { value: new THREE.Vector2(0.68, 0.58) },
      uFloor: { value: linear(0x0a0706) },
      uDeep: { value: linear(initial.deep) },
      uBase: { value: linear(initial.base) },
      uSheen: { value: linear(initial.sheen) },
      uGlint: { value: linear(initial.glint) },
    };
    var target = { uDeep: uniforms.uDeep.value.clone(), uBase: uniforms.uBase.value.clone(), uSheen: uniforms.uSheen.value.clone(), uGlint: uniforms.uGlint.value.clone() };

    var segments = small ? [110, 72] : [220, 140];
    var silk = new THREE.Mesh(new THREE.PlaneGeometry(38, 25, segments[0], segments[1]), new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: SILK_VERTEX,
      fragmentShader: SILK_FRAGMENT,
      toneMapped: false,
    }));
    silk.rotation.x = -0.38;
    silk.rotation.z = 0.12;
    silk.position.z = -3;
    silk.frustumCulled = false;
    scene.add(silk);

    // Champagne dust drifting in front of the silk gives the scene depth.
    var dustCount = small ? 46 : 96;
    var dustPositions = new Float32Array(dustCount * 3);
    var dustSeeds = new Float32Array(dustCount);
    for (var i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 22;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      dustPositions[i * 3 + 2] = Math.random() * 7 - 2;
      dustSeeds[i] = Math.random() * Math.PI * 2;
    }
    var dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    var dot = doc.createElement('canvas');
    dot.width = dot.height = 48;
    var ctx = dot.getContext('2d');
    var grad = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    grad.addColorStop(0, 'rgba(255,244,226,1)');
    grad.addColorStop(0.35, 'rgba(232,206,170,.45)');
    grad.addColorStop(1, 'rgba(216,195,165,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 48, 48);
    var dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
      size: 0.1,
      map: new THREE.CanvasTexture(dot),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }));
    scene.add(dust);

    // ---- Sizing ----
    var width = 1;
    var height = 1;
    function resize() {
      width = Math.max(1, hero.clientWidth);
      height = Math.max(1, hero.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Narrow screens see a closer crop, so the folds stay large.
      camera.position.z = camera.aspect < 0.8 ? 9.5 : 12;
      camera.updateProjectionMatrix();
      var buf = new THREE.Vector2();
      renderer.getDrawingBufferSize(buf);
      uniforms.uRes.value.copy(buf);
      uniforms.uFocus.value.set(camera.aspect < 0.8 ? 0.6 : 0.68, camera.aspect < 0.8 ? 0.7 : 0.58);
      if (!running) renderFrame();
    }

    // ---- Pointer: the silk lifts under the pointer, and the camera leans ----
    var raycaster = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    var pointerIn = false;
    var lean = { x: 0, y: 0 };
    var leanTarget = { x: 0, y: 0 };
    function toSilk(clientX, clientY) {
      var r = hero.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      var hit = raycaster.intersectObject(silk)[0];
      return hit ? silk.worldToLocal(hit.point.clone()) : null;
    }
    hero.addEventListener('pointermove', function (e) {
      if (reducedMotion) return;
      pointerIn = true;
      var p = toSilk(e.clientX, e.clientY);
      if (p) uniforms.uPointer.value.set(p.x, p.y);
      leanTarget.x = ndc.x;
      leanTarget.y = ndc.y;
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      pointerIn = false;
      leanTarget.x = 0;
      leanTarget.y = 0;
    });
    hero.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      ripple(e.clientX, e.clientY, 1);
    });

    function ripple(clientX, clientY, strength) {
      if (reducedMotion) return;
      var p = toSilk(clientX, clientY);
      if (!p) return;
      uniforms.uRippleOrigin.value.set(p.x, p.y);
      uniforms.uRippleTime.value = 0;
      uniforms.uRippleAmp.value = Math.min(1.6, strength || 1);
      if (!running) start();
    }

    // ---- Loop ----
    // Reduced motion: speed 0, so the loop draws one frame and stops (as Studio's "still").
    var GENTLE = reducedMotion ? 0 : 1;
    var speed = GENTLE;
    var time = 6;
    var last = 0;
    var running = false;
    var raf = 0;
    var visible = true;
    var enabled = true;

    function renderFrame() {
      uniforms.uTime.value = time;
      renderer.render(scene, camera);
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      time += dt * speed;

      uniforms.uPointerAmp.value += ((pointerIn ? 1 : 0) - uniforms.uPointerAmp.value) * 0.05;
      if (uniforms.uRippleAmp.value > 0.001) {
        uniforms.uRippleTime.value += dt;
        uniforms.uRippleAmp.value *= 0.985;
      }
      ['uDeep', 'uBase', 'uSheen', 'uGlint'].forEach(function (k) { uniforms[k].value.lerp(target[k], 0.05); });

      // The camera leans with the pointer and drifts back as the page scrolls away.
      lean.x += (leanTarget.x - lean.x) * 0.04;
      lean.y += (leanTarget.y - lean.y) * 0.04;
      var scrolled = Math.min(1, window.scrollY / Math.max(1, height));
      camera.position.x = lean.x * 0.7;
      camera.position.y = lean.y * 0.45 - scrolled * 1.2;
      camera.lookAt(0, -scrolled * 0.6, 0);

      var pos = dustGeometry.attributes.position.array;
      for (var j = 0; j < dustCount; j++) {
        pos[j * 3 + 1] += dt * speed * 0.12;
        pos[j * 3] += Math.sin(time * 0.4 + dustSeeds[j]) * dt * 0.05;
        if (pos[j * 3 + 1] > 7) pos[j * 3 + 1] = -7;
      }
      dustGeometry.attributes.position.needsUpdate = true;

      renderFrame();

      // Stand still once the motion is off and every transition has settled.
      if (speed === 0 && uniforms.uRippleAmp.value < 0.002 && Math.abs(leanTarget.x - lean.x) < 0.001) stop();
    }

    function start() {
      if (running || !visible || !enabled || doc.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    function setLook(look) {
      var p = paletteFor(look);
      target.uDeep = linear(p.deep);
      target.uBase = linear(p.base);
      target.uSheen = linear(p.sheen);
      target.uGlint = linear(p.glint);
      var s = MOTION_SPEEDS[look && look.motion];
      speed = (typeof s === 'number' ? s : 1) * GENTLE;
      enabled = !(look && look.silkEnabled === false);
      hero.classList.toggle('has-silk', enabled);
      if (!enabled) {
        stop();
        return;
      }
      if (!running) {
        ['uDeep', 'uBase', 'uSheen', 'uGlint'].forEach(function (k) { uniforms[k].value.copy(target[k]); });
        renderFrame();
      }
      start();
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      }).observe(hero);
    }
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) stop(); else start();
    });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
    else window.addEventListener('resize', resize);

    hero.classList.add('has-silk');
    resize();
    renderFrame();
    if (pendingLook) setLook(pendingLook); else start();

    return { renderer: renderer, scene: scene, setLook: setLook, ripple: ripple, start: start, stop: stop };
  }

  // ---------------------------------------------------------------------------
  // Products (same source order as main.js: the API first, then the bundled catalogue)
  // ---------------------------------------------------------------------------
  var productsPromise = null;
  function loadProducts() {
    if (productsPromise) return productsPromise;
    function fromApi(rows) {
      return rows.map(function (p) {
        return { id: p.id, name: p.name, price: p.price, img: p.imageUrl, hover: p.hoverImageUrl, cat: p.category || p.cat, available: p.available };
      });
    }
    productsPromise = fetch('/api/products?limit=100', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (data) {
        var rows = Array.isArray(data) ? data : (data && (data.products || data.data || data.items)) || [];
        var valid = rows.length && rows.every(function (p) { return p && typeof p.imageUrl === 'string' && p.imageUrl; });
        if (!valid) return Promise.reject();
        return fromApi(rows);
      })
      .catch(function () {
        return fetch('data/products.json').then(function (r) { return r.ok ? r.json() : []; });
      })
      .catch(function () { return []; });
    return productsPromise;
  }

  function formatPrice(value) {
    var n = Number(value);
    if (!isFinite(n)) return '';
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
    } catch (e) { return '₹' + Math.round(n); }
  }

  function safeImage(url) {
    var u = String(url || '').trim();
    if (!u || /[\s"'()\\]/.test(u)) return '';
    if (/^https:\/\//i.test(u)) return u;
    return /^[a-z][a-z0-9+.-]*:/i.test(u) || u.indexOf('//') === 0 ? '' : u;
  }

  // ---------------------------------------------------------------------------
  // Homepage curation, shared by the coverflow, the hero installation and House Signatures
  // ---------------------------------------------------------------------------
  // ZV012's photograph shows another fashion house's monogram, so the owner decided
  // (2026-11-22) that it is kept in the catalogue but never used in promotional, hero,
  // editorial or installation visuals.
  var EXCLUDED_FROM_PROMOTION = { ZV012: true };
  // New Season follows the catalogue's own rule for the NEW badge (main.js card()): the
  // first six pieces. Everything else is a house-edit piece.
  function isNewSeason(p) {
    var n = parseInt(String(p.id).slice(-3), 10);
    return n >= 1 && n <= 6;
  }
  // House Signatures opens with these pieces, in this order; any other house pieces follow.
  var SIGNATURE_LEAD = ['ZV010', 'ZV011', 'ZV007', 'ZV008', 'ZV009'];
  function signatureRank(p) {
    var i = SIGNATURE_LEAD.indexOf(p.id);
    return i === -1 ? SIGNATURE_LEAD.length : i;
  }
  function curate(products) {
    var pool = (products || []).filter(function (p) {
      return p && p.id && !EXCLUDED_FROM_PROMOTION[p.id] && p.available !== false && safeImage(p.img);
    });
    var season = pool.filter(isNewSeason);
    if (season.length < 3) season = pool.slice(0, 8);
    var house = pool.filter(function (p) { return season.indexOf(p) === -1; });
    // A stable sort: listed pieces first in their order, the rest in catalogue order.
    house = house.map(function (p, i) { return { p: p, i: i }; })
      .sort(function (a, b) { return signatureRank(a.p) - signatureRank(b.p) || a.i - b.i; })
      .map(function (x) { return x.p; });
    // Too few house pieces: show New Season pieces from the end of the list, so the grid
    // still does not open with the coverflow's first piece.
    if (house.length < 3) house = house.concat(season.slice().reverse()).slice(0, 5);
    return { season: season, house: house.slice(0, 5) };
  }

  // ---------------------------------------------------------------------------
  // 2. Coverflow: New Season pieces on a 3D carousel
  // ---------------------------------------------------------------------------
  function initCoverflows() {
    var hosts = doc.querySelectorAll('[data-coverflow]');
    if (!hosts.length) return;
    loadProducts().then(function (products) {
      var list = curate(products).season.slice(0, 12);
      if (list.length < 3) return;
      hosts.forEach(function (host) { buildCoverflow(host, list); });
    });
  }

  function buildCoverflow(host, products) {
    var n = products.length;
    host.setAttribute('role', 'region');
    host.setAttribute('aria-roledescription', 'carousel');
    host.setAttribute('aria-label', 'New season pieces');
    host.tabIndex = 0;

    var stageEl = doc.createElement('div');
    stageEl.className = 'coverflow-stage';
    var cards = products.map(function (p, i) {
      var a = doc.createElement('a');
      a.className = 'coverflow-card';
      a.href = 'product?id=' + encodeURIComponent(p.id);
      a.setAttribute('aria-label', p.name + ', ' + formatPrice(p.price) + ' (' + (i + 1) + ' of ' + n + ')');
      a.draggable = false;
      var media = doc.createElement('span');
      media.className = 'coverflow-media';
      var img = doc.createElement('img');
      img.src = safeImage(p.img);
      img.alt = '';
      img.loading = i < 4 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.draggable = false;
      media.appendChild(img);
      var cap = doc.createElement('span');
      cap.className = 'coverflow-caption';
      var name = doc.createElement('span');
      name.className = 'coverflow-name';
      name.textContent = p.name;
      var price = doc.createElement('span');
      price.className = 'coverflow-price';
      price.textContent = formatPrice(p.price);
      cap.appendChild(name);
      cap.appendChild(price);
      a.appendChild(media);
      a.appendChild(cap);
      stageEl.appendChild(a);
      return a;
    });

    var ui = doc.createElement('div');
    ui.className = 'coverflow-ui';
    ui.innerHTML =
      '<button class="coverflow-btn" type="button" data-step="-1" aria-label="Previous piece"><span aria-hidden="true">←</span></button>' +
      '<div class="coverflow-count" aria-live="polite"><span class="coverflow-index">01</span><i class="coverflow-bar"><b></b></i><span>' + String(n).padStart(2, '0') + '</span></div>' +
      '<button class="coverflow-btn" type="button" data-step="1" aria-label="Next piece"><span aria-hidden="true">→</span></button>';
    host.appendChild(stageEl);
    host.appendChild(ui);
    var indexEl = ui.querySelector('.coverflow-index');
    var barEl = ui.querySelector('.coverflow-bar b');

    // ---- Motion engine ----
    // The carousel flows: a target position advances steadily and the cards follow it on a
    // critically damped spring, so speed always changes smoothly, whether the flow starts,
    // pauses, resumes, is flung by a drag or stepped with the buttons. The geometry uses
    // smooth curves, so a card turns gradually as it passes the centre, and every card
    // drifts gently up and down, so the set always looks afloat.
    var pos = 0; // where the cards are, in pieces
    var vel = 0; // pieces per second
    var goal = 0; // where the spring is pulling them
    var spacing = 200;
    var dragging = false;
    var moved = 0;
    var startX = 0;
    var startPos = 0;
    var velocity = 0; // drag speed, px per ms
    var lastX = 0;
    var lastT = 0;
    var inView = true;
    var raf = 0;
    var lastFrame = 0;
    var shownCurrent = -1;
    var captions = cards.map(function (card) { return card.querySelector('.coverflow-caption'); });

    var FLOAT = !reducedMotion; // the idle drift
    var FLOW_SPEED = reducedMotion ? 0.18 : 0.3; // pieces per second while flowing
    var STIFFNESS = 4.2; // spring rate; higher settles faster
    var autoOn = true;
    var onFront = false;

    function wrapDelta(d) {
      d = ((d % n) + n) % n;
      return d > n / 2 ? d - n : d;
    }

    function measure() {
      var w = cards[0].offsetWidth || 260;
      spacing = w * (window.innerWidth < 720 ? 0.72 : 0.64);
    }

    function layout(now) {
      var t = (now || 0) / 1000;
      var current = ((Math.round(pos) % n) + n) % n;
      cards.forEach(function (card, i) {
        var d = wrapDelta(i - pos);
        var ad = Math.sqrt(d * d + 0.0004);
        var turn = d / Math.sqrt(d * d + 0.35); // a smooth -1..1, with no corner at the centre
        var x = d * spacing + turn * spacing * 0.2;
        var z = -ad * 130 - Math.abs(turn) * 70;
        var rot = -turn * 40;
        var bob = FLOAT ? Math.sin(t * 1.05 + i * 0.9) * 6 : 0;
        var sway = FLOAT ? Math.sin(t * 0.7 + i * 1.7) * 0.5 : 0;
        card.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + bob.toFixed(2) + 'px,' + z.toFixed(2) + 'px) rotateY(' + rot.toFixed(3) + 'deg) rotateZ(' + sway.toFixed(3) + 'deg)';
        card.style.zIndex = String(1000 - Math.round(ad * 100));
        card.style.opacity = Math.max(0, Math.min(1, 1 - (ad - 2.2))).toFixed(3);
        card.style.setProperty('--shade', Math.min(0.55, ad * 0.22).toFixed(3));
        card.tabIndex = ad < 2.5 ? 0 : -1;
        // The name and price fade in as a piece reaches the front and out as it leaves.
        var show = Math.max(0, 1 - ad * 2.4);
        captions[i].style.opacity = show.toFixed(3);
        captions[i].style.transform = 'translateY(' + ((1 - show) * 8).toFixed(2) + 'px)';
      });
      if (current !== shownCurrent) {
        shownCurrent = current;
        cards.forEach(function (card, i) { card.classList.toggle('is-current', i === current); });
        indexEl.textContent = String(current + 1).padStart(2, '0');
        barEl.style.transform = 'scaleX(' + ((current + 1) / n).toFixed(3) + ')';
      }
    }

    function flowing() {
      return autoOn && !onFront && !dragging;
    }
    function moveTo(target) {
      goal = target;
      wake();
    }
    function go(step) {
      moveTo(Math.round(goal) + step);
    }

    function tick(now) {
      raf = 0;
      var dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
      lastFrame = now;

      if (dragging) {
        vel = 0;
      } else {
        if (flowing()) goal += FLOW_SPEED * dt;
        // Critically damped spring, in two half steps for stability on slow frames.
        for (var k = 0; k < 2; k++) {
          var h = dt / 2;
          var acc = STIFFNESS * STIFFNESS * (goal - pos) - 2 * STIFFNESS * vel;
          vel += acc * h;
          pos += vel * h;
        }
        if (!flowing() && Math.abs(goal - pos) < 0.0005 && Math.abs(vel) < 0.001) {
          pos = goal;
          vel = 0;
        }
      }

      layout(now);

      // Keep running while anything moves and the carousel can be seen.
      var busy = dragging || FLOAT || flowing() || pos !== goal;
      if (busy && inView && !doc.hidden) raf = requestAnimationFrame(tick);
    }
    function wake() {
      if (!raf && inView && !doc.hidden) {
        lastFrame = 0;
        raf = requestAnimationFrame(tick);
      }
    }

    // ---- Controls ----
    ui.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-step]');
      if (btn) go(Number(btn.getAttribute('data-step')));
    });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    // Tabbing to a card brings it to the centre.
    stageEl.addEventListener('focusin', function (e) {
      var i = cards.indexOf(e.target.closest('.coverflow-card'));
      if (i < 0) return;
      var d = Math.round(wrapDelta(i - pos));
      if (d !== 0) moveTo(Math.round(pos) + d);
    });

    // Dragging and swiping
    stageEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true;
      moved = 0;
      startX = lastX = e.clientX;
      lastT = performance.now();
      startPos = pos;
      velocity = 0;
      host.classList.add('is-dragging');
      wake();
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      pos = startPos - dx / spacing;
      var now = performance.now();
      var dt = Math.max(1, now - lastT);
      velocity = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastT = now;
    }, { passive: true });
    window.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-dragging');
      // A fling carries on with the drag's speed and comes to rest on the nearest piece.
      vel = (-velocity * 1000) / spacing;
      goal = Math.round(pos + vel * 0.35);
      wake();
    });
    // A drag never opens a product; a click on a side card brings it forward instead.
    stageEl.addEventListener('click', function (e) {
      var card = e.target.closest('.coverflow-card');
      if (!card) return;
      if (moved > 6) {
        e.preventDefault();
        return;
      }
      var i = cards.indexOf(card);
      var d = wrapDelta(i - pos);
      if (Math.abs(d) > 0.5) {
        e.preventDefault();
        moveTo(Math.round(pos) + Math.round(d));
      }
    });

    // ---- Automatic motion ----
    // The pieces flow continuously on their own. Resting the cursor on the front card
    // brings that card gently to face forward and holds it; moving off lets the flow pick
    // up again. Clicking or touching any card, dragging, the arrow buttons, the arrow keys
    // or tabbing to a card hands control to the visitor and stops the flow for the rest of
    // the visit (the gentle drift stays). For visitors who prefer reduced motion the flow
    // is slower and the drift is off. Everything waits while the carousel is off screen.
    function takeOver() {
      if (!autoOn) return;
      autoOn = false;
      host.classList.add('is-user-controlled');
      if (!dragging) moveTo(Math.round(pos + vel * 0.35));
    }
    stageEl.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !autoOn) return;
      var card = e.target.closest('.coverflow-card');
      var front = !!card && card.classList.contains('is-current');
      if (front && !onFront) moveTo(Math.round(pos)); // ease that card to face forward
      if (!front && onFront) goal = pos; // flow on from where the cards are
      onFront = front;
      wake();
    });
    stageEl.addEventListener('pointerleave', function () {
      if (onFront) goal = pos;
      onFront = false;
      wake();
    });
    stageEl.addEventListener('pointerdown', takeOver);
    stageEl.addEventListener('focusin', takeOver);
    ui.addEventListener('click', function (e) { if (e.target.closest('[data-step]')) takeOver(); });
    host.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') takeOver(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) {
          if (flowing()) goal = pos; // resume from where the cards were, without catching up
          wake();
        }
      }).observe(host);
    }
    doc.addEventListener('visibilitychange', function () {
      if (!doc.hidden) {
        if (flowing()) goal = pos;
        wake();
      }
    });

    window.addEventListener('resize', function () { measure(); layout(); });
    measure();
    layout();
    wake();
    host.classList.add('is-ready');
    var section = host.closest('.feature');
    if (section) section.classList.add('has-coverflow');
  }

  // ---------------------------------------------------------------------------
  // 3. Hero installation: framed product photographs hung in depth in front of the silk
  // ---------------------------------------------------------------------------
  // Order matters: the first piece hangs in front, the others behind it. Pieces that are
  // missing or unavailable are replaced by the next New Season pieces.
  var INSTALLATION_PIECES = ['ZV001', 'ZV006', 'ZV002'];

  function initInstallation() {
    var hero = doc.querySelector('.home-page .hero');
    var host = hero && hero.querySelector('[data-hero-installation]');
    if (!host) return null;
    var rig = host.querySelector('[data-hero-rig]');
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    var wide = window.matchMedia('(min-width: 961px)');
    var motion = 'normal';
    var built = false;

    // ---- Build the plates from real product data ----
    loadProducts().then(function (products) {
      var season = curate(products).season;
      var chosen = INSTALLATION_PIECES.map(function (id) {
        return season.filter(function (p) { return p.id === id; })[0];
      }).filter(Boolean);
      season.forEach(function (p) { if (chosen.length < 3 && chosen.indexOf(p) === -1) chosen.push(p); });
      if (chosen.length < 2) return;
      var roles = ['front', 'left', 'right'];
      var images = [];
      chosen.slice(0, 3).forEach(function (p, i) {
        var plate = doc.createElement('a');
        plate.className = 'hero-plate hero-plate--' + roles[i];
        plate.href = 'product?id=' + encodeURIComponent(p.id);
        plate.style.setProperty('--i', String(i));
        var frame = doc.createElement('span');
        frame.className = 'hero-plate-frame';
        var img = doc.createElement('img');
        img.src = safeImage(p.img);
        img.alt = '';
        img.decoding = 'async';
        img.width = 1200;
        img.height = 1800;
        frame.appendChild(img);
        var label = doc.createElement('span');
        label.className = 'hero-plate-label';
        var name = doc.createElement('span');
        name.className = 'hero-plate-name';
        name.textContent = p.name;
        var cat = doc.createElement('span');
        cat.className = 'hero-plate-cat';
        cat.textContent = p.cat || '';
        label.appendChild(name);
        label.appendChild(cat);
        plate.appendChild(frame);
        plate.appendChild(label);
        rig.appendChild(plate);
        images.push(img);
      });
      host.setAttribute('role', 'group');
      host.setAttribute('aria-label', 'Pieces from the collection');
      built = true;
      // The plates enter once their photographs can be drawn (or after 2.5s at most).
      var decoded = images.map(function (img) {
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      });
      var timeout = new Promise(function (resolve) { setTimeout(resolve, 2500); });
      Promise.race([Promise.all(decoded), timeout]).then(function () {
        requestAnimationFrame(function () { host.classList.add('is-in'); });
      });
    });

    // ---- Camera: leans with a fine pointer on wide screens ----
    var cam = { x: 0, y: 0 };
    var camTarget = { x: 0, y: 0 };
    var camRaf = 0;
    function cameraAllowed() {
      return !reducedMotion && motion !== 'still' && finePointer.matches && wide.matches;
    }
    function camTick() {
      cam.x += (camTarget.x - cam.x) * 0.06;
      cam.y += (camTarget.y - cam.y) * 0.06;
      host.style.setProperty('--cam-x', cam.x.toFixed(3) + 'deg');
      host.style.setProperty('--cam-y', cam.y.toFixed(3) + 'deg');
      if (Math.abs(camTarget.x - cam.x) > 0.01 || Math.abs(camTarget.y - cam.y) > 0.01) camRaf = requestAnimationFrame(camTick);
      else camRaf = 0;
    }
    function aim(x, y) {
      camTarget.x = x;
      camTarget.y = y;
      if (!camRaf) camRaf = requestAnimationFrame(camTick);
    }
    hero.addEventListener('pointermove', function (e) {
      if (!cameraAllowed() || e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      aim(-ny * 6, nx * 9);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { aim(0, 0); });

    // ---- Scroll: the installation lifts away as the hero leaves the screen ----
    var heroVisible = true;
    var scrollRaf = 0;
    function applyExit() {
      scrollRaf = 0;
      var h = Math.max(1, hero.offsetHeight);
      var exit = Math.max(0, Math.min(1, window.scrollY / h));
      host.style.setProperty('--exit', exit.toFixed(3));
    }
    window.addEventListener('scroll', function () {
      if (reducedMotion || !heroVisible || scrollRaf) return;
      scrollRaf = requestAnimationFrame(applyExit);
    }, { passive: true });

    // ---- Pause the drift whenever the hero is off screen or the tab is hidden ----
    function syncPause() { host.classList.toggle('is-paused', !heroVisible || doc.hidden); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        syncPause();
        if (heroVisible && !reducedMotion) applyExit();
      }).observe(hero);
    }
    doc.addEventListener('visibilitychange', syncPause);

    function setMotion(value) {
      motion = value === 'still' || value === 'calm' || value === 'lively' ? value : 'normal';
      host.setAttribute('data-motion', motion);
      if (!cameraAllowed()) aim(0, 0);
    }
    setMotion(pendingLook && pendingLook.motion);
    return { setMotion: setMotion, isBuilt: function () { return built; } };
  }

  // ---------------------------------------------------------------------------
  // 4. House Signatures: house-edit pieces in an editorial layout
  // ---------------------------------------------------------------------------
  // main.js draws its usual grid into #homeGrid first. Once its products are loaded, the
  // grid is redrawn with the curated pieces through the same hook Site Studio's product
  // sections use (window.__zaeviStorefront.renderCards), so the cards keep the wishlist,
  // quick view and second photograph. If anything is missing, main.js's grid stays.
  function initSignatures() {
    var grid = doc.getElementById('homeGrid');
    if (!grid || !doc.body.classList.contains('home-page')) return;
    var tries = 0;
    (function attempt() {
      var shop = window.__zaeviStorefront;
      var all = shop && typeof shop.getProducts === 'function' ? shop.getProducts() : [];
      if (!all || !all.length) {
        if (++tries < 80) setTimeout(attempt, 150);
        return;
      }
      var house = curate(all).house;
      if (house.length < 3 || typeof shop.renderCards !== 'function') return;
      shop.renderCards(grid, house);
      grid.classList.add('is-editorial');
    })();
  }

  // ---------------------------------------------------------------------------
  function init() {
    stage = initHeroSilk();
    installation = initInstallation();
    initCoverflows();
    initSignatures();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
