/* The art kit: what keeps the islands from looking like plasticine.

   A plain sphere with a flat colour reads as clay, however nice the light on
   it is. Everything in here exists to break that up, and all of it is made in
   code like the rest of the game -- no files are loaded:

     noise      one small tiling noise picture, shared by every shader below
     detail()   gives a material grain, mottling and bumps: wood looks sawn,
                stone looks chipped, roofs have shingles, walls have bricks
     leaf       trees, grass and flags: cards cut out of a painted sheet of
                leaves, lit as one soft round canopy and blown about by wind
     feathers   the same trick for hens (see hens.js)
     ground()   painted ground for each island, with cloud shadows sliding by
     sea()      water with moving ripples; lava that crawls; a sky of stars
     fog        banks, plumes and wisps of real-looking cloud: soft layered
                puffs whose edges are eaten away by moving noise
     drift      petals, snow, embers, bubbles, sprinkles on the air

   Nearly all the motion happens on the graphics card from one shared clock
   (CS.nature.tick), so a whole windy forest costs the game nothing.        */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var LOW = function () { return CS.platform && CS.platform.mobile; };
  var U = { time: { value: 0 }, noise: { value: null }, flash: { value: 0 } };

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function hash(n) { var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }

  /* ---------------------------------------------------------------- noise
     R  broad soft blotches      G  fine grain
     B  cells, for cracks        A  a second set of blotches              */
  function buildNoise() {
    var N = 256, out = new Uint8Array(N * N * 4);
    function layer(cells, oct, seed) {
      var sum = new Float32Array(N * N), amp = 1, r = rng(seed), lo = 9, hi = -9, i;
      for (var o = 0; o < oct; o++) {
        var g = new Float32Array(cells * cells);
        for (i = 0; i < g.length; i++) g[i] = r();
        for (var y = 0; y < N; y++) {
          var fy = y / N * cells, y0 = Math.floor(fy), ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
          var a = y0 % cells * cells, b = (y0 + 1) % cells * cells;
          for (var x = 0; x < N; x++) {
            var fx = x / N * cells, x0 = Math.floor(fx), tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
            var p = x0 % cells, q = (x0 + 1) % cells;
            var t = g[a + p] + (g[a + q] - g[a + p]) * tx, u = g[b + p] + (g[b + q] - g[b + p]) * tx;
            sum[y * N + x] += (t + (u - t) * ty) * amp;
          }
        }
        cells *= 2; amp *= 0.55;
      }
      for (i = 0; i < sum.length; i++) { if (sum[i] < lo) lo = sum[i]; if (sum[i] > hi) hi = sum[i]; }
      for (i = 0; i < sum.length; i++) sum[i] = (sum[i] - lo) / (hi - lo);
      return sum;
    }
    function cells(n, seed) {
      var r = rng(seed), pts = [], sum = new Float32Array(N * N);
      for (var k = 0; k < n * n; k++) pts.push([r(), r()]);
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var cx = x / N * n, cy = y / N * n, ix = Math.floor(cx), iy = Math.floor(cy), d1 = 9, d2 = 9;
        for (var j = -1; j < 2; j++) for (var i = -1; i < 2; i++) {
          var p = pts[(iy + j + n) % n * n + (ix + i + n) % n];
          var d = Math.hypot(ix + i + p[0] - cx, iy + j + p[1] - cy);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        sum[y * N + x] = Math.min(1, (d2 - d1) * 1.6);
      }
      return sum;
    }
    var R = layer(4, 5, 11), G = layer(18, 3, 23), B = cells(9, 37), A = layer(6, 4, 51);
    for (var i = 0; i < N * N; i++) { out[i * 4] = R[i] * 255; out[i * 4 + 1] = G[i] * 255; out[i * 4 + 2] = B[i] * 255; out[i * 4 + 3] = A[i] * 255; }
    return data(out, N, N, true);
  }
  function data(buf, w, h, repeat) {
    var t = new THREE.DataTexture(buf, w, h, THREE.RGBAFormat);
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
  function noise() { if (!U.noise.value) U.noise.value = buildNoise(); return U.noise; }

  /* ------------------------------------------------------------- surfaces
     Added to three's own lit material. vL is the point on the piece in its
     own space (grain along y), and vL.w says what the piece is made of.   */
  var KIND = { plain: 0, wood: 1, plank: 2, bark: 3, stone: 4, brick: 5, shingle: 6, scales: 7, cloth: 8, snow: 9, rib: 10, gloss: 11, icing: 12 };
  var HEAD = [
    'uniform sampler2D csNoise; uniform float csTime; varying vec4 vL; float csH = 0.5; float csB = 0.0; float csR = 0.0; vec3 csE = vec3(0.0);',
    'vec4 csTri(vec3 p, vec3 w) {',
    '#ifdef CS_LOW',
    '  return w.x > w.y && w.x > w.z ? texture2D(csNoise, p.zy) : w.y > w.z ? texture2D(csNoise, p.xz) : texture2D(csNoise, p.xy);',
    '#else',
    '  return texture2D(csNoise, p.zy) * w.x + texture2D(csNoise, p.xz) * w.y + texture2D(csNoise, p.xy) * w.z;',
    '#endif',
    '}',
    'vec3 csBump(vec3 N, vec3 P, float h, float k) {',
    '  vec3 sx = dFdx(P), sy = dFdy(P), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1);',
    '  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * k; return normalize(abs(det) * N - g);',
    '}',
    'float csHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }', ''
  ].join('\n');
  var COLOR = [
    'vec3 csW = abs(cross(dFdx(vL.xyz), dFdy(vL.xyz))) + vec3(1e-7); csW = csW / max(csW.x, max(csW.y, csW.z)); csW = csW * csW * csW; csW /= csW.x + csW.y + csW.z;',
    'vec3 csP = vL.xyz; float csK = floor(vL.w + 0.5), csM = 1.0;',
    'vec4 n1 = csTri(csP * 0.23, csW), n2 = csTri(csP * 0.9, csW);',
    'csM = 1.0 + (n1.r - 0.5) * 0.36 + (n2.g - 0.5) * 0.2; csH = n2.r * 0.6 + n2.g * 0.4; csB = 0.05;',
    '#ifdef CS_SURF',
    'if (csK > 0.5 && csK < 3.5) {',                                   // wood, planks, bark
    '  float sx = csP.x + csP.z * 1.37, bark = step(2.5, csK);',
    '  float g = texture2D(csNoise, vec2(sx * 0.9, csP.y * 0.06)).g, g2 = texture2D(csNoise, vec2(sx * 0.35, csP.y * 0.05 + 0.3)).r;',
    '  csM = 0.72 + g * 0.42 + (g2 - 0.5) * 0.35 + (n1.r - 0.5) * 0.2; csH = g; csB = 0.035 + bark * 0.1;',
    '  if (csK > 1.5 && bark < 0.5) { float q = (csP.x + csP.z) * 1.7, s = smoothstep(0.0, 0.05, min(fract(q), 1.0 - fract(q))); csM *= mix(0.45, 1.0, s) * (0.88 + 0.24 * csHash(vec2(floor(q), 3.0))); csH = csH * 0.3 + s * 0.7; csB = 0.06; }',
    '  csR = 0.1;',
    '} else if (csK > 3.5 && csK < 4.5) {',                            // stone
    '  float cr = smoothstep(0.02, 0.2, n2.b); csM = 0.78 + (n1.r - 0.35) * 0.5 + (n2.g - 0.5) * 0.34; csM *= mix(0.74, 1.0, cr); csH = n2.r * 0.55 + cr * 0.25 + n2.g * 0.2; csB = 0.13; csR = 0.1;',
    '} else if (csK > 4.5 && csK < 5.5) {',                            // brick
    '  float row = floor(csP.y * 2.6), q = (csP.x + csP.z) * 1.25 + mod(row, 2.0) * 0.5, fy = fract(csP.y * 2.6), fx = fract(q);',
    '  float m = smoothstep(0.0, 0.1, min(fy, 1.0 - fy)) * smoothstep(0.0, 0.05, min(fx, 1.0 - fx));',
    '  csM = mix(0.5, 0.78 + 0.42 * csHash(vec2(floor(q), row)), m) + (n2.g - 0.5) * 0.25; csH = m * 0.8 + n2.g * 0.2; csB = 0.07;',
    '} else if (csK > 5.5 && csK < 7.5) {',                            // shingles on a slope, scales round a cone
    '  float cone = step(6.5, csK), v = mix(csP.x, csP.y, cone) * 2.3, u = mix(csP.y * 1.9, atan(csP.x, csP.z) * 2.9, cone);',
    '  float row = floor(v), fv = fract(v); u += mod(row, 2.0) * 0.5; float fu = fract(u), tip = abs(fu - 0.5);',
    '  float edge = smoothstep(0.0, 0.22, fv - tip * tip * 0.9) * smoothstep(0.0, 0.06, min(fu, 1.0 - fu));',
    '  csM = mix(0.52, 0.8 + 0.4 * csHash(vec2(floor(u), row)), edge) + (n2.g - 0.5) * 0.2; csH = edge * (1.0 - fv * 0.5); csB = 0.12;',
    '} else if (csK > 7.5 && csK < 8.5) {',                            // cloth
    '  float w = texture2D(csNoise, vec2(csP.x * 3.0, csP.y * 0.4)).g * 0.5 + texture2D(csNoise, vec2(csP.x * 0.4, csP.y * 3.0)).g * 0.5; csM = 0.82 + w * 0.36; csH = n1.r; csB = 0.16;',
    '} else if (csK > 8.5 && csK < 9.5) {',                            // snow
    '  csM = 0.93 + (n1.r - 0.5) * 0.16; csH = n1.r * 0.7 + n2.r * 0.3; csB = 0.12; float sp = csTri(csP * 5.0, csW).g; csE = vec3(0.5) * smoothstep(0.78, 0.9, sp) * (0.5 + 0.5 * sin(csTime * 3.0 + n2.r * 60.0));',
    '} else if (csK > 9.5 && csK < 10.5) {',                           // cactus ribs
    '  float a = cos(atan(csP.x, csP.z) * 11.0); csM = 0.82 + a * 0.2 + (n2.g - 0.5) * 0.2; csH = a * 0.5; csB = 0.05;',
    '} else if (csK > 10.5 && csK < 11.5) {',                          // boiled sweets, glass
    '  csM = 1.0 + (n1.r - 0.5) * 0.3; csH = n1.r; csB = 0.03; csR = -0.55;',
    '} else if (csK > 11.5) {',                                        // icing, whipped and swirled
    '  float sw = sin((csP.y * 2.2 + atan(csP.x, csP.z)) * 4.0 + n1.r * 5.0); csM = 0.94 + sw * 0.06; csH = sw * 0.5 + n2.r * 0.3; csB = 0.05; csR = -0.25;',
    '}',
    '#else',
    'csM = 1.0 + (n1.r - 0.5) * 0.14 + (n2.r - 0.5) * 0.08; csB = 0.0;',
    '#endif',
    'diffuseColor.rgb *= clamp(csM, 0.0, 1.6);', ''
  ].join('\n');

  function splice(src, after, add) { return src.replace('#include <' + after + '>', '#include <' + after + '>\n' + add); }

  /* o.surf: the piece carries an `aL` attribute saying where and what it is
     (see CS.merge). o.fuzz: a soft lit fringe, for fur and down. */
  CS.detail = function (m, o) {
    o = o || {};
    var key = 'cs' + (o.surf ? 's' : '') + (o.fuzz || 0) + (o.plain ? 'p' : '') + (LOW() ? 'l' : '');
    if (o.surf) m.userData.surf = true;
    m.customProgramCacheKey = function () { return key; };
    m.onBeforeCompile = function (s) {
      s.uniforms.csNoise = noise(); s.uniforms.csTime = U.time;
      s.vertexShader = (o.surf ? 'attribute vec4 aL;\n' : '') + 'varying vec4 vL;\n' +
        splice(s.vertexShader, 'begin_vertex', 'vL = ' + (o.surf ? 'aL' : 'vec4(position, 0.0)') + ';');
      var f = (o.surf ? '#define CS_SURF\n' : '') + (LOW() ? '#define CS_LOW\n' : '') + HEAD + s.fragmentShader;
      if (!o.plain) {
        f = splice(f, 'color_fragment', COLOR);
        f = splice(f, 'roughnessmap_fragment', 'roughnessFactor = clamp(roughnessFactor + csR + (csH - 0.5) * 0.2, 0.06, 1.0);');
        f = splice(f, 'normal_fragment_maps', 'normal = csBump(normal, -vViewPosition, csH, csB);');
      }
      f = splice(f, 'emissivemap_fragment', 'totalEmissiveRadiance += csE;' + (o.fuzz
        ? ' { float fz = 1.0 - saturate(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * fz * fz * ' + o.fuzz.toFixed(2) + '; }' : ''));
      s.fragmentShader = f;
    };
    return m;
  };

  /* What a scenery piece is made of, when nobody said: browns are timber. */
  function kindOf(hex, o) {
    if (o && o.k) return KIND[o.k];
    if (o && o.stone) return KIND.stone;
    var r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255;
    if (r > 60 && r < 205 && r > g * 1.18 && g > b * 1.08 && r - b > 34 && r < g * 2.3) return KIND.wood;
    return 0;
  }

  /* ------------------------------------------------- cut-out leaf sheets
     Painted in near-white so each card can be tinted. The see-through part is
     filled with the same pale grey, or trees would grow dark outlines as they
     get further away. */
  function sheet(w, h, draw, fill) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); draw(x, w, h);
    var d = x.getImageData(0, 0, w, h), p = d.data;
    for (var i = 0; i < p.length; i += 4) if (p[i + 3] < 24) { p[i] = p[i + 1] = p[i + 2] = fill; }
    var t = data(new Uint8Array(p.buffer.slice(0)), w, h, false);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function grey(v, a) { v = Math.round(v); return 'rgba(' + v + ',' + v + ',' + v + ',' + (a == null ? 1 : a) + ')'; }
  function blade(x, px, py, len, wid, a, v, vein) {
    x.save(); x.translate(px, py); x.rotate(a);
    var g = x.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, grey(v * 0.62)); g.addColorStop(0.7, grey(v)); g.addColorStop(1, grey(Math.min(255, v * 1.06)));
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0);
    x.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.7, 0, -len); x.bezierCurveTo(-wid * 0.9, -len * 0.7, -wid, -len * 0.25, 0, 0); x.fill();
    if (vein) { x.strokeStyle = grey(v * 0.72, 0.8); x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * 0.9); for (var k = 1; k < 4; k++) { x.moveTo(0, -len * k * 0.2); x.lineTo(wid * 0.5, -len * (k * 0.2 + 0.14)); x.moveTo(0, -len * k * 0.2); x.lineTo(-wid * 0.5, -len * (k * 0.2 + 0.14)); } x.stroke(); }
    x.restore();
  }
  var CELL = { broad: 0, needle: 1, grass: 2, palm: 3, flower: 4, strand: 5, floss: 6, solid: 7 };
  var leafTex = null;
  function leafSheet() {
    if (leafTex) return leafTex;
    return (leafTex = sheet(1024, 512, function (x) {
      var r = rng(7), k, a, S = 256;
      function cell(n, fn) { x.save(); x.beginPath(); x.rect(n % 4 * S + 3, Math.floor(n / 4) * S + 3, S - 6, S - 6); x.clip(); x.translate(n % 4 * S, Math.floor(n / 4) * S); fn(); x.restore(); }
      cell(0, function () { for (k = 0; k < 30; k++) { a = r() * 6.28; var d = 14 + (1 - k / 30) * 78; blade(x, 128 + Math.sin(a) * d, 128 + Math.cos(a) * d, 40 + r() * 22, 13 + r() * 6, Math.PI - a + (r() - 0.5) * 1.5, 165 + r() * 80, true); } });
      cell(1, function () {
        x.strokeStyle = grey(110); x.lineWidth = 5; x.beginPath(); x.moveTo(128, 6); x.lineTo(128, 236); x.stroke();
        for (k = 0; k < 130; k++) { var y = 8 + k / 130 * 220, w = 26 + y / 228 * 84, s = k % 2 ? 1 : -1; blade(x, 128, y, w * (0.8 + r() * 0.3), 3.4, s * (2.0 - y / 228 * 0.25 + (r() - 0.5) * 0.3), 140 + r() * 110); }
      });
      cell(2, function () { for (k = 0; k < 26; k++) { var px = 60 + r() * 136; blade(x, px, 254, 120 + r() * 120, 6 + r() * 4, (px - 128) / 128 * 0.62 + (r() - 0.5) * 0.3, 150 + r() * 100); } });
      cell(3, function () {
        for (k = 0; k < 64; k++) { var v = k / 64, y2 = 250 - v * 236, w2 = Math.sin(Math.min(1, v * 1.3 + 0.12) * 2.7) * 104 + 12, s2 = k % 2 ? 1 : -1; blade(x, 128, y2, w2, 7.5, s2 * (1.05 - v * 0.55), 150 + r() * 90); }
        x.strokeStyle = grey(205); x.lineWidth = 6; x.beginPath(); x.moveTo(128, 252); x.lineTo(128, 24); x.stroke();
      });
      cell(4, function () {
        [[70, 70, 34], [176, 92, 40], [112, 168, 36], [196, 196, 28], [44, 190, 24]].forEach(function (f) {
          for (k = 0; k < 9; k++) blade(x, f[0], f[1], f[2], f[2] * 0.3, k * 0.698, 225 + r() * 30);
          x.fillStyle = grey(150); x.beginPath(); x.arc(f[0], f[1], f[2] * 0.28, 0, 6.3); x.fill();
        });
      });
      cell(5, function () { for (k = 0; k < 15; k++) { var px = 14 + k * 16.5, len = 130 + r() * 116; x.strokeStyle = grey(130 + r() * 40); x.lineWidth = 2; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, len); x.stroke(); for (var y = 6; y < len; y += 13) blade(x, px, y, 22, 6, Math.PI + (y % 2 ? 0.7 : -0.7), 150 + r() * 95); } });
      cell(6, function () { for (k = 0; k < 420; k++) { a = r() * 6.28; var d2 = Math.sqrt(r()) * 104; x.strokeStyle = grey(205 + r() * 50, 0.9); x.lineWidth = 2 + r() * 3; x.beginPath(); x.arc(128 + Math.sin(a) * d2, 128 + Math.cos(a) * d2, 8 + r() * 16, a, a + 1.6 + r()); x.stroke(); } });
      cell(7, function () { x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); for (k = 0; k < 64; k++) { x.fillStyle = grey(k % 2 ? 255 : 232, 0.6); x.fillRect(k * 4, 0, 2, S); x.fillRect(0, k * 4, S, 2); } });
    }, 190));
  }

  /* Cards being collected into one piece of geometry. */
  function Cards() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; }
  Cards.prototype.vert = function (p, n, u, v, c, s) {
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.s.push(s || 0);
    return this.p.length / 3 - 1;
  };
  /* A card: middle of its bottom edge at b, running w either side along r and
     h along up. c0/c1 tint the bottom and top, s0/s1 are how far they blow. */
  Cards.prototype.card = function (cell, b, r, up, w, h, n, c0, c1, s0, s1) {
    var cx = cell % 4, cy = Math.floor(cell / 4), q = [], e = 0.015, self = this;
    [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (k) {
      var p = [0, 1, 2].map(function (a) { return b[a] + r[a] * w * k[0] + up[a] * h * k[1]; });
      var u = (k[0] + 1) / 2 * (1 - 2 * e) + e, v = k[1] * (1 - 2 * e) + e;
      q.push(self.vert(p, n, (cx + u) / 4, (cy + 1 - v) / 2, k[1] ? c1 : c0, k[1] ? s1 : s0));
    });
    this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  Cards.prototype.geometry = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('sway', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i);
    return g;
  };

  function unit(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var DARK = [0.42, 0.52, 0.6], LIGHT = [1.22, 1.16, 0.86];       // a leaf in the shade is blue, in the sun it is gold

  var plants = {};
  function plant(key, make) { if (!plants[key]) plants[key] = make(); return plants[key]; }
  var GROW = {
    /* A round head of leaves, one unit across, shaded as one soft ball. */
    canopy: function (cell, v, n, size) {
      var C = new Cards(), r = rng(v * 97 + 5);
      for (var i = 0; i < n; i++) {
        var y = 1 - (i + 0.5) / n * 1.82, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + r() * 0.8;
        var d = unit([Math.sin(a) * q, y, Math.cos(a) * q]), k = 0.66 + r() * 0.34, lumps = 1 + Math.sin(a * 3 + v) * 0.1;
        var side = unit(cross(d, [r() - 0.5, r() - 0.5, r() - 0.5])), up = unit([cross(d, side)[0] + d[0] * 0.35, cross(d, side)[1] + d[1] * 0.35, cross(d, side)[2] + d[2] * 0.35]);
        var s = size * (0.75 + r() * 0.5), p = d.map(function (c, j) { return c * k * lumps - up[j] * s; });
        var t = CS.clamp(0.5 + y * 0.45 + (k - 0.8) * 0.8 + (r() - 0.5) * 0.35, 0, 1), c = mix(DARK, LIGHT, t);
        C.card(cell, p, side, up, s, s * 2, unit([d[0], d[1] + 0.35, d[2]]), c, c, 0.5, 0.8);
      }
      return C.geometry();
    },
    /* A fir: skirts of drooping needle branches, one unit tall. */
    fir: function (v, lo) {
      var C = new Cards(), r = rng(v * 31 + 9), tiers = lo ? 6 : 9;
      for (var t = 0; t < tiers; t++) {
        var f = t / (tiers - 1), y = 0.16 + f * 0.8, len = 0.46 * (1 - f * 0.86) + 0.02, n = Math.max(5, Math.round((lo ? 7 : 11) * (1 - f * 0.5)));
        for (var i = 0; i < n; i++) {
          var a = (i + t * 0.5 + r() * 0.3) / n * 6.283, out = [Math.sin(a), 0, Math.cos(a)], side = [Math.cos(a), 0, -Math.sin(a)];
          var L = len * (0.85 + r() * 0.3), dir = unit([out[0], -0.5 - f * 0.1 + r() * 0.12, out[2]]);
          var end = [dir[0] * L, y + dir[1] * L, dir[2] * L], back = [-dir[0], -dir[1], -dir[2]];
          var g = 0.5 + r() * 0.25 + f * 0.2;
          C.card(1, end, side, back, L * 0.5, L, unit([out[0], 0.9, out[2]]), mix(DARK, LIGHT, Math.min(1, g + 0.3)), mix(DARK, LIGHT, g - 0.35), 0.45, 0.08);
        }
      }
      return C.geometry();
    },
    /* A crown of arching palm fronds, about one unit long each. */
    palm: function (v) {
      var C = new Cards(), r = rng(v * 13 + 3), n = 11;
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.283 + r() * 0.3, o = [Math.sin(a), 0, Math.cos(a)], side = [Math.cos(a), 0, -Math.sin(a)], drop = 0.5 + r() * 0.5, up0 = 0.5 + (i % 3) * 0.22, prev = null;
        for (var s = 0; s <= 5; s++) {
          var t = s / 5, p = [o[0] * t * 1.05, up0 * Math.sin(t * 1.9) * 0.55 - drop * t * t * 0.75, o[2] * t * 1.05], w = 0.23, c = mix(DARK, LIGHT, 0.35 + t * 0.4 + r() * 0.1), nn = unit([o[0] * 0.4, 1, o[2] * 0.4]);
          var ids = [-1, 1].map(function (e) { return C.vert([p[0] + side[0] * w * e, p[1] - 0.05, p[2] + side[2] * w * e], nn, (3 + (e + 1) / 2 * 0.97 + 0.015) / 4, (1 - t * 0.97 - 0.015) / 2, c, t * 1.3); });
          if (prev) C.i.push(prev[0], prev[1], ids[1], prev[0], ids[1], ids[0]);
          prev = ids;
        }
      }
      return C.geometry();
    },
    /* A tuft of grass (or of flowers on it): crossed cards rooted at zero. */
    tuft: function (cell, v, n) {
      var C = new Cards(), r = rng(v * 71 + 2);
      for (var i = 0; i < n; i++) {
        var a = i / n * 3.14 + r() * 0.5, side = [Math.cos(a), 0, -Math.sin(a)], h = 0.8 + r() * 0.5;
        C.card(cell, [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3], side, unit([(r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3]), 0.5, h, [0, 1, 0.15], cell === 2 ? [0.5, 0.6, 0.55] : [1, 1, 1], [1.15, 1.12, 0.9], 0, 1.1);
      }
      return C.geometry();
    },
    /* Hanging things: willow, moss, lianas. Top edge at zero. */
    drape: function (v) {
      var C = new Cards(), r = rng(v + 40);
      for (var i = 0; i < 3; i++) { var a = i * 1.05 + r(), side = [Math.cos(a), 0, -Math.sin(a)]; C.card(5, [0, -1, 0], side, [0, 1, 0], 0.34, 1, [0, 0.7, 0.7], [0.95, 1, 0.85], [0.6, 0.7, 0.7], 1.6, 0); }
      return C.geometry();
    },
    /* A strip of cloth flying from x = 0 to x = 1, or a pennant. */
    flag: function (point) {
      var C = new Cards(), prev = null;
      for (var s = 0; s <= 8; s++) {
        var t = s / 8, h = point ? 0.5 * (1 - t * 0.96) : 0.5, u = t * 0.9 + 0.05;
        var ids = [-1, 1].map(function (e) { return C.vert([t, h * e, 0], [0, 0.3, 1], (3 + u) / 4, (1.5 - e * 0.4) / 2 + 0.0, [1, 1, 1], t * 2.2); });
        if (prev) C.i.push(prev[0], ids[0], ids[1], prev[0], ids[1], prev[1]);
        prev = ids;
      }
      return C.geometry();
    }
  };

  /* Leaves, grass and flags share one material, so a whole island's worth is
     one draw. Both faces of a card take the canopy's light, and the wind is
     a slow gust with a quick flutter on top. */
  var SWAY = [
    'vec3 wP = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    'float gust = sin(csTime * 1.1 + wP.x * 0.22 + wP.z * 0.16) * 0.6 + sin(csTime * 0.47 + wP.x * 0.07) * 0.6 + 0.5;',
    'float flut = sin(csTime * 5.2 + wP.x * 3.1 + wP.y * 2.3 + wP.z * 2.7);',
    'transformed.x += sway * (gust * 0.085 + flut * 0.022); transformed.z += sway * (flut * 0.026 + gust * 0.03); transformed.y += sway * flut * 0.012;', ''
  ].join('\n');
  function swayed(s) {
    s.uniforms.csTime = U.time;
    s.vertexShader = 'uniform float csTime; attribute float sway;\n' + splice(s.vertexShader, 'begin_vertex', SWAY);
  }
  var ONE_SIDE = 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;';
  var leafMat = null, leafDepth = null;
  function leaf() {
    if (leafMat) return leafMat;
    leafMat = new THREE.MeshStandardMaterial({ map: leafSheet(), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82, metalness: 0, color: CS.linear(0xf2f2f2) });
    leafMat.envMapIntensity = 0.3; leafMat.userData.sway = true;
    leafMat.customProgramCacheKey = function () { return 'csleaf'; };
    leafMat.onBeforeCompile = function (s) {
      swayed(s);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ONE_SIDE);
      // sun through the leaves
      s.fragmentShader = splice(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance += diffuseColor.rgb * 0.07;');
    };
    leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.42, side: THREE.DoubleSide });
    leafDepth.onBeforeCompile = swayed; leafDepth.customProgramCacheKey = function () { return 'csleafd'; };
    return leafMat;
  }

  /* --------------------------------------------------------------- feathers
     Four patterns in a row: plain, laced (dark rim), barred, speckled. */
  var plumeTex = null, plumeMat = null;
  function plume() {
    if (plumeMat) return plumeMat;
    plumeTex = sheet(512, 256, function (x) {
      var r = rng(19);
      for (var n = 0; n < 4; n++) {
        x.save(); x.translate(n * 128 + 64, 0);
        x.beginPath(); x.moveTo(-9, 254); x.bezierCurveTo(-62, 190, -62, 70, -28, 22); x.quadraticCurveTo(0, -10, 28, 22); x.bezierCurveTo(62, 70, 62, 190, 9, 254); x.closePath(); x.clip();
        var g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, grey(255)); g.addColorStop(0.55, grey(232)); g.addColorStop(1, grey(168)); x.fillStyle = g; x.fillRect(-64, 0, 128, 256);
        if (n === 2) for (var b = 0; b < 6; b++) { x.strokeStyle = grey(96, 0.75); x.lineWidth = 15; x.beginPath(); x.moveTo(-64, 34 + b * 40); x.quadraticCurveTo(0, 8 + b * 40, 64, 34 + b * 40); x.stroke(); }
        if (n === 3) for (var d = 0; d < 26; d++) { x.fillStyle = grey(r() < 0.5 ? 110 : 255, 0.8); x.beginPath(); x.ellipse((r() - 0.5) * 90, r() * 190, 4 + r() * 5, 6 + r() * 6, 0, 0, 6.3); x.fill(); }
        for (var k = 0; k < 90; k++) { var y = k * 3, s = k % 2 ? 1 : -1; x.strokeStyle = grey(k % 4 < 2 ? 255 : 120, 0.3); x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, y + 26); x.quadraticCurveTo(s * 30, y + 12, s * 62, y - 14); x.stroke(); }
        if (n === 1) { x.strokeStyle = grey(92, 0.95); x.lineWidth = 19; x.beginPath(); x.moveTo(-60, 170); x.bezierCurveTo(-62, 90, -50, 40, -28, 22); x.quadraticCurveTo(0, -10, 28, 22); x.bezierCurveTo(50, 40, 62, 90, 60, 170); x.stroke(); }
        x.strokeStyle = grey(255, 0.75); x.lineWidth = 3; x.beginPath(); x.moveTo(0, 256); x.lineTo(0, 18); x.stroke();
        x.restore();
      }
    }, 225);
    plumeMat = new THREE.MeshStandardMaterial({ map: plumeTex, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.62, metalness: 0 });
    plumeMat.envMapIntensity = 0.5;
    plumeMat.customProgramCacheKey = function () { return 'csplume'; };
    plumeMat.onBeforeCompile = function (s) {
      s.fragmentShader = splice(s.fragmentShader.replace('#include <normal_fragment_begin>', ONE_SIDE), 'emissivemap_fragment',
        'float fz = 1.0 - saturate(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * fz * fz * 0.3;');
    };
    plumeMat.userData.plume = true;
    return plumeMat;
  }

  /* ---------------------------------------------------------------- ground */
  function rgb(h, a) { return 'rgba(' + (h >> 16 & 255) + ',' + (h >> 8 & 255) + ',' + (h & 255) + ',' + (a == null ? 1 : a) + ')'; }
  var S = 512;
  function tiled(px, py, r, fn) {       // draw at every edge it overlaps, so the picture repeats
    for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var x = px + i * S, y = py + j * S; if (x > -r && x < S + r && y > -r && y < S + r) fn(x, y); }
  }
  function blots(x, r, cols, n, a, b, al) {
    for (var i = 0; i < n; i++) { var c = cols[Math.floor(r() * cols.length)], R = a + r() * (b - a); tiled(r() * S, r() * S, R, function (px, py) { var g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, rgb(c, al)); g.addColorStop(1, rgb(c, 0)); x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2); }); }
  }
  function strokes(x, r, cols, n, l0, l1, w, al, lean) {
    for (var i = 0; i < n; i++) { var c = cols[Math.floor(r() * cols.length)], l = l0 + r() * (l1 - l0), a = (r() - 0.5) * (lean || 1.2); tiled(r() * S, r() * S, l, function (px, py) { x.strokeStyle = rgb(c, al); x.lineWidth = w * (0.6 + 0.8 * hash(i)); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.sin(a) * l * 0.3, py - l * 0.6, px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke(); }); }
  }
  function dots(x, r, cols, n, a, b, al) { for (var i = 0; i < n; i++) { var c = cols[Math.floor(r() * cols.length)], R = a + r() * (b - a); tiled(r() * S, r() * S, R, function (px, py) { x.fillStyle = rgb(c, al); x.beginPath(); x.arc(px, py, R, 0, 6.3); x.fill(); }); } }
  function waves(x, light, dark, n, amp, al) {
    for (var i = 0; i < n; i++) for (var k = 0; k < 2; k++) { x.strokeStyle = rgb(k ? light : dark, al); x.lineWidth = S / n * 0.34; x.beginPath(); for (var p = -8; p <= S + 8; p += 8) { var y = (i + k * 0.45) * S / n + Math.sin(p / S * 6.2832 * 2 + i * 0.7 * 0) * amp + Math.sin(p / S * 6.2832 * 5 + i * 6.2832 / n * 3) * amp * 0.45; if (p < 0) x.moveTo(p, y); else x.lineTo(p, y); } x.stroke(); }
  }
  function cracks(x, r, n, col, w, al, base, vary) {          // a floor of broken plates
    var pts = [], i, j; for (i = 0; i < n; i++) for (j = 0; j < n; j++) pts.push([(i + 0.15 + r() * 0.7) * S / n, (j + 0.15 + r() * 0.7) * S / n, r()]);
    var img = x.getImageData(0, 0, S, S), d = img.data, cr = col >> 16 & 255, cg = col >> 8 & 255, cb = col & 255;
    for (var y = 0; y < S; y++) for (var q = 0; q < S; q++) {
      var a = 1e9, b = 1e9, id = 0, gi = Math.floor(q / S * n), gj = Math.floor(y / S * n);
      for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { var ii = (gi + i + n) % n, jj = (gj + j + n) % n, p = pts[ii * n + jj], dx = p[0] + (gi + i - ii) / n * S - q, dy = p[1] + (gj + j - jj) / n * S - y, e = Math.sqrt(dx * dx + dy * dy); if (e < a) { b = a; a = e; id = p[2]; } else if (e < b) b = e; }
      var k = Math.max(0, 1 - (b - a) / w) * al, o = (y * S + q) * 4, v = 1 + (id - 0.5) * vary + Math.min(0.12, (b - a) / w * 0.05);
      d[o] = d[o] * v * (1 - k) + cr * k; d[o + 1] = d[o + 1] * v * (1 - k) + cg * k; d[o + 2] = d[o + 2] * v * (1 - k) + cb * k;
    }
    x.putImageData(img, 0, 0);
  }
  var G = {
    farm: function (x, r) { blots(x, r, [0x9ccc58, 0x5c9438, 0x86bc4c, 0x74a83e], 46, 30, 110, 0.5); strokes(x, r, [0xb4dc70, 0x4c8030, 0x94c454, 0x3e6e28, 0xcbe884], 5200, 7, 19, 1.7, 0.75); dots(x, r, [0xffffff, 0xffe27a, 0xffc4d8], 46, 1.6, 3.2, 0.95); },
    swamp: function (x, r) { blots(x, r, [0x7c8c42, 0x4a5a2c, 0x5c5234, 0x8a9a50], 50, 30, 120, 0.6); strokes(x, r, [0x9aac58, 0x46582a, 0x727c36], 3600, 7, 20, 1.8, 0.65); blots(x, r, [0x3c3a26], 9, 26, 60, 0.7); dots(x, r, [0xc8d890], 60, 1, 2.4, 0.5); },
    forest: function (x, r) { blots(x, r, [0x5ca470, 0x2e6a50, 0x40866a, 0x6a6a98], 54, 24, 110, 0.5); strokes(x, r, [0x84c890, 0x2a5c48, 0x58a47c], 3800, 5, 15, 1.7, 0.7); for (var i = 0; i < 80; i++) tiled(r() * S, r() * S, 12, function (px, py) { x.fillStyle = rgb([0x8a6ab8, 0x4a7ab0, 0xb08ac8][i % 3], 0.8); x.beginPath(); x.ellipse(px, py, 7, 3.2, i, 0, 6.3); x.fill(); }); dots(x, r, [0xc0fff0], 40, 1, 2.2, 0.9); },
    beach: function (x, r) { waves(x, 0xfff0c8, 0xe2b870, 15, 6, 0.4); blots(x, r, [0xfff0c4, 0xe8c07c], 30, 30, 90, 0.35); dots(x, r, [0xb88c50, 0xfff8e0, 0xd8a868], 2600, 0.6, 1.5, 0.5); dots(x, r, [0xffffff, 0xff9a84, 0xf6c8a0], 18, 2.4, 5, 0.9); },
    desert: function (x, r) { waves(x, 0xffdc98, 0xcc8c40, 11, 9, 0.5); blots(x, r, [0xffd890, 0xd89c50], 26, 40, 120, 0.35); dots(x, r, [0xa87038, 0xffeebb], 2400, 0.6, 1.4, 0.45); },
    candy: function (x, r) { blots(x, r, [0xffc0dc, 0xff84b8, 0xffaed2], 40, 30, 100, 0.5); for (var i = 0; i < 12; i++) tiled(r() * S, r() * S, 50, function (px, py) { x.strokeStyle = rgb(0xfff0f8, 0.45); x.lineWidth = 6; x.beginPath(); for (var a = 0; a < 15; a += 0.3) { var q = a * 2.6; x.lineTo(px + Math.cos(a + i) * q, py + Math.sin(a + i) * q); } x.stroke(); }); for (i = 0; i < 260; i++) { var c = [0xff4a7a, 0xffd02a, 0x5ad86a, 0x4ab0ff, 0xb070ff, 0xffffff][i % 6], a0 = r() * 3.2; tiled(r() * S, r() * S, 12, function (px, py) { x.lineCap = 'round'; x.strokeStyle = rgb(0x90305c, 0.3); x.lineWidth = 5; x.beginPath(); x.moveTo(px + 1.5, py + 2.5); x.lineTo(px + Math.cos(a0) * 11 + 1.5, py + Math.sin(a0) * 11 + 2.5); x.stroke(); x.strokeStyle = rgb(c); x.lineWidth = 4.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a0) * 11, py + Math.sin(a0) * 11); x.stroke(); }); } x.lineCap = 'butt'; },
    ice: function (x, r) { waves(x, 0xffffff, 0xb4d4f0, 8, 14, 0.3); blots(x, r, [0xffffff, 0xa8ccec, 0xe4f2ff], 40, 30, 120, 0.5); for (var i = 0; i < 12; i++) { var px = r() * S, py = r() * S, a = r() * 6; tiled(px, py, 130, function (u, v) { x.strokeStyle = rgb(0x84b8e4, 0.4); x.lineWidth = 1.6; x.beginPath(); x.moveTo(u, v); for (var k = 1; k < 7; k++) x.lineTo(u + Math.cos(a + Math.sin(k * 9 + i) * 0.5) * k * 17, v + Math.sin(a + Math.sin(k * 9 + i) * 0.5) * k * 17); x.stroke(); }); } dots(x, r, [0xffffff], 900, 0.6, 1.6, 0.9); },
    city: function (x, r) { blots(x, r, [0x8a6e78, 0x54424e, 0x7a6462], 30, 30, 90, 0.5); cracks(x, r, 11, 0x2c2230, 9, 0.85, 0, 0.5); dots(x, r, [0x9a8088, 0x3c303c], 900, 0.8, 2, 0.4); },
    thunder: function (x, r) { blots(x, r, [0x8c90ae, 0x585c78, 0x6e7290], 40, 30, 110, 0.5); cracks(x, r, 6, 0x34364c, 6, 0.8, 0, 0.34); strokes(x, r, [0xa0a4c0, 0x4a4e68], 900, 6, 18, 1.1, 6); },
    fire: function (x, r) { blots(x, r, [0x74443a, 0x3c2224, 0x58302c], 40, 30, 100, 0.5); cracks(x, r, 6, 0x1c0c0e, 12, 0.85, 0, 0.5); dots(x, r, [0x8a5a4a, 0x2a1618], 1200, 0.8, 2.2, 0.5); },
    clouds: function (x, r) { blots(x, r, [0xffffff, 0xf4c8ea, 0xd8d4ff, 0xffeedd], 60, 40, 130, 0.5); for (var i = 0; i < 26; i++) tiled(r() * S, r() * S, 60, function (px, py) { x.strokeStyle = rgb(0xffffff, 0.5); x.lineWidth = 5; x.beginPath(); for (var a = 0; a < 5; a += 0.3) x.lineTo(px + Math.cos(a + i) * (8 + a * 7), py + Math.sin(a + i) * (5 + a * 4)); x.stroke(); }); dots(x, r, [0xffe890, 0xffffff], 90, 1, 2.4, 0.9); },
    galaxy: function (x, r) { blots(x, r, [0x9468e0, 0x5438a0, 0x3c7ab8, 0xb058c0], 46, 40, 130, 0.45); for (var i = 0; i < 26; i++) { var R = 6 + r() * r() * 40; tiled(r() * S, r() * S, R * 1.4, function (px, py) { var g = x.createRadialGradient(px - R * 0.2, py - R * 0.2, R * 0.2, px, py, R); g.addColorStop(0, rgb(0x3a2478, 0.75)); g.addColorStop(0.8, rgb(0x4a3090, 0.5)); g.addColorStop(0.92, rgb(0xc0a0ff, 0.75)); g.addColorStop(1, rgb(0xc0a0ff, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, 6.3); x.fill(); }); } dots(x, r, [0xffffff, 0x8affea, 0xffb0f0], 420, 0.6, 1.6, 0.9); }
  };
  var groundTex = {};
  function groundMap(id, base) {
    if (!groundTex[id]) {
      var c = document.createElement('canvas'); c.width = c.height = S;
      var x = c.getContext('2d'); x.fillStyle = rgb(base); x.fillRect(0, 0, S, S);
      (G[id] || G.farm)(x, rng(id.length * 77 + id.charCodeAt(0)));
      var t = CS.srgb(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      groundTex[id] = t;
    }
    return groundTex[id];
  }
  /* The map is laid by world position, so every piece of ground joins up. */
  var WORLD_V = 'vW = (modelMatrix * vec4(transformed, 1.0)).xyz;';
  function ground(id, base, scale, o) {
    o = o || {};
    var t = groundMap(id, base), m = new THREE.MeshStandardMaterial({ color: CS.linear(o.color || 0xf0f0f0), roughness: 0.94, side: o.side || THREE.FrontSide });
    m.envMapIntensity = 0.3;
    var key = 'csg' + (id === 'fire' ? 'f' : id === 'ice' || id === 'galaxy' ? 's' : '') + (LOW() ? 'l' : '');
    var still = id === 'city' || id === 'galaxy';
    m.customProgramCacheKey = function () { return key + (still ? 'x' : ''); };
    m.onBeforeCompile = function (s) {
      s.uniforms.csNoise = noise(); s.uniforms.csTime = U.time; s.uniforms.csMap = { value: t }; s.uniforms.csScale = { value: scale };
      s.vertexShader = 'varying vec3 vW;\n' + splice(s.vertexShader, 'begin_vertex', WORLD_V);
      var f = 'uniform sampler2D csMap; uniform float csScale; varying vec3 vW; varying vec4 vLx;\n'.replace(' varying vec4 vLx;', '') + HEAD.replace('varying vec4 vL;', '') + s.fragmentShader;
      f = splice(f, 'color_fragment', [
        'vec2 gp = vW.xz * csScale; vec3 g1 = texture2D(csMap, gp).rgb; g1 *= g1 * (0.305306011 * g1 + 0.682171111) + 0.012522878;',
        'vec3 g2 = texture2D(csMap, gp.yx * 0.37 + 0.31).rgb; g2 *= g2 * (0.305306011 * g2 + 0.682171111) + 0.012522878;',
        'vec4 gn = texture2D(csNoise, gp * 0.11), gf = texture2D(csNoise, gp * 0.83);',
        'vec3 gc = mix(g1, g2, smoothstep(0.42, 0.66, gn.r)); gc *= 0.8 + gn.a * 0.5;',                // two layers, so it never looks tiled
        still ? '' : 'float sh = texture2D(csNoise, vW.xz * 0.011 + csTime * vec2(0.0052, 0.0021)).r; gc *= mix(0.74, 1.08, smoothstep(0.36, 0.6, sh));',
        id === 'fire' ? 'float ck = smoothstep(0.09, 0.0, texture2D(csNoise, gp * 0.42 + (gf.r - 0.5) * 0.05).b) * smoothstep(0.3, 0.62, texture2D(csNoise, gp * 0.2 + csTime * 0.006).r); csE = vec3(1.9, 0.42, 0.05) * ck * (0.8 + 0.3 * sin(csTime * 1.7 + gn.r * 20.0));' : '',
        id === 'ice' || id === 'galaxy' ? 'float gl = texture2D(csNoise, gp * 3.1).g; csE = vec3(0.55, 0.62, 0.75) * smoothstep(0.8, 0.95, gl) * (0.5 + 0.5 * sin(csTime * 2.6 + gf.r * 70.0));' : '',
        'csH = dot(g1, vec3(0.4)) + gf.r * 0.35; diffuseColor.rgb *= gc;'].join('\n'));
      f = splice(f, 'normal_fragment_maps', LOW() ? '' : 'normal = csBump(normal, -vViewPosition, csH, 0.1);');
      s.fragmentShader = splice(f, 'emissivemap_fragment', 'totalEmissiveRadiance += csE;');
    };
    return m;
  }

  /* ----------------------------------------------------------------- water */
  /* The ocean's own waves: three sets of swell rolling the same way across
     the world, long ones for the whole map and short ones for close to. x is
     how high the water stands, y the white along the top. Both the open sea
     and the shallows ask this, so a wave runs from one into the other. */
  var SWELL = [
    'vec2 csSwell(vec2 p, float near) {',
    '  vec4 a = texture2D(csNoise, p * 0.0052), b = texture2D(csNoise, p * 0.023 - csTime * vec2(0.006, 0.002)), c = texture2D(csNoise, p * 0.17 - csTime * vec2(0.03, 0.01));',
    '  float w = a.r * 9.0 + b.r * 2.6 + a.g * 1.6, s1 = sin(dot(p, vec2(0.95, 0.31)) * 0.62 - csTime * 1.15 + w) * 0.5 + 0.5, s2 = sin(dot(p, vec2(0.84, -0.54)) * 1.15 - csTime * 1.7 + w * 1.4) * 0.5 + 0.5, s3 = sin(dot(p, vec2(0.78, 0.62)) * 2.7 - csTime * 2.7 + w * 2.0) * 0.5 + 0.5;',
    '  float k = smoothstep(0.28, 0.66, b.a); s1 = s1 * s1 * mix(0.35, 1.0, k); s2 = s2 * s2 * (1.15 - k); s3 *= s3 * near;',
    '  float top = smoothstep(0.6, 0.95, s1) + smoothstep(0.72, 1.0, s2) * 0.7 + smoothstep(0.8, 1.0, s3 * (0.6 + c.r * 0.6)) * 0.45;',
    '  return vec2(s1 * 0.55 + s2 * 0.32 + s3 * 0.2, top * smoothstep(0.4, 0.66, c.r * 0.6 + c.g * 0.4) * (0.42 + 0.58 * near));',
    '}', ''].join('\n');
  var SEA = [
    'vec2 wq = vW.xz; vec4 w1 = texture2D(csNoise, wq * 0.021 + csTime * vec2(0.006, 0.004)), w2 = texture2D(csNoise, wq * 0.067 - csTime * vec2(0.011, -0.006)), w3 = texture2D(csNoise, wq * 0.19 + csTime * vec2(-0.02, 0.016));',
    'csH = w1.r * 0.5 + w2.r * 0.32 + w3.g * 0.18; float crest = smoothstep(0.56, 0.74, w2.a * 0.55 + w3.r * 0.45) * smoothstep(0.35, 0.75, w1.r);',
    'diffuseColor.rgb *= 0.62 + csH * 0.75; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(0.22), crest * csFoam * smoothstep(170.0, 60.0, length(vViewPosition)));', ''].join('\n');
  var ROLL = [
    'float far = length(vViewPosition), nearK = smoothstep(70.0, 18.0, far); vec2 sw = csSwell(vW.xz, nearK); vec4 w1 = texture2D(csNoise, vW.xz * 0.012 + csTime * vec2(0.003, 0.002)), w3 = texture2D(csNoise, vW.xz * 0.19 + csTime * vec2(-0.02, 0.016));',
    'csH = sw.x * 0.85 + w3.g * 0.15 * nearK; diffuseColor.rgb *= 0.5 + sw.x * 0.85 + (w1.r - 0.5) * 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.8, 1.35, 1.25) + vec3(0.01, 0.05, 0.05), smoothstep(0.25, 0.8, sw.x));',
    'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.93, 0.96), clamp(sw.y * (0.35 + smoothstep(0.42, 0.7, w3.r * 0.5 + w3.g * 0.5) * 0.9), 0.0, 1.0) * csFoam);', ''].join('\n');
  function sea(o) {
    o = o || {};
    var m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 });
    m.envMapIntensity = 0.5;
    var foam = { value: o.foam == null ? 0.6 : o.foam };
    m.userData.foam = foam;
    m.customProgramCacheKey = function () { return 'cssea' + (o.swell ? 'w' : ''); };
    m.onBeforeCompile = function (s) {
      s.uniforms.csNoise = noise(); s.uniforms.csTime = U.time; s.uniforms.csFoam = foam;
      s.vertexShader = 'varying vec3 vW;\n' + splice(s.vertexShader, 'begin_vertex', WORLD_V);
      var f = 'uniform float csFoam; varying vec3 vW;\n' + HEAD.replace('varying vec4 vL;', '') + (o.swell ? SWELL : '') + s.fragmentShader;
      f = splice(f, 'color_fragment', o.swell ? ROLL : SEA);
      s.fragmentShader = splice(f, 'normal_fragment_maps', 'normal = csBump(normal, -vViewPosition, csH, ' + (o.swell ? '1.3 * smoothstep(60.0, 10.0, length(vViewPosition))' : '1.5 * smoothstep(130.0, 25.0, length(vViewPosition))') + ');');
    };
    return m;
  }
  /* Melted chocolate, thick and shiny. In a pool it turns slowly, with rings
     spreading from wherever it is being poured in (`from`, a world x and z);
     with no `from` it is the pouring itself, running down the piece's v. */
  function cocoa(from) {
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: from ? 0.2 : 0.3, metalness: 0, side: from ? THREE.FrontSide : THREE.DoubleSide });
    m.envMapIntensity = 0.9;
    m.customProgramCacheKey = function () { return 'cscocoa' + (from ? 'p' : 'f'); };
    m.onBeforeCompile = function (s) {
      s.uniforms.csNoise = noise(); s.uniforms.csTime = U.time; s.uniforms.csFrom = { value: new THREE.Vector2(from ? from[0] : 0, from ? from[1] : 0) };
      s.vertexShader = 'varying vec3 vW; varying vec2 vF;\n' + splice(s.vertexShader, 'begin_vertex', WORLD_V + ' vF = uv;');
      var f = 'uniform vec2 csFrom; varying vec3 vW; varying vec2 vF;\n' + HEAD.replace('varying vec4 vL;', '') + s.fragmentShader;
      f = splice(f, 'color_fragment', [
        'vec3 dark = vec3(0.04, 0.011, 0.005), milk = vec3(0.17, 0.058, 0.021), cream = vec3(0.72, 0.46, 0.26);', from ? [
          'vec2 d = vW.xz - csFrom; float r = length(d), a = texture2D(csNoise, vW.xz * 0.035 + csTime * vec2(0.002, 0.0014)).r, b = texture2D(csNoise, vW.xz * 0.06 - csTime * 0.0016 + a * 0.12).r;',
          'float ring = sin(r * 8.0 - csTime * 3.4 + a * 3.0) * exp(-r * 0.62), q = fract(b * 3.2 + r * 0.2 - csTime * 0.035), swirl = smoothstep(0.1, 0.0, abs(q - 0.5)) * smoothstep(0.35, 0.6, a);',
          'vec3 cc = mix(dark, milk, smoothstep(0.25, 0.75, b) * 0.75 + ring * 0.3 + 0.12); cc = mix(cc, cream, swirl * 0.6 + smoothstep(1.1, 0.3, r + (a - 0.5)) * 0.22);',
          'csH = b * 0.35 + ring * 0.5;'].join('\n') : [
          'float s1 = texture2D(csNoise, vec2(vF.x * 0.42, vF.y * 0.07 + csTime * 0.1)).r, s2 = texture2D(csNoise, vec2(vF.x * 1.1 + 0.3, vF.y * 0.11 + csTime * 0.16)).g;',
          'float st = s1 * 0.6 + s2 * 0.4; vec3 cc = mix(dark, milk, smoothstep(0.3, 0.68, st)); cc = mix(cc, cream, smoothstep(0.62, 0.76, st) * 0.3); csH = st * 0.8;'].join('\n'),
        'diffuseColor.rgb = cc;'].join('\n'));
      s.fragmentShader = splice(f, 'normal_fragment_maps', 'normal = csBump(normal, -vViewPosition, csH, ' + (from ? '0.2' : '0.06') + ');');
    };
    return m;
  }
  var OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n';
  /* A material that lights itself: lava, outer space, surf, aurora... */
  function shader(uniforms, vert, frag, o) {
    o = o || {};
    var u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    u.csTime = U.time; u.csNoise = noise(); u.csFlash = U.flash;
    for (var k in uniforms) u[k] = uniforms[k];
    var head = 'uniform float csTime; uniform sampler2D csNoise; uniform float csFlash;\n';
    return new THREE.ShaderMaterial({ uniforms: u, fog: !o.nofog, transparent: !o.solid, depthWrite: !!o.solid, side: o.side || THREE.FrontSide,
      blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: head + '#include <fog_pars_vertex>\n' + vert,
      fragmentShader: head + '#include <common>\n#include <fog_pars_fragment>\n' + frag.replace('OUT;', OUT) });
  }
  var FLAT_V = 'varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}';
  function lava(hex) {
    return shader({ csCol: { value: CS.linear(hex || 0xff6a1a) } }, FLAT_V, [
      'uniform vec3 csCol; varying vec2 vU; varying vec3 vW; void main() { vec2 p = vW.xz * 0.05; float w = texture2D(csNoise, p * 0.6 + csTime * 0.004).r;',
      'vec4 a = texture2D(csNoise, p + w * 0.25 + csTime * vec2(0.005, 0.002)), b = texture2D(csNoise, p * 2.3 - csTime * 0.007);',
      'float hot = smoothstep(0.34, 0.0, a.b) * 0.9 + smoothstep(0.5, 0.85, a.r) * 0.8 + (b.r - 0.5) * 0.35; vec3 c = mix(vec3(0.07, 0.015, 0.012), csCol * 1.1, clamp(hot, 0.0, 1.0)); c += vec3(1.3, 0.7, 0.15) * smoothstep(0.7, 1.3, hot);',
      'gl_FragColor = vec4(c, 1.0); OUT; }'].join('\n'), { solid: true });
  }
  function space(deep, glow) {
    return shader({ csA: { value: CS.linear(deep) }, csB: { value: CS.linear(glow) } }, FLAT_V, [
      'uniform vec3 csA, csB; varying vec2 vU; varying vec3 vW; float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }',
      'float star(vec2 p, float s) { vec2 c = floor(p * s), f = fract(p * s) - 0.5; float r = h(c); vec2 o = (vec2(h(c + 3.1), h(c + 7.7)) - 0.5) * 0.7; return step(0.82, r) * smoothstep(0.1 * r, 0.0, length(f - o)) * (0.55 + 0.45 * sin(csTime * (1.0 + r * 4.0) + r * 90.0)); }',
      'void main() { vec2 p = vW.xz; float n = texture2D(csNoise, p * 0.006 + csTime * 0.0012).r, m = texture2D(csNoise, p * 0.014 - csTime * 0.002 + n * 0.2).a;',
      'vec3 c = csA + csB * smoothstep(0.4, 0.95, n * 0.6 + m * 0.55) * 0.75 + vec3(0.5, 0.12, 0.4) * smoothstep(0.62, 0.95, m) * 0.35; c += vec3(1.0, 0.95, 0.85) * (star(p, 0.55) + star(p + 9.0, 0.28) * 1.4 + star(p + 4.0, 1.1) * 0.5) * 1.5;',
      'gl_FragColor = vec4(c, 1.0); OUT; }'].join('\n'), { solid: true });
  }
  /* Waves running up a shore. The ring's v goes from the sand to the deep. */
  function surf(hex) {
    return shader({ csCol: { value: CS.linear(hex == null ? 0xffffff : hex) } }, FLAT_V, [
      'uniform vec3 csCol; varying vec2 vU; varying vec3 vW; void main() { float n = texture2D(csNoise, vW.xz * 0.09 + csTime * 0.01).r, g = texture2D(csNoise, vW.xz * 0.33 - csTime * 0.02).g;',
      'float d = vU.y + (n - 0.5) * 0.5, w = fract(d * 2.2 + csTime * 0.12); float line = smoothstep(0.0, 0.1, w) * smoothstep(0.55, 0.1, w); float lip = smoothstep(0.24, 0.0, d + (g - 0.5) * 0.25);',
      'float a = (line * smoothstep(0.3, 0.6, g) * (1.0 - d) + lip) * smoothstep(1.0, 0.5, vU.y); gl_FragColor = vec4(csCol * 1.25, clamp(a, 0.0, 1.0) * 0.85); OUT; }'].join('\n'));
  }
  /* The map's country: one painting of it, with grain, worn rock where it is
     steep, wet sand where it meets the sea, and cloud shadows crossing it. */
  function terrain(map) {
    var m = new THREE.MeshStandardMaterial({ map: map, color: CS.linear(0xf4f4f4), roughness: 0.94 });
    m.envMapIntensity = 0.3;
    m.customProgramCacheKey = function () { return 'csterrain' + LOW(); };
    m.onBeforeCompile = function (s) {
      s.uniforms.csNoise = noise(); s.uniforms.csTime = U.time;
      s.vertexShader = 'varying vec3 vW; varying float vUp;\n' + splice(s.vertexShader, 'begin_vertex', WORLD_V + ' vUp = normal.y;');
      var f = 'varying vec3 vW; varying float vUp;\n' + HEAD.replace('varying vec4 vL;', '') + s.fragmentShader;
      f = splice(f, 'color_fragment', [
        'vec4 gn = texture2D(csNoise, vW.xz * 0.05), gf = texture2D(csNoise, vW.xz * 0.31), gd = texture2D(csNoise, vW.xz * 1.3); vec4 gs = texture2D(csNoise, vec2((vW.x + vW.z) * 0.09, vW.y * 0.55));',
        'vec3 base = diffuseColor.rgb; float lum = dot(base, vec3(0.3, 0.5, 0.2)); base *= (0.78 + gn.a * 0.46) * (0.84 + gd.r * 0.32);',
        'vec3 rock = mix(base, vec3(0.3, 0.26, 0.24) * (0.5 + lum), 0.55) * (0.55 + gs.r * 0.85); base = mix(rock, base, smoothstep(0.66, 0.86, vUp + (gf.r - 0.5) * 0.22));',
        'base *= mix(0.55, 1.0, smoothstep(-1.05, -0.55, vW.y + (gf.r - 0.5) * 0.3)); float sh = texture2D(csNoise, vW.xz * 0.011 + csTime * vec2(0.0052, 0.0021)).r; base *= mix(0.76, 1.08, smoothstep(0.36, 0.6, sh));',
        'csH = gd.r * 0.6 + gf.a * 0.5 + lum * 0.5; diffuseColor.rgb = base;'].join('\n'));
      s.fragmentShader = splice(f, 'normal_fragment_maps', LOW() ? '' : 'normal = csBump(normal, -vViewPosition, csH, 0.14);');
    };
    return m;
  }
  /* Clear water: sand, weed and dancing light on the bottom, all of it going
     turquoise and then blue as the bed drops away, and the surf running in.
     uv.x is how far offshore it is, uv.y how deep. */
  function shallows() {
    return shader({}, FLAT_V, [
      SWELL,
      'varying vec2 vU; varying vec3 vW; void main() { float d = vU.y; if (d < -0.1) discard; vec2 p = vW.xz; vec4 n = texture2D(csNoise, p * 0.09 + csTime * 0.008), g = texture2D(csNoise, p * 0.33 - csTime * 0.02), f = texture2D(csNoise, p * 0.071), q = texture2D(csNoise, p * 0.62);',
      'float far = length(vW - cameraPosition), nearK = smoothstep(70.0, 18.0, far), dd = max(d, 0.0); vec2 sw = csSwell(p, nearK), bend = (n.rg - 0.5) * 0.1;',
      'float rip = sin((p.x * 0.7 + p.y * 1.5 + f.r * 7.0) * 4.6) * 0.5 + 0.5; vec3 bed = vec3(0.80, 0.66, 0.40) * (0.78 + q.r * 0.34 + rip * 0.12 * nearK);',
      'bed = mix(bed, vec3(0.07, 0.22, 0.13) * (0.6 + q.g * 0.8), smoothstep(0.55, 0.68, f.a + (q.r - 0.5) * 0.16) * smoothstep(0.35, 0.9, dd) * 0.8);',
      'float l1 = texture2D(csNoise, p * 0.115 + bend + csTime * vec2(0.012, 0.007)).b, l2 = texture2D(csNoise, p * 0.142 - bend - csTime * vec2(0.009, 0.013)).b; bed += vec3(0.5, 0.52, 0.36) * smoothstep(0.2, 0.0, min(l1, l2) + 0.03) * exp(-dd * 0.55) * smoothstep(0.05, 0.4, dd) * (0.25 + 0.75 * nearK);',
      'vec3 see = exp(-dd * vec3(1.9, 0.5, 0.42)), wat = mix(vec3(0.05, 0.56, 0.56), vec3(0.012, 0.15, 0.30), smoothstep(0.9, 3.6, dd)); vec3 c = bed * see + wat * (1.0 - see); c *= 0.84 + sw.x * 0.42;',
      'float s = vU.x + 0.45, w = fract(s * 0.5 + csTime * 0.15 + n.r * 0.9), line = smoothstep(0.0, 0.07, w) * smoothstep(0.34, 0.07, w) * smoothstep(3.8, 1.2, s) * smoothstep(0.36, 0.6, g.g * 0.6 + g.r * 0.4), lip = smoothstep(0.12, 0.0, d + (g.g - 0.5) * 0.12);',
      'float foam = clamp(line * 0.75 + lip + sw.y * smoothstep(0.7, 2.4, dd) * 0.5, 0.0, 1.0); gl_FragColor = vec4(mix(c, vec3(1.05), foam), 1.0 - smoothstep(2.3, 4.9, d)); OUT; }'].join('\n'));
  }
  /* space() with a soft edge, to hang in an ordinary sky. */
  function nebula(deep, glow) {
    var m = space(deep, glow);
    m.transparent = true; m.depthWrite = false;
    m.fragmentShader = m.fragmentShader.replace('vec4(c, 1.0)', 'vec4(c, smoothstep(1.0, 0.45, length(vU - 0.5) * 2.0 + (m - 0.5) * 0.7))');
    return m;
  }
  /* A flat ring between two outlines; edge(angle, grow) gives [x, z]. */
  function annulus(edge, g0, g1, y0, y1) {
    var pos = [], uv = [], nor = [], idx = [], N = 84;
    for (var i = 0; i <= N; i++) { var a = i / N * 6.28318, p = edge(a, g0), q = edge(a, g1); pos.push(p[0], y0, p[1], q[0], y1, q[1]); nor.push(0, 1, 0, 0, 1, 0); uv.push(i / N, 0, i / N, 1); if (i < N) { var k = i * 2; idx.push(k, k + 3, k + 1, k, k + 2, k + 3); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.userData.baked = true;
    return g;
  }

  /* ------------------------------------------------------------------- fog
     A cloud is a crowd of big soft cards that always face you. Each one's
     edge is torn away by two layers of drifting noise, so no two look alike
     and none of them ever holds still. list: [x, y, z, size, density]. */
  var FOG_V = [
    'attribute vec4 aP; attribute vec2 aQ; varying vec2 vP; varying float vS, vA, vB; uniform float csPart, csRise; uniform vec3 csWind;',
    'void main() { vP = position.xy; vS = aQ.x; vec3 c = aP.xyz; float size = aP.w, life = 1.0;',
    '  if (csRise > 0.0) { float k = fract(aQ.x * 7.13 + csTime * csWind.z); c.y += k * csRise; c.x += k * k * csWind.x + sin(k * 5.0 + aQ.x * 40.0) * size * 0.25; c.z += k * k * csWind.y; size *= 0.35 + k * 1.5; life = smoothstep(0.0, 0.12, k) * (1.0 - k) * 1.3; }',
    '  else { c.x += sin(csTime * 0.11 + aQ.x * 40.0) * size * 0.16; c.y += sin(csTime * 0.17 + aQ.x * 70.0) * size * 0.06; c.z += cos(csTime * 0.09 + aQ.x * 30.0) * size * 0.08; }',
    '  float l = length(c.xz) + 0.001; vec2 away = l > 0.5 ? c.xz / l : vec2(0.7); c.xz += away * csPart * (9.0 + 12.0 * fract(aQ.x * 13.7)); c.y += csPart * 2.5; size *= 1.0 + csPart * 0.7;',
    '  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), P = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);',
    '  vec4 w = modelMatrix * vec4(c, 1.0); float ws = length(modelMatrix[0].xyz); w.xyz += (R * position.x * 1.35 + P * position.y * 0.92) * size * ws;',
    '  vB = w.y; vec4 mvPosition = viewMatrix * w; vA = aQ.y * life * smoothstep(2.0, 7.0, -mvPosition.z); gl_Position = projectionMatrix * mvPosition;',
    '#include <fog_vertex>', '}'].join('\n');
  var FOG_F = [
    'uniform vec3 csLit, csDim; uniform float csAlpha, csPart, csFloor, csBolt; varying vec2 vP; varying float vS, vA, vB;',
    'void main() { float r = length(vP); if (r > 1.0) discard; vec2 o = vec2(fract(vS * 17.3), fract(vS * 31.7));',
    '  vec4 a = texture2D(csNoise, vP * 0.2 + o + csTime * vec2(0.007, -0.004)); vec4 b = texture2D(csNoise, vP * 0.52 + o.yx + (a.rg - 0.5) * 0.22 - csTime * vec2(0.013, 0.008)); float f = texture2D(csNoise, vP * 1.3 + o + (b.rg - 0.5) * 0.12 + csTime * 0.016).r;',
    '  float d = 1.0 - r + (a.r - 0.52) * 0.95 + (b.a - 0.5) * 0.55 + (f - 0.5) * 0.24; float al = smoothstep(0.12, 0.78, d) * smoothstep(1.0, 0.72, r);',
    '  al *= vA * csAlpha * smoothstep(csFloor, csFloor + 1.5, vB) * (1.0 - smoothstep(0.0, 1.0, csPart + (b.r - 0.5) * 0.5 * step(0.01, csPart)));',
    '  float lit = clamp(0.5 + vP.y * 0.42 + (b.a - 0.5) * 0.95 + (f - 0.5) * 0.5, 0.0, 1.0); vec3 c = mix(csDim, csLit, lit) * (1.0 + (1.0 - smoothstep(0.1, 0.5, al)) * 0.12) + csLit * csBolt * csFlash * 2.5;',
    '  gl_FragColor = vec4(c, clamp(al, 0.0, 1.0)); OUT; }'].join('\n');
  function fog(list, o) {
    o = o || {};
    list = list.slice().sort(function (a, b) { return a[2] - b[2]; });          // the camera always looks north: far ones first
    var g = new THREE.InstancedBufferGeometry(), P = [], Q = [];
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    list.forEach(function (p, i) { P.push(p[0], p[1], p[2], p[3]); Q.push(hash(i * 3.7 + p[0] + p[2] * 2.1 + (o.seed || 0)), p[4] == null ? 1 : p[4]); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array(Q), 2));
    g.instanceCount = list.length; g.userData.baked = true;
    var w = o.wind || [0, 0, 0.1], u = { csLit: { value: CS.linear(o.lit == null ? 0xffffff : o.lit).multiplyScalar(o.gain || 1.35) }, csDim: { value: CS.linear(o.dim == null ? 0x9aa8cc : o.dim) },
      csAlpha: { value: o.alpha == null ? 1 : o.alpha }, csPart: { value: 0 }, csFloor: { value: o.floor == null ? -999 : o.floor }, csRise: { value: o.rise || 0 }, csWind: { value: new THREE.Vector3(w[0], w[1], w[2]) }, csBolt: { value: o.bolt || 0 } };
    var m = new THREE.Mesh(g, shader(u, FOG_V, FOG_F));
    m.frustumCulled = false; m.renderOrder = o.order == null ? 5 : o.order; m.userData.noBake = true; m.userData.u = u;
    return m;
  }
  /* A bank of it, r across, never the same twice: several drifts of
     different sizes, thick in the middle and trailing off in wisps. */
  function bank(r, seed, n, o) {
    var q = rng(seed * 991 + 17), list = [], heads = [];
    for (var h = 0; h < 5; h++) { var a = q() * 6.28, d = Math.sqrt(q()) * r * 0.62; heads.push([Math.sin(a) * d, Math.cos(a) * d, 0.5 + q() * 0.8]); }
    for (var i = 0; i < n; i++) {
      var H = heads[i % 5], b = q() * 6.28, e = Math.sqrt(q()) * r * 0.62 * H[2], wisp = i > n * 0.78, k = wisp ? 1.7 : 1;
      list.push([H[0] + Math.sin(b) * e * k, 0.2 + q() * (wisp ? 0.6 : 2.6 * H[2]), H[1] + Math.cos(b) * e * k * 0.8, r * (wisp ? 0.2 + q() * 0.14 : 0.24 + q() * 0.22), wisp ? 0.45 : 0.9]);
    }
    return fog(list, o);
  }
  /* Smoke or steam rising from one spot. */
  function plumeOf(x, y, z, size, height, o) {
    var list = [], n = o && o.n || 12;
    for (var i = 0; i < n; i++) list.push([x + (hash(i) - 0.5) * size * 0.5, y, z + (hash(i + 9) - 0.5) * size * 0.5, size, 0.85]);
    var c = {}; for (var k in o) c[k] = o[k];
    c.rise = height; c.wind = o && o.wind || [height * 0.3, 0, 0.09];
    return fog(list, c);
  }

  /* ----------------------------------------------------------- on the air */
  var SHAPE = { petal: 0, leaf: 1, flake: 2, star: 3, bubble: 4, ember: 5, sprinkle: 6, mote: 7 };
  var bitsTex = null, NOHOLE = [1, -1, 1, -1];
  function bits() {
    if (bitsTex) return bitsTex;
    return (bitsTex = sheet(512, 64, function (x) {
      function at(n, f) { x.save(); x.translate(n * 64 + 32, 32); f(); x.restore(); }
      at(0, function () { blade(x, 0, 26, 52, 22, 0, 250); }); at(1, function () { blade(x, 0, 28, 56, 17, 0, 240, true); });
      at(2, function () { x.strokeStyle = '#fff'; x.lineWidth = 4; for (var k = 0; k < 6; k++) { x.rotate(1.0472); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -26); x.moveTo(0, -14); x.lineTo(7, -21); x.moveTo(0, -14); x.lineTo(-7, -21); x.stroke(); } });
      at(3, function () { x.fillStyle = '#fff'; x.beginPath(); for (var k = 0; k < 8; k++) { var R = k % 2 ? 6 : 28; x.lineTo(Math.sin(k * 0.7854) * R, Math.cos(k * 0.7854) * R); } x.fill(); });
      at(4, function () { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 24, 0, 6.3); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-9, -10, 6, 3.5, -0.7, 0, 6.3); x.fill(); });
      [5, 7].forEach(function (n) { at(n, function () { var g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); }); });
      at(6, function () { x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 13; x.beginPath(); x.moveTo(0, -18); x.lineTo(0, 18); x.stroke(); });
    }, 255));
  }
  /* n little things falling (vy < 0), rising or hovering in a box b = [x0, y0,
     z0, w, h, d], each on its own wandering path. */
  function drift(kind, n, b, o) {
    o = o || {};
    var pos = [], sd = [], col = [], cols = (o.colors || [0xffffff]).map(CS.linear), g = new THREE.BufferGeometry();
    for (var i = 0; i < n; i++) { pos.push(hash(i * 1.7 + 1) * b[3], hash(i * 2.9 + 2) * b[4], hash(i * 4.3 + 3) * b[5]); sd.push(hash(i * 5.1)); var c = cols[i % cols.length]; col.push(c.r, c.g, c.b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.userData.baked = true;
    var wind = o.wind || [0.5, 0], m = shader({ csO: { value: new THREE.Vector3(b[0], b[1], b[2]) }, csD: { value: new THREE.Vector3(b[3], b[4], b[5]) }, csV: { value: new THREE.Vector3(wind[0], o.vy || 0, wind[1]) },
      csTex: { value: bits() }, csShape: { value: SHAPE[kind] }, csSize: { value: o.size || 0.2 }, csSpin: { value: o.spin == null ? 1 : o.spin }, csGain: { value: o.gain || 1 }, csWob: { value: o.wobble == null ? 0.6 : o.wobble }, csBlink: { value: o.blink || 0 }, csHole: { value: new THREE.Vector4().fromArray(o.hole || NOHOLE) } },
      ['attribute float aSeed; attribute vec3 aCol; uniform vec3 csO, csD, csV; uniform float csSize, csSpin, csWob, csBlink; uniform vec4 csHole; varying vec3 vC; varying float vR, vA;',
       'void main() { float s = aSeed, t = csTime + s * 90.0; vec3 p = position + csV * t * (0.65 + s * 0.7); p.x += sin(t * (0.7 + s) + s * 40.0) * csWob; p.z += cos(t * (0.6 + s * 0.8) + s * 70.0) * csWob; p.y += sin(t * 0.9 + s * 20.0) * csWob * 0.3;',
       'p = mod(p, csD); vA = smoothstep(0.0, 0.08, p.y / csD.y) * smoothstep(1.0, 0.88, p.y / csD.y); if (csBlink > 0.0) vA *= pow(0.5 + 0.5 * sin(t * (1.0 + s * 1.6) + s * 50.0), csBlink); p += csO; if (p.x > csHole.x && p.x < csHole.y && p.z > csHole.z && p.z < csHole.w) vA = 0.0;',
       'vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; gl_PointSize = csSize * (0.6 + s * 0.8) * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * 450.0 / max(0.5, -mvPosition.z); vC = aCol; vR = csSpin * t * (s - 0.5) * 4.0 + s * 6.0;',
       '#include <fog_vertex>', '}'].join('\n'),
      ['uniform sampler2D csTex; uniform float csShape, csGain; varying vec3 vC; varying float vR, vA; void main() { vec2 q = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); q = mat2(c, -s, s, c) * q * 1.15; if (abs(q.x) > 0.49 || abs(q.y) > 0.49) discard;',
       'vec4 t = texture2D(csTex, vec2((csShape + 0.5 + q.x) / 8.0, 0.5 + q.y)); if (t.a * vA < 0.02) discard; gl_FragColor = vec4(vC * t.rgb * csGain, t.a * vA); OUT; }'].join('\n'), { glow: o.glow });
    var p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7;
    return p;
  }
  /* Slanting rain, drawn as streaks. */
  function rain(n, b, hole) {
    var pos = [], g = new THREE.BufferGeometry();
    for (var i = 0; i < n; i++) { var x = hash(i) * b[3], y = hash(i * 2.3) * b[4], z = hash(i * 3.9) * b[5]; pos.push(x, y, z, x, y, z + 0.0001); }
    var e = []; for (i = 0; i < n; i++) e.push(0, 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); g.userData.baked = true;
    var m = shader({ csO: { value: new THREE.Vector3(b[0], b[1], b[2]) }, csH: { value: b[4] }, csHole: { value: new THREE.Vector4().fromArray(hole || NOHOLE) } }, 'attribute float aE; uniform vec3 csO; uniform vec4 csHole; uniform float csH; varying float vE; void main() { vec3 p = position; p.y = mod(p.y - csTime * 15.0, csH) + aE * 0.75; p.x += aE * 0.16 - p.y * 0.2; p += csO; vE = p.x > csHole.x && p.x < csHole.y && p.z > csHole.z && p.z < csHole.w ? 0.0 : aE; vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      'varying float vE; void main() { gl_FragColor = vec4(0.75, 0.82, 1.0, 0.42 * vE); OUT; }');
    var l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 7;
    return l;
  }
  /* Curtains of northern light: a tall strip, w long. */
  function aurora(w, h, a, b) {
    var g = new THREE.PlaneGeometry(w, h, 60, 1); g.userData.baked = true;
    var m = shader({ csA: { value: CS.linear(a) }, csB: { value: CS.linear(b) } }, 'varying vec2 vU; void main() { vU = uv; vec3 p = position; p.z += sin(p.x * 0.2 + csTime * 0.4) * 2.4 + sin(p.x * 0.47 - csTime * 0.3) * 1.1; vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      'uniform vec3 csA, csB; varying vec2 vU; void main() { float r = texture2D(csNoise, vec2(vU.x * 2.4 + csTime * 0.012, csTime * 0.01)).g, s = texture2D(csNoise, vec2(vU.x * 0.7 - csTime * 0.01, 0.4)).r; float v = smoothstep(0.0, 0.14, vU.y) * pow(1.0 - vU.y, 1.5); gl_FragColor = vec4(mix(csA, csB, vU.y * 1.4) * 1.3, v * (0.2 + r * 0.9) * smoothstep(0.25, 0.7, s) * smoothstep(0.0, 0.15, vU.x) * smoothstep(1.0, 0.85, vU.x)); OUT; }', { glow: true, side: THREE.DoubleSide, nofog: true });
    var q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 4;
    return q;
  }
  /* The sky over the kitchen's island: a deepening dome with moving cloud. */
  var domeU = { csTop: { value: new THREE.Color(0x6fb0e0) }, csLow: { value: new THREE.Color(0xdff0f8) }, csPuff: { value: new THREE.Color(0xffffff) }, csAmt: { value: 1 }, csStar: { value: 0 } };
  function dome() {
    var g = new THREE.SphereGeometry(118, 28, 16); g.userData.baked = true;
    var m = shader(domeU, 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
      ['uniform vec3 csTop, csLow, csPuff; uniform float csAmt, csStar; varying vec3 vD; float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }',
       'void main() { vec3 d = normalize(vD); float y = clamp(d.y, 0.0, 1.0); vec3 c = mix(csLow, csTop, pow(y, 0.45)); vec2 p = d.xz / (d.y + 0.22);',
       'float a = texture2D(csNoise, p * 0.09 + csTime * 0.0018).r, b = texture2D(csNoise, p * 0.24 - csTime * 0.0026 + a * 0.15).a, f = texture2D(csNoise, p * 0.7 + csTime * 0.003).r; float k = smoothstep(0.5, 0.78, a * 0.6 + b * 0.34 + f * 0.14) * smoothstep(0.0, 0.12, d.y);',
       'vec2 q = vec2(atan(d.x, d.z) * 60.0, d.y * 70.0), s = floor(q); c += csStar * step(0.975, h(s)) * smoothstep(0.3 * h(s + 5.0) + 0.1, 0.02, length(fract(q) - 0.5)) * 1.6 * (0.5 + 0.5 * sin(csTime * 2.0 + h(s + 2.0) * 60.0)); c = mix(c, csPuff * (0.75 + f * 0.5), k * csAmt); gl_FragColor = vec4(c, 1.0); OUT; }'].join('\n'), { solid: true, nofog: true, side: THREE.BackSide });
    m.depthWrite = false;
    var o = new THREE.Mesh(g, m); o.renderOrder = -10; o.frustumCulled = false;
    return o;
  }

  /* Something for shiny things to reflect: a soft bright room, blurred. */
  function env(renderer) {
    var sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    function wall(hex, gain, w, h, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), new THREE.MeshBasicMaterial({ color: CS.linear(hex).multiplyScalar(gain) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); }
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: CS.linear(0x8f9cb4).multiplyScalar(0.55), side: THREE.BackSide })));
    wall(0xfff4e0, 6, 8, 6, -7, 9, 6); wall(0xcfe4ff, 2.2, 14, 5, 8, 6, 8); wall(0xffe0b8, 1.6, 10, 10, 0, 13, 0); wall(0x6a4a34, 0.6, 24, 24, 0, -9, 0);
    var t = pm.fromScene(sc, 0.04).texture; pm.dispose();
    return t;
  }

  CS.nature = {
    U: U, KIND: KIND, kindOf: kindOf, Cards: Cards, CELL: CELL, hash: hash, rng: rng, unit: unit, cross: cross, mix: mix,
    leaf: leaf, leafDepth: function () { leaf(); return leafDepth; }, plume: plume,
    plant: function (kind, v, a, b) {
      v = Math.floor(v || 0);
      if (kind === 'canopy') { var big = b > 1.9, n = LOW() ? (big ? 70 : 20) : big ? 150 : b > 0.75 ? 46 : 26, s = big ? 0.27 : b > 0.75 ? 0.5 : 0.62; return plant('c' + a + (v % 4) + n, function () { return GROW.canopy(a, v % 4, n, s); }); }
      if (kind === 'tuft') return plant('t' + a + (v % 4), function () { return GROW.tuft(a, v % 4, LOW() ? 2 : 3); });
      if (kind === 'flag') return plant('f' + (a ? 1 : 0), function () { return GROW.flag(a); });
      return plant(kind + v % 4, function () { return GROW[kind](v % 4, LOW()); });
    },
    ground: ground, groundMap: groundMap, terrain: terrain, shallows: shallows, nebula: nebula, sea: sea, cocoa: cocoa, lava: lava, space: space, surf: surf, annulus: annulus, shader: shader,
    fog: fog, bank: bank, plumeOf: plumeOf, drift: drift, rain: rain, aurora: aurora, dome: dome, domeU: domeU, env: env,
    tick: function (dt) { U.time.value += dt; }
  };
})(window.CS);
