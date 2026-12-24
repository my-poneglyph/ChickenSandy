/* The sets: everything that stands behind the cast in a story.

   film.js does the acting and points the camera; this file builds what it is
   pointed at.

     world(id)    one of the twelve lands as real scenery: rolling ground, its
                  landmark on the skyline, trees, flowers, mist and wildlife
     sky()        the dome over it: a storybook sun (or moon), lit clouds, stars
     space()      outer space, with a galaxy and planets hung in it
     cabin()      inside the ship of starlight, with its round window
     dream()      where daydreams happen: rays, sparkles and pink cloud
     ship(), coach(), kitchen(), table(), sandwich()   the props
     Bubble()     a thought bubble with a second picture playing inside it    */
window.CS = window.CS || {};
(function (CS) {
  'use strict';
  var N = CS.nature, S = CS.scenery, hash = S.hash, lin = CS.linear;
  function low() { return !!(CS.platform && CS.platform.mobile); }
  function add(p, m) { p.add(m); return m; }
  function at(x, y, z) { var g = new THREE.Group(); g.position.set(x, y, z); return g; }
  function noBake(m) { m.geometry.userData.baked = true; m.userData.noBake = true; return m; }
  function canvas(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  var kept = {};
  function keep(k, make) { return kept[k] || (kept[k] = make()); }

  /* ------------------------------------------------------------- the skies */
  var STAR = [
    'float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }',
    // one star somewhere in each small box of space the dome passes through
    'float stars(vec3 d, float k, float rare) { vec3 p = d * k, c = floor(p); float r = h3(c); if (r < rare) return 0.0; vec3 o = vec3(h3(c + 7.1), h3(c + 3.7), h3(c + 11.3)) * 0.6 + 0.2;',
    '  float q = length(p - c - o), b = h3(c + 5.5); return smoothstep(0.1 + 0.1 * b, 0.0, q) * (0.35 + b) * (0.6 + 0.4 * sin(csTime * (0.8 + b * 3.0) + b * 70.0)); }',
    'vec4 tri(vec3 p, vec3 w) { return texture2D(csNoise, p.yz) * w.x + texture2D(csNoise, p.xz) * w.y + texture2D(csNoise, p.xy) * w.z; }'].join('\n');
  var DOME_V = 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }';

  function domed(u, frag) {
    var m = N.shader(u, DOME_V, frag, { solid: true, nofog: true, side: THREE.BackSide });
    m.depthWrite = false;
    var o = noBake(new THREE.Mesh(new THREE.SphereGeometry(160, 40, 24), m));
    o.renderOrder = -10; o.frustumCulled = false; o.userData.u = u;
    return o;
  }

  function sky() {
    function c(h) { return { value: lin(h) }; }
    return domed({ sTop: c(0x4a9ae0), sMid: c(0x9ad0f0), sLow: c(0xfff0cc), sLit: c(0xffffff), sShade: c(0x9ab4dc), sSun: { value: new THREE.Vector3(-0.2, 0.17, -1).normalize() },
      sCore: c(0xfff6c8), sEdge: c(0xffc44a), sSize: { value: 0.05 }, sCloud: { value: 1 }, sStar: { value: 0 }, sMoon: { value: 0 }, sRay: { value: 1 } },
    ['uniform vec3 sTop, sMid, sLow, sLit, sShade, sSun, sCore, sEdge; uniform float sSize, sCloud, sStar, sMoon, sRay; varying vec3 vD;', STAR,
      'float den(vec2 p) { float a = texture2D(csNoise, p * 0.5 + csTime * 0.0011).r, b = texture2D(csNoise, p * 1.25 + csTime * 0.0017 + a * 0.06).r, f = texture2D(csNoise, p * 3.4 + csTime * 0.002).r; return a * 0.56 + b * 0.31 + f * 0.13; }',
      'void main() { vec3 d = normalize(vD); float y = d.y; vec3 c = mix(sLow, sMid, smoothstep(-0.01, 0.085, y)); c = mix(c, sTop, smoothstep(0.05, 0.3, y));',
      // laid on with a brush, so even the empty sky has some grain to it
      'vec2 w = vec2(atan(d.x, -d.z), y); float st = texture2D(csNoise, w * vec2(0.55, 2.6) + 0.2).r; c *= 0.93 + 0.14 * st;',
      'if (sStar > 0.0) { float mw = smoothstep(0.5, 0.0, abs(w.y - 0.2 - w.x * 0.42)) * smoothstep(0.3, 0.75, den(w * 1.6)); c += sStar * (vec3(0.28, 0.2, 0.5) * mw * 0.55 + vec3(1.0, 0.95, 0.85) * (stars(d, 60.0, 0.82) * 1.2 + stars(d, 130.0, 0.8) * 0.7 * (0.5 + mw))); }',
      'vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), sSun)), U = cross(sSun, R); vec2 q = vec2(dot(d, R), dot(d, U)); float r = length(q) / sSize, a = atan(q.y, q.x), front = step(0.0, dot(d, sSun));',
      'float glow = exp(-r * 0.42) * 0.75 + exp(-r * 0.12) * 0.28; c += sEdge * glow * front * (1.0 - sMoon * 0.55);',
      // the sun as a picture book draws it: petals of light round a swirling face
      'float turn = a + csTime * 0.035, p1 = abs(fract(turn * 8.0 / 6.28318) - 0.5) * 2.0, p2 = abs(fract(turn * 8.0 / 6.28318 + 0.5) - 0.5) * 2.0;',
      'float big = 1.16 + 0.95 * pow(p1, 1.5), wee = 1.16 + 0.5 * pow(p2, 1.3), e = 0.035; float ray = front * sRay * step(1.1, r);',
      'c = mix(c, mix(sEdge, sCore, 0.35), ray * smoothstep(big, big - e * 2.0, r) * 0.8); c = mix(c, sCore, ray * smoothstep(wee, wee - e * 2.0, r) * 0.9);',
      'float ring = sin(r * 5.5 - csTime * 0.5) * exp(-r * 0.5) * smoothstep(1.9, 2.6, r); c += sCore * ring * 0.06 * front * sRay;',
      'float disc = smoothstep(1.0, 0.96, r) * front; float sw = sin(a * 3.0 + r * 7.0 + csTime * 0.25) * 0.5 + 0.5; vec2 mq = q / sSize; float lit = clamp(0.62 + dot(mq, vec2(-0.45, 0.5)), 0.0, 1.0);',
      'vec3 face = mix(mix(sEdge, sCore, 0.55 + 0.45 * lit), sCore * 1.12, sw * 0.42 * (1.0 - min(r, 1.0) * 0.6)); float cr = smoothstep(0.3, 0.5, texture2D(csNoise, mq * 0.09 + 0.4).r) * 0.25, cs = texture2D(csNoise, mq * 0.13).r;',
      'face = mix(face, mix(sEdge, sCore, lit) * (0.72 + 0.3 * smoothstep(0.02, 0.2, cr) + 0.22 * (cs - 0.5)), sMoon); face *= 1.0 - 0.16 * smoothstep(0.8, 1.0, r); c = mix(c, face * 1.08, disc);',
      // clouds with a lit side and a shaded side, in two banks
      'vec3 cl = c; for (int i = 0; i < 2; i++) { float k = float(i); vec2 p = vec2(w.x * (2.1 - k * 0.5) + k * 3.1 + 0.35, y * (4.6 - k * 1.4)); float n = den(p), band = smoothstep(0.015, 0.1 + k * 0.06, y) * smoothstep(0.75, 0.3, y);',
      '  float m = smoothstep(0.545, 0.615, n * (0.8 + 0.2 * band)) * band; vec2 to = normalize(vec2(sSun.x - d.x, 0.35)); float l = clamp(0.5 + (n - den(p + to * 0.075)) * 5.2, 0.0, 1.0);',
      '  vec3 t = mix(sShade, sLit, l) + sEdge * 0.28 * l * exp(-r * 0.16); cl = mix(cl, t, m * sCloud * (0.95 - k * 0.12) * mix(1.0, smoothstep(1.7, 4.2, r), max(sRay, sMoon))); }',
      'gl_FragColor = vec4(cl, 1.0); OUT; }'].join('\n'));
  }

  /* Deep space, seen all round: two colours of gas, dust across it, stars. */
  function cosmos() {
    return domed({}, ['varying vec3 vD;', STAR, 'void main() { vec3 d = normalize(vD), w = d * d; w /= w.x + w.y + w.z; float a = tri(d * 0.42 + csTime * 0.0006, w).r, b = tri(d * 0.95 + a * 0.3, w).r, f = tri(d * 2.6 - csTime * 0.0012, w).r;',
      'float band = exp(-pow(abs(d.y - 0.1 - d.x * 0.35) * 1.9, 2.0)), g = smoothstep(0.34, 0.86, a * 0.55 + b * 0.35 + f * 0.16);',
      'vec3 c = vec3(0.006, 0.006, 0.026) + vec3(0.07, 0.03, 0.2) * smoothstep(0.2, 0.8, b) * (0.35 + band);',
      'c += vec3(0.62, 0.12, 0.5) * g * band * 0.75 + vec3(0.06, 0.36, 0.52) * smoothstep(0.5, 0.85, b * 0.7 + f * 0.3) * band * 0.7 + vec3(1.0, 0.55, 0.4) * pow(g, 3.0) * band * 0.5;',
      'c *= 1.0 - 0.75 * smoothstep(0.5, 0.72, tri(d * 1.3 + 0.4, w).r * 0.65 + f * 0.35) * band;',                       // lanes of dust
      'c += vec3(0.8, 0.88, 1.0) * (stars(d, 48.0, 0.86) * 1.9 + stars(d, 105.0, 0.75) * 1.0 + stars(d, 210.0, 0.7) * 0.5 * (0.4 + band)) + vec3(1.0, 0.72, 0.5) * stars(d.zxy, 37.0, 0.93) * 2.2;',
      'gl_FragColor = vec4(c, 1.0); OUT; }'].join('\n'));
  }
  /* A spiral galaxy on a disc of its own, for tilting and turning. */
  function galaxy(r) {
    var m = N.shader({ gAmt: { value: 1 } }, 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      ['uniform float gAmt; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }',
        'void main() { float r = length(vU), a = atan(vU.y, vU.x) - csTime * 0.05, l = log(r + 0.05); vec2 tw = mat2(cos(l * 2.3), -sin(l * 2.3), sin(l * 2.3), cos(l * 2.3)) * vU;',
        'float arm = pow(0.5 + 0.5 * cos(2.0 * a - l * 4.6), 2.2), arm2 = pow(0.5 + 0.5 * cos(2.0 * a - l * 4.6 + 1.2), 5.0); float n = texture2D(csNoise, tw * 0.42 + 0.3).r, f = texture2D(csNoise, tw * 1.5).r;',
        'float body = (arm * (0.35 + n * 0.9) + 0.1) * exp(-r * 2.7) * smoothstep(1.0, 0.45, r), dust = arm2 * smoothstep(0.35, 0.75, n) * smoothstep(0.1, 0.3, r);',
        'vec3 c = mix(vec3(1.0, 0.62, 0.86), vec3(0.36, 0.52, 1.0), smoothstep(0.08, 0.62, r)) * body * 1.9; c += vec3(1.0, 0.35, 0.6) * smoothstep(0.62, 0.85, f) * arm * exp(-r * 2.0) * smoothstep(1.0, 0.5, r) * 0.9; c *= 1.0 - dust * 0.65;',
        'c += vec3(1.0, 0.86, 0.62) * (exp(-r * 11.0) * 2.1 + exp(-r * 4.5) * 0.4) * smoothstep(1.0, 0.6, r); vec2 g = vU * 70.0, q = floor(g); float s = h(q); c += vec3(0.9, 0.95, 1.0) * step(0.9, s) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * (body * 2.4 + 0.12 * smoothstep(1.0, 0.6, r)) * (0.6 + 0.4 * sin(csTime * 2.0 + s * 900.0));',
        'gl_FragColor = vec4(c * gAmt, 1.0); OUT; }'].join('\n'), { glow: true, nofog: true, side: THREE.DoubleSide });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcColorFactor;      // a screen, so it never burns out over a bright cloud
    var o = noBake(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), m)); o.renderOrder = -5; o.frustumCulled = false;
    return o;
  }
  /* A flare: a soft star with four long points. */
  function flare(hex, size) {
    var t = keep('flare', function () {
      return canvas(128, 128, function (x) {
        var g = x.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, '#fff'); g.addColorStop(0.1, 'rgba(255,255,255,.75)'); g.addColorStop(0.35, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff';
        [0, 1.5708].forEach(function (a) { x.save(); x.translate(64, 64); x.rotate(a); x.beginPath(); x.moveTo(-62, 0); x.quadraticCurveTo(-6, -1.5, 0, -5); x.quadraticCurveTo(6, -1.5, 62, 0); x.quadraticCurveTo(6, 1.5, 0, 5); x.quadraticCurveTo(-6, 1.5, -62, 0); x.fill(); x.restore(); });
      });
    });
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: lin(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    s.scale.setScalar(size || 1); s.renderOrder = 8;
    return s;
  }

  /* What each land's sky is made of: top, middle, horizon, cloud lit and
     shaded, how much cloud, how many stars, and 1 for a moon or -1 for no
     sun at all. */
  var AIR = {
    farm: [0x3f92de, 0x92ccf0, 0xffeec4, 0xffffff, 0x9cb8e0, 1], candy: [0xff86c0, 0xffbfe0, 0xfff0cc, 0xffffff, 0xf0a0cc, 1], beach: [0x1fa4dc, 0x8ce0f2, 0xfff2cc, 0xffffff, 0x8cc4e4, 0.8],
    swamp: [0x5f8458, 0xa4b878, 0xe4e0a0, 0xe8ecc0, 0x6c8858, 1], forest: [0x262c66, 0x5c5ca8, 0xb09cd8, 0xb8a8e8, 0x44448a, 0.8, 0.6, 1], city: [0x160c1c, 0x46243a, 0xb4643c, 0xa86048, 0x3a1c30, 0.7, 0, -1],
    desert: [0xf09a4c, 0xffcc84, 0xfff0c0, 0xfff4dc, 0xeaa468, 0.5], ice: [0x4a98d8, 0xa8d8f6, 0xf4fbff, 0xffffff, 0x9cc0e4, 1], thunder: [0x24243e, 0x545478, 0xa8a0bc, 0x8c8cb0, 0x2c2c48, 1.0, 0, -1],
    fire: [0x240a10, 0x882818, 0xff8c38, 0xe06838, 0x44161a, 1, 0, -1], clouds: [0x76acf6, 0xd0c0ff, 0xffe6f2, 0xffffff, 0xc4b4f0, 1]
  };
  /* Dress a sky, the lamps and the haze for a land at an hour. */
  function weather(st, id, hour) {
    var a = AIR[id] || AIR.farm, u = st.sky.userData.u, night = hour === 'night', dusk = hour === 'dusk', pink = hour === 'pink';
    function set(k, h) { u[k].value.copy(lin(h)); }
    if (night && !a[7]) a = [0x0a1038, 0x24356e, 0x5a5c98, 0x6878b4, 0x28376c, 0.4, 1, 1];
    if (dusk && !a[7]) a = [0x5a5cae, 0xf49a7c, 0xffdc94, 0xffe8d0, 0xc07a94, 0.9];
    if (pink) a = [0xff8ec4, 0xffc2dc, 0xfff0e0, 0xffffff, 0xffa4cc, 0.9];
    var moon = a[7] === 1, none = a[7] === -1;
    set('sTop', a[0]); set('sMid', a[1]); set('sLow', a[2]); set('sLit', a[3]); set('sShade', a[4]);
    u.sCloud.value = a[5]; u.sStar.value = a[6] || 0; u.sMoon.value = moon ? 1 : 0; u.sRay.value = moon || none ? 0 : 1; u.sSize.value = none ? 0.0001 : moon ? 0.05 : dusk ? 0.05 : 0.036;
    set('sCore', moon ? 0xfffbe8 : dusk ? 0xfff0b0 : pink ? 0xfff4e0 : 0xfff6c8); set('sEdge', none ? 0x000000 : moon ? 0xa8b4e0 : dusk ? 0xff9a4a : pink ? 0xffa0b8 : 0xffc244);
    u.sSun.value.set(moon ? 0.13 : -0.3, dusk ? 0.1 : moon ? 0.27 : 0.175, -1).normalize();
    st.sc.fog.color.copy(lin(a[2])).lerp(lin(a[1]), 0.55); st.sc.fog.near = 12; st.sc.fog.far = id === 'city' ? 70 : 95;
    var dim = night || (moon && !dusk), warm = dusk ? 0xffd2a0 : pink ? 0xffd0dc : dim ? 0xccd6ff : 0xffe6bc;
    st.hemi.color.copy(lin(dim ? 0x7a8cd8 : pink ? 0xffe0ee : 0xfff2e4)); st.hemi.groundColor.copy(lin(dim ? 0x2c2c4c : 0x8a7256)); st.hemi.intensity = dim ? 0.5 : dusk ? 0.62 : pink ? 0.6 : 0.42;
    st.key.color.copy(lin(warm)); st.key.intensity = dim ? 1.25 : dusk ? 1.6 : 1.4;
    st.rim.color.copy(lin(dim ? 0x9ab0ff : dusk ? 0xff9a5a : 0xfff0c8)); st.rim.intensity = dim ? 1.0 : 0.75;
  }

  /* -------------------------------------------------------------- the lands */
  function rise(x, z) {              // flat where the cast stands, rolling behind
    var d = CS.clamp((Math.hypot(x * 0.8, z - 1) - 6) / 16, 0, 1);
    return d * 0.62 * (Math.sin(x * 0.19 + 1) * 0.8 + Math.sin(z * 0.23 + x * 0.07) * 0.9 + Math.sin(x * 0.07 - z * 0.05) * 1.3 + 0.5) * (z > 2 ? 0.5 : 1);
  }
  var FAR = { farm: [4.6, -27, 0.62, -0.16], fire: [3, -40, 0.6, 0], thunder: [4, -40, 0.62, 0], city: [0, -30, 0.6, 0] };
  function world(id) {
    var g = new THREE.Group(), b = new S.Bag(), kit = S.kit(id), f = FAR[id] || [3.5, -34, 0.6, 0], lo = low(), i;
    var geo = new THREE.PlaneGeometry(130, 80, lo ? 60 : 110, lo ? 36 : 70); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -24);
    var p = geo.attributes.position; for (i = 0; i < p.count; i++) p.setY(i, rise(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
    add(g, noBake(new THREE.Mesh(geo, N.ground(id, S.turf(id), 1 / 3)))).receiveShadow = true;
    b.at(f[0], f[1], f[2], f[3], function () { kit.landmark(b, 1); }, rise(f[0], f[1]) - 0.2);
    function put(kind, x, z, s, v) { if (kit[kind]) b.at(x, z, s, hash(x * 3.1 + z) * 6, function () { kit[kind](b, v); }, rise(x, z) - 0.06); }
    [[-9.4, -9, 1.5], [-13.5, -14, 1.9], [9.6, -8, 1.45], [13.5, -13, 1.8], [-17, -22, 2.2], [19, -22, 2.2], [-5.8, -17, 1.3], [-24, -28, 2.6], [25, -30, 2.6]].forEach(function (q, k) { put(k % 3 === 1 ? 'tall' : 'tree', q[0], q[1], q[2], k); });
    [[-5.6, -4.6, 1], [5.9, -4, 1.05], [-7.6, -2.2, 1.1], [8, -1.6, 1], [3.2, -9.5, 1], [-3, -11.5, 1.1], [11, -18, 1.4], [-10.5, -20, 1.6]].forEach(function (q, k) { put('bush', q[0], q[1], q[2], k); });
    put('bed', 4.6, -2.9, 0.9, 1); put('bed', -4.5, -3.4, 0.85, 2); put('prop', 7.2, -6, 1, 1); put('prop', -7.4, -7, 1, 2); put('prop', 1.8, -13, 1, 0); put('lamp', -3.9, -2.4, 0.95, 0);
    S.meadow(b, id, lo ? 380 : 1100, 0.5, function (k) {
      var z = 3.6 - Math.pow(hash(k * 2.9), 1.7) * 26, x = (hash(k * 1.7) - 0.5) * (15 + (3.6 - z) * 1.5);
      if (z > -3 && z < 2.8 && Math.abs(x) < 3 || z > 2.4) return null;
      return [x, rise(x, z) - 0.03, z];
    });
    for (i = 0; i < (lo ? 5 : 12); i++) b.mist((hash(i) - 0.5) * 50, 1 + hash(i * 3) * 1.5, -20 - hash(i * 5) * 18, 3 + hash(i * 7) * 3, 0.32);
    b.bake(g, true).forEach(function (m) { if (!lo) m.castShadow = true; });
    g.userData.life = CS.life.add(g, id, [-7, 0.6, -8, 14, 2.4, 7], lo ? 3 : 7, 0.5);
    if (id === 'farm' && !lo) add(g, N.drift('petal', 46, [-8, 0, -7, 16, 5, 10], { colors: [0xffffff, 0xffc8dc, 0xfff0a8], size: 0.07, vy: -0.25, wind: [0.5, 0.1] }));
    g.userData.tick = function (t) { S.animate(g, t); CS.life.update(g.userData.life, t); };
    return g;
  }

  /* Outer space as somewhere to fly: planets near and far, and a galaxy. */
  function space() {
    var g = new THREE.Group(), b = new S.Bag();
    g.add(cosmos());
    var G = g.userData.galaxy = add(g, galaxy(34)); G.position.set(26, 15, -112); G.rotation.set(-0.95, 0.3, 0.35);
    b.at(-15, -38, 1, 0, function () { S.planet(b, 5, 0xff9a6a, 0xffe0b0, 6); });
    b.at(19, -52, 1, 0, function () { S.planet(b, 3.4, 0x58b8e8, 0, -5); });
    b.at(-4, -66, 1, 0, function () { S.planet(b, 2.6, 0xb07ae8, 0xd8c0ff, -9); });
    b.at(34, -70, 1, 0, function () { S.planet(b, 2.2, 0x6ae0b0, 0, 2); });
    for (var i = 0; i < 26; i++) b.lump(0.3 + hash(i) * 0.7, 0.25 + hash(i * 3) * 0.5, 0.3 + hash(i * 5) * 0.6, i % 3 ? 0x8a7ac0 : 0xb09a8c, -24 + i * 2.1, -7 + Math.sin(i * 0.7) * 2.2 + hash(i * 7) * 2, -30 - hash(i * 9) * 16, i);
    b.bake(g);
    g.userData.home = add(g, homeWorld(6)); g.userData.home.position.set(-5.5, -7.5, -9);
    g.userData.tick = function (t) { S.animate(g, t); g.userData.home.rotation.y = t * 0.05; };
    return g;
  }
  /* The world they all live on, from a long way up. */
  function homeWorld(r) {
    var m = N.shader({}, 'varying vec3 vP, vN2, vV; void main() { vP = normalize(position); vN2 = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.0); vV = -normalize(q.xyz); gl_Position = projectionMatrix * q; }',
      ['varying vec3 vP, vN2, vV;', STAR, 'void main() { vec3 w = vP * vP; float a = tri(vP * 0.55 + 0.21, w).r, f = tri(vP * 1.9, w).r, k = a * 0.75 + f * 0.25; vec3 sea = mix(vec3(0.02, 0.16, 0.42), vec3(0.06, 0.45, 0.62), smoothstep(0.35, 0.52, k));',
        'vec3 land = mix(vec3(0.2, 0.46, 0.12), vec3(0.62, 0.52, 0.22), smoothstep(0.6, 0.75, k)); land = mix(land, vec3(0.95, 0.5, 0.7), smoothstep(0.62, 0.7, f) * 0.5); vec3 c = mix(sea, land, smoothstep(0.515, 0.53, k)); c = mix(c, vec3(1.0), smoothstep(0.78, 0.9, abs(vP.y)));',
        'float cl = smoothstep(0.56, 0.76, tri(vP * 0.9 + csTime * 0.002, w).r * 0.6 + tri(vP * 2.4, w).r * 0.4); c = mix(c, vec3(0.9, 0.95, 1.0), cl * 0.7); float l = clamp(dot(vN2, normalize(vec3(-0.5, 0.65, 0.6))), 0.0, 1.0); c *= 0.03 + 0.8 * l; c += vec3(0.3, 0.6, 1.0) * pow(1.0 - clamp(dot(vN2, vV), 0.0, 1.0), 2.6) * (0.25 + l); gl_FragColor = vec4(c, 1.0); OUT; }'].join('\n'), { solid: true, nofog: true });
    return noBake(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m));
  }

  /* ---------------------------------------------------- the ship of starlight */
  function beam(len, r) {
    var m = N.shader({ bAmt: { value: 1 } }, 'varying vec2 vU; varying float vF; void main() { vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
      ['uniform float bAmt; varying vec2 vU; varying float vF; void main() { float up = vU.y, ring = smoothstep(0.75, 1.0, sin((up - csTime * 0.42) * 34.0) * 0.5 + 0.5), n = texture2D(csNoise, vec2(vU.x * 2.0 + csTime * 0.03, up * 0.5 - csTime * 0.12)).r;',
        'float a = (0.26 + 0.3 * n + ring * 0.42) * pow(vF, 1.3) * smoothstep(0.0, 0.1, up) * (0.5 + 0.5 * up) * bAmt * 0.34; gl_FragColor = vec4(mix(vec3(0.45, 1.0, 0.85), vec3(0.9, 1.0, 0.8), ring) * a, 1.0); OUT; }'].join('\n'), { glow: true, nofog: true, side: THREE.DoubleSide });
    var g = new THREE.CylinderGeometry(0.42, r, len, 40, 1, true); g.translate(0, -len / 2, 0);
    var o = noBake(new THREE.Mesh(g, m)); o.renderOrder = 6; o.userData.u = m.uniforms;
    return o;
  }
  function ship() {
    var g = new THREE.Group(), hull = add(g, new THREE.Group()), i;
    var plates = keep('plates', function () {
      var t = canvas(1024, 256, function (x, W, H) {
        x.fillStyle = '#cfc8ee'; x.fillRect(0, 0, W, H);
        for (var r = 0; r < 4; r++) for (var c = 0; c < 24; c++) {
          var w = W / 24, h = H / 4, k = hash(c + r * 31), X = c * w + (r % 2) * w / 2;
          x.fillStyle = 'hsl(' + (250 + k * 26) + ',' + (28 + k * 24) + '%,' + (70 + k * 15) + '%)'; x.fillRect(X + 1, r * h + 1, w - 2, h - 2);
          x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X + 1, r * h + 1, w - 2, 3); x.fillStyle = 'rgba(40,20,90,.35)'; x.fillRect(X + 1, r * h + h - 4, w - 2, 3);
          x.fillStyle = 'rgba(60,40,120,.55)'; [[6, 8], [w - 7, 8], [6, h - 9], [w - 7, h - 9]].forEach(function (q) { x.beginPath(); x.arc(X + q[0], r * h + q[1], 1.8, 0, 7); x.fill(); });
          if (k > 0.72) { x.strokeStyle = '#7dffe0'; x.lineWidth = 3; x.beginPath(); if (k > 0.86) x.arc(X + w / 2, r * h + h / 2, 9, 0.6, 5.6); else { x.moveTo(X + 12, r * h + h / 2 + 8); x.lineTo(X + w / 2, r * h + h / 2 - 9); x.lineTo(X + w - 12, r * h + h / 2 + 8); } x.stroke(); }
        }
      });
      t.wrapS = THREE.RepeatWrapping; return t;
    });
    var skin = keep('hullmat', function () { return new THREE.MeshStandardMaterial({ map: plates, roughness: 0.26, metalness: 0.55, envMapIntensity: 1.3 }); });
    var prof = [[0, -0.42], [0.45, -0.42], [0.62, -0.36], [1.05, -0.26], [1.5, -0.1], [1.64, 0], [1.6, 0.08], [1.3, 0.2], [0.95, 0.32], [0.74, 0.38], [0.6, 0.4]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    add(hull, noBake(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(34), 64), skin)));
    var TRIM = { color: 0xf0c868, rough: 0.22, metal: 0.8 };
    [[1.63, 0.045, 0.01], [0.66, 0.05, 0.4], [0.5, 0.04, -0.42]].forEach(function (q) { add(hull, CS.torus(q[0], q[1], 0, TRIM, 0, q[2], 0)).rotation.x = Math.PI / 2; });
    for (i = 0; i < 6; i++) { var a = i * 1.0472, fin = add(hull, CS.ball(0.3, 0.055, 0.09, { color: 0x8a7ad0, rough: 0.3, metal: 0.4 }, Math.sin(a) * 1.0, 0.33, Math.cos(a) * 1.0)); fin.rotation.set(0, a - 1.5708, 0.3, 'YXZ'); }
    // Zorp at the wheel, under glass
    add(hull, CS.ball(0.26, 0.24, 0.24, { color: 0x6ae08a, rough: 0.6 }, 0, 0.6, 0)); add(hull, CS.ball(0.2, 0.16, 0.18, { color: 0x58c87a, rough: 0.6 }, 0, 0.4, 0));
    [-1, 1].forEach(function (s) {
      add(hull, CS.ball(0.075, 0.1, 0.04, { color: 0x14101e, rough: 0.08 }, s * 0.11, 0.62, 0.2)).rotation.z = s * 0.35;
      add(hull, CS.cyl(0.012, 0.012, 0.2, { color: 0x58c87a }, s * 0.1, 0.86, 0, 6)).rotation.z = -s * 0.4; add(hull, CS.ball(0.035, 0.035, 0.035, { color: 0xfff08a, basic: true }, s * 0.14, 0.96, 0));
    });
    var glass = add(hull, CS.ball(0.62, 0.64, 0.62, { color: 0xa8fff0, rough: 0.04, opacity: 0.26, emissive: 0x0c4a44 }, 0, 0.4, 0)); glass.castShadow = false; glass.renderOrder = 4;
    CS.bake(hull);
    var lamps = [0, 1, 2].map(function (k) {
      var m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), q = add(hull, new THREE.Group());
      for (var j = k; j < 24; j += 3) { var b = j / 24 * 6.28318, l = new THREE.Mesh(keep('lamp', function () { return new THREE.SphereGeometry(0.062, 12, 8); }), m); l.position.set(Math.sin(b) * 1.5, -0.13, Math.cos(b) * 1.5); q.add(l); }
      return m;
    });
    var hatch = add(g, new THREE.Mesh(new THREE.CircleGeometry(0.48, 32), new THREE.MeshBasicMaterial({ color: 0xc8fff0, fog: false }))); hatch.rotation.x = Math.PI / 2; hatch.position.y = -0.44;
    var glow = add(g, flare(0x8affe0, 3.4)); glow.position.y = -0.6;
    var b = add(g, beam(5.4, 1.15)); b.position.y = -0.42;
    var hues = [0xff5aa8, 0xffe05a, 0x5ae8ff];
    return { group: g, beam: b, glow: glow, hull: hull, parts: {},
      tick: function (t, on) {               // the lights chase round; `on` is how far the beam is open
        hull.rotation.y = t * 0.7;
        lamps.forEach(function (m, k) { m.color.copy(lin(hues[k])).multiplyScalar(0.35 + 1.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 5 - k * 2.094), 2)); });
        b.visible = hatch.visible = on > 0.01; b.scale.set(0.6 + 0.4 * on, Math.max(0.01, on), 0.6 + 0.4 * on); b.userData.u.bAmt.value = on;
        glow.material.opacity = 0.25 + on * 0.6 + Math.sin(t * 9) * 0.05;
      } };
  }

  /* Inside it. The window is in the wall at z = 0; she stands in front. */
  function cabin() {
    var g = new THREE.Group(), i, WIN = 1.28, WY = 1.62;
    var panel = keep('panel', function () {
      var t = canvas(512, 512, function (x) {
        x.fillStyle = '#3a2f68'; x.fillRect(0, 0, 512, 512);
        for (var r = -1; r < 9; r++) for (var c = -1; c < 8; c++) {
          var X = c * 73.14 + (r % 2 ? 36.57 : 0), Y = r * 64, k = hash(((c + 7) % 7) + ((r + 8) % 8) * 13);
          x.beginPath(); for (var s = 0; s < 6; s++) x.lineTo(X + Math.sin(s * 1.0472) * 38, Y + Math.cos(s * 1.0472) * 38); x.closePath();
          var gr = x.createLinearGradient(X, Y - 38, X, Y + 38); gr.addColorStop(0, 'hsl(' + (252 + k * 24) + ',38%,' + (46 + k * 10) + '%)'); gr.addColorStop(1, 'hsl(' + (250 + k * 20) + ',42%,' + (27 + k * 7) + '%)');
          x.fillStyle = gr; x.fill(); x.strokeStyle = '#1e1640'; x.lineWidth = 5; x.stroke(); x.strokeStyle = 'rgba(190,170,255,.28)'; x.lineWidth = 1.5; x.stroke();
          if (k > 0.8) { x.fillStyle = k > 0.9 ? '#7dffe0' : '#ff8ad0'; x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fill(); }
        }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.42, 0.42); return t;
    });
    var wm = keep('wallmat', function () { return new THREE.MeshStandardMaterial({ map: panel, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.6 }); });
    function wall(hole) {
      var s = new THREE.Shape(); s.moveTo(-9, -0.4); s.lineTo(9, -0.4); s.lineTo(9, 6.5); s.lineTo(-9, 6.5); s.closePath();
      if (hole) { var h = new THREE.Path(); h.absarc(0, WY, WIN, 0, Math.PI * 2, true); s.holes.push(h); }
      return noBake(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 40 }), wm));
    }
    var w1 = add(g, wall(true)); w1.position.z = -0.3; w1.receiveShadow = true; add(g, wall(false)).position.z = 5.6;
    var TRIM = { color: 0xe8c06a, rough: 0.22, metal: 0.8 }, PLUM = { color: 0x6a52b8, rough: 0.35, metal: 0.3 };
    add(g, CS.torus(WIN + 0.05, 0.13, 0, PLUM, 0, WY, 0.02)); add(g, CS.torus(WIN - 0.05, 0.045, 0, TRIM, 0, WY, 0.1)); add(g, CS.torus(WIN + 0.2, 0.05, 0, TRIM, 0, WY, 0.02)); add(g, CS.torus(WIN + 0.02, 0.1, 0, PLUM, 0, WY, -0.3));
    for (i = 0; i < 14; i++) add(g, CS.ball(0.04, 0.04, 0.03, TRIM, Math.sin(i * 0.4488) * (WIN + 0.06), WY + Math.cos(i * 0.4488) * (WIN + 0.06), 0.15));
    add(g, CS.torus(WIN + 0.32, 0.022, 0, { color: 0x8affe8, basic: true }, 0, WY, 0.04));
    for (var k = 0; k < 2; k++) add(g, CS.torus(3.6, 0.16, Math.PI, PLUM, 0, 1.2, 0.25 + k * 2.4)).scale.set(0.74 + k * 0.1, 1, 1.2);      // ribs, curving up to the ceiling
    [-1, 1].forEach(function (s) {                                // lamps on posts, and a console, all buttons
      add(g, CS.cyl(0.2, 0.26, 1.3, PLUM, s * 2.2, 0.65, 0.5, 20)); add(g, CS.torus(0.24, 0.04, 0, TRIM, s * 2.2, 1.28, 0.5)).rotation.x = 1.5708;
      add(g, CS.ball(0.21, 0.28, 0.21, { color: s > 0 ? 0xff9ad8 : 0x8af0ff, basic: true }, s * 2.2, 1.56, 0.5)); add(g, CS.ball(0.28, 0.36, 0.28, { color: 0xffffff, opacity: 0.18, rough: 0.05 }, s * 2.2, 1.58, 0.5));
      add(g, CS.box(1.3, 0.16, 0.6, PLUM, s * 3.3, 1.0, 0.5)).rotation.x = 0.4;
      for (i = 0; i < 12; i++) add(g, CS.ball(0.045, 0.03, 0.045, { color: [0xff6aa8, 0xffe06a, 0x6af0d0, 0x8ab0ff][i % 4], basic: true }, s * 3.3 - 0.5 + (i % 6) * 0.2, 1.12 - Math.floor(i / 6) * 0.05, 0.42 + Math.floor(i / 6) * 0.2));
    });
    // a cushioned sill under the window
    add(g, CS.box(3.0, 0.2, 0.5, PLUM, 0, 0.14, 0.25)); add(g, CS.box(2.7, 0.14, 0.42, { color: 0xd86aa0, rough: 0.95, tex: 'fluff' }, 0, 0.3, 0.27));
    var fl = keep('deck', function () {
      var t = canvas(256, 256, function (x) {
        x.fillStyle = '#2a2050'; x.fillRect(0, 0, 256, 256);
        for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#443878' : '#382c66'; x.fillRect(a * 64 + 2, b * 64 + 2, 60, 60); x.strokeStyle = 'rgba(125,255,224,.35)'; x.strokeRect(a * 64 + 9, b * 64 + 9, 46, 46); }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 3); return t;
    });
    var f = add(g, noBake(new THREE.Mesh(new THREE.PlaneGeometry(18, 7), keep('deckmat', function () { return new THREE.MeshStandardMaterial({ map: fl, roughness: 0.3, metalness: 0.4 }); })))); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, 2.6); f.receiveShadow = true;
    CS.bake(g);
    var gl = add(g, noBake(new THREE.Mesh(new THREE.CircleGeometry(WIN, 48), N.shader({ breath: { value: 0 }, at: { value: new THREE.Vector2(0.55, 0.5) } }, 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      ['uniform float breath; uniform vec2 at; varying vec2 vU; float dot2(vec2 v) { return dot(v, v); }',
        'float heart(vec2 p) { p.x = abs(p.x); if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - 0.35355; return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); }',
        'void main() { float s = smoothstep(0.03, 0.0, abs(vU.x + vU.y * 0.55 - 0.62)) * 0.1 + smoothstep(0.015, 0.0, abs(vU.x + vU.y * 0.55 - 0.71)) * 0.08; float r = length(vU - 0.5) * 2.0; s += smoothstep(0.8, 1.0, r) * 0.16;',
        // breath on the glass, and what a fingertip writes in it
        'vec2 q = (vU - at); float mist = smoothstep(0.17, 0.05, length(q) + (texture2D(csNoise, vU * 1.5).r - 0.5) * 0.05) * smoothstep(0.0, 0.25, breath); float hd = abs(heart(q * 10.0 + vec2(0.0, 0.5))); float ang = atan(q.x, -q.y) / 6.28318 + 0.5; float ink = smoothstep(0.15, 0.07, hd) * step(ang, (breath - 0.25) / 0.75);',
        'gl_FragColor = vec4(mix(vec3(0.75, 0.9, 1.0), vec3(1.0, 0.62, 0.8), ink), max(s, mist * 0.42 * (1.0 - ink)) + ink * 0.85 * smoothstep(0.25, 0.3, breath)); OUT; }'].join('\n'), { nofog: true, side: THREE.DoubleSide }))));
    gl.position.set(0, WY, -0.06); gl.renderOrder = 6;
    // and outside
    var out = add(g, new THREE.Group()); out.add(cosmos()); var G = add(out, galaxy(17)); G.position.set(-5.5, 4.6, -52); G.rotation.set(-0.85, 0.15, 0.4);
    var b = new S.Bag(); b.at(3.6, -44, 1, 0, function () { S.planet(b, 2.1, 0xffa06a, 0xffe6b8, -5.2); }); b.at(-17, -40, 1, 0, function () { S.planet(b, 1.6, 0xb88af0, 0xe0d0ff, 9); }); b.bake(out);
    var home = add(out, homeWorld(1.3)); home.position.set(-3.4, -1.9, -26);
    // the same galaxy, caught faintly in the glass, for when we look in from outside
    var refl = g.userData.refl = add(g, galaxy(0.95)); refl.position.set(0.52, 2.02, -0.1); refl.rotation.set(0.5, 0.2, 0.5); refl.renderOrder = 7; refl.material.uniforms.gAmt.value = 0.1;
    g.userData.u = gl.material.uniforms; g.userData.WY = WY;
    g.userData.tick = function (t) { S.animate(out, t); home.rotation.y = t * 0.12; out.rotation.y = Math.sin(t * 0.07) * 0.05; };
    return g;
  }

  /* Where daydreams happen. */
  function dream() {
    var g = new THREE.Group();
    g.add(domed({}, ['varying vec3 vD;', STAR, 'void main() { vec3 d = normalize(vD); vec2 p = vec2(atan(d.x, -d.z), d.y - 0.03); float r = length(p), a = atan(p.y, p.x); float ray = smoothstep(0.42, 0.58, abs(fract(a * 14.0 / 6.28318 + csTime * 0.02) - 0.5) * 2.0);',
      'vec3 c = mix(vec3(1.0, 0.78, 0.5), vec3(0.95, 0.24, 0.46), smoothstep(0.0, 0.5, r)); c = mix(c, vec3(0.34, 0.08, 0.42), smoothstep(0.3, 1.0, r)); c = mix(c, c * 1.35 + 0.05, ray * smoothstep(0.02, 0.2, r));',
      // a trellis of tiny dots in the darker rays, like good wrapping paper
      'vec2 q = fract(vec2(p.x + p.y, p.y - p.x) * 26.0) - 0.5; c += vec3(0.5, 0.25, 0.3) * smoothstep(0.1, 0.05, length(q)) * (1.0 - ray) * smoothstep(0.12, 0.3, r) * 0.5; c += vec3(1.0, 0.9, 0.7) * (stars(d, 44.0, 0.8) * 1.6 + stars(d, 90.0, 0.8)); gl_FragColor = vec4(c, 1.0); OUT; }'].join('\n')));
    var l = []; for (var i = 0; i < 46; i++) l.push([(hash(i) - 0.5) * 12, -0.25 + hash(i * 3) * 0.35 - (i % 2) * 0.2, -3.4 + hash(i * 5) * 4.4, 0.9 + hash(i * 7) * 0.8, 1]);
    g.add(N.fog(l, { lit: 0xfff0f4, dim: 0xf090c0, gain: 1.25, order: 1 }));
    g.add(N.drift('star', low() ? 24 : 60, [-4, 0, -3, 8, 4, 4], { colors: [0xffffff, 0xffe89a, 0xffb8e0], size: 0.1, vy: 0.2, wind: [0.1, 0], blink: 2, glow: true, gain: 1.4 }));
    g.userData.tick = function () {};
    return g;
  }

  /* -------------------------------------------------------------- the props */
  function sandwich() {
    var g = new THREE.Group(), BUN = { color: 0xe0a04c, rough: 0.5 }, i;
    add(g, CS.cyl(0.36, 0.28, 0.035, { color: 0xfaf8f4, rough: 0.2 }, 0, 0.018, 0, 36)); add(g, CS.torus(0.335, 0.01, 0, { color: 0x3a62b8, rough: 0.3 }, 0, 0.038, 0)).rotation.x = 1.5708;
    add(g, CS.cyl(0.2, 0.185, 0.07, BUN, 0, 0.075, 0, 28));
    for (i = 0; i < 16; i++) { var a = i * 0.3927, l = add(g, CS.ball(0.055, 0.014, 0.05, { color: i % 2 ? 0x8ccc4a : 0x6ab03a, rough: 0.6 }, Math.sin(a) * 0.195, 0.118 + (i % 2) * 0.012, Math.cos(a) * 0.195)); l.rotation.set((i % 3 - 1) * 0.4, a, 0.35); }
    for (i = 0; i < 11; i++) { var c = i * 2.4, r = 0.15 * Math.sqrt(i / 11); add(g, CS.ball(0.095, 0.052, 0.09, { color: i % 2 ? 0xd8862c : 0xc87422, tex: 'fluff', rough: 0.75 }, Math.sin(c) * r, 0.165 + hash(i) * 0.012, Math.cos(c) * r)); }
    [0, 1, 2].forEach(function (k) { add(g, CS.cyl(0.09, 0.09, 0.018, { color: 0xe04a34, rough: 0.3 }, Math.sin(k * 2.1) * 0.1, 0.216, Math.cos(k * 2.1) * 0.1, 22)); });
    add(g, CS.shell(0.225, 0.165, 0.225, BUN, 0, 6.2832, 0, 1.62)).position.y = 0.228; add(g, CS.ball(0.215, 0.03, 0.215, { color: 0xf6dcae, rough: 0.8 }, 0, 0.228, 0));
    for (i = 0; i < 26; i++) { var t = Math.acos(1 - i / 26 * 0.75), f = i * 2.4, s = add(g, CS.ball(0.0085, 0.005, 0.013, { color: 0xfff2d0, rough: 0.6 }, Math.sin(t) * Math.sin(f) * 0.225, 0.228 + Math.cos(t) * 0.167, Math.sin(t) * Math.cos(f) * 0.225)); s.rotation.set(t * Math.cos(f), f, 0); }
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return CS.bake(g);
  }
  function cloche() {
    var g = new THREE.Group(), SILVER = { color: 0xe8ecf4, rough: 0.12, metal: 0.9, side: true };
    add(g, CS.shell(0.34, 0.36, 0.34, SILVER, 0, 6.2832, 0, 1.5708)); add(g, CS.torus(0.34, 0.016, 0, SILVER, 0, 0, 0)).rotation.x = 1.5708; add(g, CS.ball(0.045, 0.05, 0.045, { color: 0xf0c050, rough: 0.2, metal: 0.8 }, 0, 0.4, 0));
    return g;
  }
  function pan() {
    var g = new THREE.Group(), IRON = { color: 0x30303a, rough: 0.35, metal: 0.5 };
    add(g, CS.cyl(0.27, 0.22, 0.07, IRON, 0, 0, 0, 30)); add(g, CS.cyl(0.235, 0.235, 0.01, { color: 0x191920, rough: 0.25 }, 0, 0.034, 0, 30)); add(g, CS.torus(0.262, 0.016, 0, IRON, 0, 0.034, 0)).rotation.x = 1.5708;
    add(g, CS.cyl(0.03, 0.026, 0.36, { color: 0x8a5228, rough: 0.6 }, 0, 0.02, -0.43, 12)).rotation.x = 1.5708;
    return CS.bake(g);
  }

  /* Biscuit's kitchen, when it was only a cart beside a field. */
  function kitchen() {
    var g = new THREE.Group(), b = new S.Bag(), k;
    b.box(2.1, 0.78, 0.8, 0x9a6438, 0, 0.5, 0, { k: 'plank' }); b.box(2.3, 0.09, 0.96, 0xc89058, 0, 0.93, 0, { k: 'wood' });
    for (k = 0; k < 12; k++) {                  // a checked cloth with a scalloped hem
      for (var r = 0; r < 4; r++) b.box(0.186, 0.14, 0.02, (k + r) % 2 ? 0xfaf6ee : 0x3a66b4, -1.02 + k * 0.186, 0.82 - r * 0.14, 0.42, { k: 'cloth', round: 0 });
      b.ball(0.09, 0.09, 0.012, k % 2 ? 0x3a66b4 : 0xfaf6ee, -1.02 + k * 0.186, 0.33, 0.42, { k: 'cloth' });
    }
    [-1.05, 1.05].forEach(function (x) {
      b.cyl(0.045, 0.055, 2.3, 0x7a4c2a, x, 1.15, -0.34, { seg: 10, k: 'bark' }); b.cyl(0.045, 0.055, 2.05, 0x7a4c2a, x, 1.02, 0.4, { seg: 10, k: 'bark' });
      b.ring(0.34, 0.05, 0, 0x6a4024, x * 1.1, 0.34, 0, { ry: 1.5708, k: 'wood' }); for (var s = 0; s < 4; s++) b.cyl(0.02, 0.02, 0.64, 0x6a4024, x * 1.1, 0.34, 0, { seg: 6, rx: s * 0.7854, k: 'wood' });
    });
    for (k = 0; k < 8; k++) { b.box(0.31, 0.06, 1.25, k % 2 ? 0xfaf6ee : 0xd8503e, -1.085 + k * 0.31, 2.28, 0.03, { rx: 0.22, round: 0.02, k: 'cloth' }); b.ball(0.15, 0.1, 0.03, k % 2 ? 0xfaf6ee : 0xd8503e, -1.085 + k * 0.31, 2.12, 0.64, { k: 'cloth' }); }
    for (k = 0; k < 9; k++) b.plant('flag', [0xe8546a, 0xf6d24a, 0x5ab0d8, 0x7ac86a][k % 4], -1.05 + k * 0.26, 1.96 - Math.sin(k / 8 * 3.14) * 0.14, 0.6, [0.2, 0.22, 1], { point: true, rz: -1.5708 });
    // along the top: a little stove, plates, jars, and a lantern overhead
    b.box(0.52, 0.2, 0.5, 0x444454, 0.68, 1.06, 0, { k: 'gloss' }); b.ring(0.15, 0.02, 0, 0xff7a2a, 0.68, 1.17, 0, { rx: 1.5708, glow: true }); b.smoke(0.68, 1.3, 0, 0.16, 1.2, { alpha: 0.45 });
    for (k = 0; k < 5; k++) b.cyl(0.19, 0.15, 0.028, 0xfaf8f4, -0.18, 0.99 + k * 0.03, -0.14, { seg: 24, k: 'gloss' });
    [[0xd8402f, 0.16], [0x6aa83a, 0.2], [0xf0b830, 0.14]].forEach(function (j, i) { b.cyl(0.07, 0.07, j[1], j[0], 0.12 + i * 0.17, 0.98 + j[1] / 2, -0.28, { seg: 16, k: 'gloss' }); b.cyl(0.055, 0.055, 0.04, 0xc8a060, 0.12 + i * 0.17, 1.0 + j[1], -0.28, { seg: 14, k: 'cloth' }); });
    b.cyl(0.01, 0.01, 0.2, 0x4a3020, -0.75, 2.1, 0.2, { seg: 6 }); b.ball(0.1, 0.13, 0.1, 0xffd070, -0.75, 1.9, 0.2, { glow: true }); b.cone(0.12, 0.1, 0x5a3a22, -0.75, 2.05, 0.2);
    b.box(0.5, 0.06, 0.4, 0xd8a868, -0.72, 1.0, 0.1, { k: 'wood' });
    b.bake(g, true).forEach(function (m) { m.castShadow = true; });
    var sm = keep('sign', function () {
      return new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvas(768, 184, function (x) {
        x.fillStyle = '#6a4024'; x.fillRect(0, 0, 768, 184); x.fillStyle = '#2c3a34'; x.fillRect(14, 14, 740, 156);
        for (var i = 0; i < 260; i++) { x.fillStyle = 'rgba(255,255,255,' + hash(i) * 0.05 + ')'; x.fillRect(hash(i * 3) * 740, hash(i * 7) * 170, 40 * hash(i * 2), 3); }
        x.fillStyle = '#fff4dc'; x.textAlign = 'center'; x.font = 'bold 62px Georgia, serif'; x.fillText('Chef Biscuit\u2019s', 384, 84); x.font = 'italic 40px Georgia, serif'; x.fillStyle = '#ffd98a'; x.fillText('fresh fried lunches', 384, 140);
      }) });
    });
    var sign = add(g, noBake(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), sm))); sign.position.set(0, 2.62, 0.42); sign.rotation.x = -0.08;
    add(g, CS.box(1.56, 0.42, 0.05, { color: 0x6a4024, rough: 0.8 }, 0, 2.62, 0.385)).rotation.x = -0.08;
    var sw = add(g, sandwich()); sw.position.set(-0.72, 1.03, 0.12); g.userData.dish = sw;
    return g;
  }

  /* The royal coach: a golden bun on wheels, drawn by two white hens. */
  function coach() {
    var g = new THREE.Group(), body = add(g, at(0, 0.62, 0)), i, GOLD = { color: 0xf0c04a, rough: 0.2, metal: 0.8 }, CREAM = { color: 0xfff2dc, rough: 0.45 }, ROSE = { color: 0xe87aa4, rough: 0.6 }, BUN = { color: 0xe8a650, rough: 0.42 };
    var prof = [[0.02, 0], [0.45, 0.02], [0.78, 0.16], [0.95, 0.46], [0.98, 0.8], [0.93, 1.06], [0.9, 1.12]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    add(body, noBake(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(28), 48), CS.mat(CREAM)))).scale.set(1.16, 1, 0.86);
    var bun = new THREE.SphereGeometry(1, 48, 24, 0, 6.2832, 0, 1.62), bp = bun.attributes.position;
    for (i = 0; i < bp.count; i++) { var a = Math.atan2(bp.getX(i), bp.getZ(i)), k = 1 + 0.035 * Math.cos(a * 8) * Math.sqrt(Math.max(0, 1 - bp.getY(i) * bp.getY(i))); bp.setX(i, bp.getX(i) * k); bp.setZ(i, bp.getZ(i) * k); }
    bun.computeVertexNormals();
    var roof = add(body, noBake(new THREE.Mesh(bun, CS.mat(BUN)))); roof.scale.set(1.22, 0.62, 0.92); roof.position.y = 1.16;
    for (i = 0; i < 54; i++) { var t = Math.acos(1 - i / 54 * 0.8), f = i * 2.4, s = add(body, CS.ball(0.03, 0.016, 0.046, { color: 0xfff4d4, rough: 0.6 }, Math.sin(t) * Math.sin(f) * 1.23, 1.16 + Math.cos(t) * 0.63, Math.sin(t) * Math.cos(f) * 0.93)); s.rotation.set(t * Math.cos(f), f, -t * Math.sin(f) * 0.6); }
    [[1.13, 0.05], [0.52, 0.03]].forEach(function (q) { var r = add(body, CS.torus(0.955, q[1], 0, GOLD, 0, q[0], 0)); r.rotation.x = 1.5708; r.scale.set(1.16, 0.86, 1.2); });
    for (i = 0; i < 20; i++) { var d = i * 0.31416; add(body, CS.ball(0.075, 0.09, 0.05, ROSE, Math.sin(d) * 1.12, 1.06, Math.cos(d) * 0.83)).rotation.y = d; }        // a scalloped valance
    // the door, with a heart on it, and a window each side
    [-1, 1].forEach(function (z) {
      var dr = add(body, at(0, 0, z * 0.82)); dr.rotation.y = z > 0 ? 0 : Math.PI;
      add(dr, CS.box(0.64, 0.92, 0.06, ROSE, 0, 0.56, 0)); add(dr, CS.torus(0.2, 0.026, 0, GOLD, 0, 0.78, 0.04)); add(dr, CS.ball(0.19, 0.19, 0.02, { color: 0x5a3040, rough: 0.2 }, 0, 0.78, 0.03));
      [-1, 1].forEach(function (s) {
        add(dr, CS.ball(0.07, 0.17, 0.03, { color: 0xffd0e0, rough: 0.9 }, s * 0.12, 0.78, 0.045)); add(dr, CS.ball(0.05, 0.075, 0.03, GOLD, s * 0.03, 0.36, 0.035)).rotation.z = -s * 0.7;
        var w = add(body, CS.torus(0.17, 0.024, 0, GOLD, s * 0.66, 0.76, z * 0.69)); w.rotation.y = z > 0 ? s * 0.52 : Math.PI - s * 0.52; add(body, CS.ball(0.165, 0.165, 0.03, { color: 0x6a3850, rough: 0.15 }, s * 0.65, 0.76, z * 0.68)).rotation.y = w.rotation.y;
      });
      add(dr, CS.ball(0.03, 0.03, 0.03, GOLD, 0.24, 0.52, 0.05));
    });
    // a crown on top, swags of pearls, lanterns fore and aft
    add(body, CS.torus(0.16, 0.035, 0, GOLD, 0, 1.8, 0)).rotation.x = 1.5708;
    for (i = 0; i < 6; i++) { var c = i * 1.0472; add(body, CS.cone(0.035, 0.18, GOLD, Math.sin(c) * 0.16, 1.9, Math.cos(c) * 0.16, 10)); add(body, CS.ball(0.028, 0.028, 0.028, { color: 0xff7aa8, rough: 0.1 }, Math.sin(c) * 0.16, 2.0, Math.cos(c) * 0.16)); }
    for (i = 0; i < 44; i++) { var e = i / 44 * 6.28318; add(body, CS.ball(0.02, 0.02, 0.02, { color: 0xfffaf2, rough: 0.12 }, Math.sin(e) * 1.155, 0.96 - Math.abs(Math.sin(e * 4)) * 0.1, Math.cos(e) * 0.855)); }
    [-1, 1].forEach(function (s) { add(body, CS.ball(0.07, 0.1, 0.07, { color: 0xffe09a, basic: true }, s * 1.28, 0.8, 0.3)); add(body, CS.cone(0.09, 0.09, GOLD, s * 1.28, 0.94, 0.3, 14)); add(body, CS.cyl(0.02, 0.02, 0.16, GOLD, s * 1.2, 0.68, 0.3, 8)).rotation.z = 1.2; });
    var wheels = [];
    [[-0.95, 0.4], [0.95, 0.5]].forEach(function (w) {
      [-1, 1].forEach(function (z) {
        var h = add(g, at(w[0], w[1], z * 0.84)); wheels.push({ o: h, r: w[1] });
        add(h, CS.torus(w[1] - 0.045, 0.045, 0, GOLD, 0, 0, 0)); add(h, CS.ball(0.09, 0.09, 0.07, GOLD, 0, 0, 0)); add(h, CS.torus(w[1] * 0.45, 0.016, 0, GOLD, 0, 0, 0));
        for (var j = 0; j < 8; j++) add(h, CS.cyl(0.016, 0.022, w[1] - 0.06, CREAM, Math.sin(j * 0.7854) * w[1] / 2, Math.cos(j * 0.7854) * w[1] / 2, 0, 8)).rotation.z = -j * 0.7854;
      });
    });
    add(g, CS.cyl(0.03, 0.03, 2.1, GOLD, -2.1, 0.48, 0, 10)).rotation.z = 1.5708;
    g.traverse(function (o) { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    CS.bake(body); wheels.forEach(function (w) { CS.bake(w.o); });
    var team = [-0.42, 0.42].map(function (z, k) {
      var h = CS.models.hen({ hex: 0xfffaf0, neck: 0xffffff, hex3: 0xf4e6d0 });
      h.group.position.set(-2.5 - k * 0.15, 0, z); h.group.rotation.y = -1.5708; h.group.scale.setScalar(1.25); g.add(h.group);
      h.group.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
      return h;
    });
    return { group: g, body: body, parts: {}, roll: function (dist, t, dt, going) {
      wheels.forEach(function (w) { w.o.rotation.z = dist / w.r; });
      body.rotation.z = going * Math.sin(t * 9) * 0.015; body.position.y = 0.62 + going * Math.abs(Math.sin(t * 7)) * 0.03;
      team.forEach(function (h, k) { h.act(going > 0.12 ? 'walk' : k ? 'peck' : 'look', t + k * 0.4, dt); });
    } };
  }

  /* A little round table for one, laid for lunch. */
  function table() {
    var g = new THREE.Group(), b = new S.Bag(), k;
    b.cyl(0.07, 0.1, 0.8, 0x7a4c2a, 0, 0.4, 0, { seg: 12, k: 'wood' }); b.cyl(0.3, 0.34, 0.05, 0x7a4c2a, 0, 0.03, 0, { seg: 20, k: 'wood' }); b.cyl(0.62, 0.62, 0.04, 0xffffff, 0, 0.82, 0, { seg: 36, k: 'cloth' });
    for (k = 0; k < 24; k++) b.ball(0.085, 0.13, 0.03, k % 2 ? 0xffffff : 0xf08aa8, Math.sin(k * 0.2618) * 0.615, 0.74, Math.cos(k * 0.2618) * 0.615, { ry: k * 0.2618, k: 'cloth' });
    b.cyl(0.05, 0.06, 0.14, 0x8ac8e8, -0.36, 0.91, -0.16, { seg: 14, k: 'gloss' }); b.plant('tuft', 0x6aa84a, -0.36, 0.96, -0.16, [0.2, 0.22, 0.2], {}); b.plant('tuft', 0xff8ab0, -0.36, 1.04, -0.16, [0.22, 0.18, 0.22], { cell: 'flower' });
    b.bake(g, true).forEach(function (m) { m.castShadow = true; });
    var s = add(g, sandwich()); s.position.set(0.06, 0.84, 0.12); s.scale.setScalar(1.05); g.userData.dish = s;
    return g;
  }

  /* ------------------------------------------------------- thought bubbles */
  /* A second picture, seen through a cloud-edged hole. `size` 1 covers the
     whole screen; smaller, it is a bubble with puffs trailing to a head. */
  function Bubble(gl2) {
    this.rt = new THREE[gl2 ? 'WebGLMultisampleRenderTarget' : 'WebGLRenderTarget'](4, 4, { encoding: THREE.sRGBEncoding });
    this.u = { pic: { value: this.rt.texture }, asp: { value: 1.78 }, at: { value: new THREE.Vector2() }, head: { value: new THREE.Vector2() }, size: { value: 1 }, t: { value: 0 }, amt: { value: 1 } };
    var m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: ['uniform sampler2D pic; uniform float asp, size, t, amt; uniform vec2 at, head; varying vec2 vU;',
        'float puff(vec2 p, vec2 c, float r) { vec2 q = p - c; float a = atan(q.y, q.x); return length(q * vec2(0.9, 1.1)) / r - 0.07 * abs(sin(a * 3.0 + c.x * 9.0)); }',
        'void main() { vec2 p = (vU - 0.5) * vec2(asp, 1.0), q = (p - at) / size; float k = mix(0.46, 0.78, smoothstep(0.94, 1.0, size)); vec2 n = q / (vec2(asp, 1.0) * k);',
        'float a = atan(n.y, n.x), r = length(n) - 0.075 * abs(sin(a * 5.5 + 0.35 * sin(t * 0.7))) - 0.018 * sin(a * 3.0 + t), wee = smoothstep(1.0, 0.8, size), e = 0.012 / max(size, 0.2);',
        'vec4 c = vec4(0.1, 0.05, 0.2, 0.0); c.a = 0.4 * smoothstep(1.2, 0.98, length(n - vec2(0.02, -0.05)) - 0.06) * wee;',
        'for (int i = 0; i < 3; i++) { float f = 0.25 + float(i) * 0.3; vec2 to = normalize(head - at + 0.0001), edge = at + to * size * k * vec2(asp, 1.0) * 0.95; vec2 o = mix(edge, head, f) + vec2(0.0, 0.008 * sin(t * 1.6 + float(i) * 1.4)); float w = puff(p, o, 0.044 - float(i) * 0.011); vec3 col = mix(vec3(1.0), vec3(0.86, 0.82, 0.98), smoothstep(0.2, 1.0, w - (p.y - o.y) * 14.0)); c = mix(c, vec4(col, 1.0), smoothstep(1.0, 0.9, w) * wee); }',
        'vec3 rim = mix(vec3(0.84, 0.8, 0.97), vec3(1.0), smoothstep(-0.6, 0.35, n.y + (r - 0.95) * 2.0)); c = mix(c, vec4(rim, 1.0), smoothstep(1.0, 1.0 - e, r));',
        'float inner = mix(1.0, smoothstep(0.9, 0.9 - e, r), wee); vec3 im = texture2D(pic, clamp(q / vec2(asp, 1.0) + 0.5, 0.0, 1.0)).rgb; im = mix(im, vec3(1.0, 0.86, 0.94), smoothstep(0.62, 0.92, r) * 0.45 * wee); c = mix(c, vec4(im, 1.0), inner);',
        'gl_FragColor = vec4(c.rgb, c.a * amt); }'].join('\n') });
    this.sc = new THREE.Scene(); this.sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); this.sc.children[0].frustumCulled = false;
    this.cam = new THREE.Camera();
  }

  CS.sets = { world: world, sky: sky, weather: weather, space: space, cabin: cabin, dream: dream, ship: ship, coach: coach, kitchen: kitchen, table: table, sandwich: sandwich, cloche: cloche, pan: pan, flare: flare, homeWorld: homeWorld, Bubble: Bubble, rise: rise };
})(window.CS);
