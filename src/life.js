/* Wildlife. Butterflies over the farm, gulls off the beach, bats under the
   city, fairies up in the clouds: a few small things going about their
   business in each place, round the kitchen and on the map alike.

   CS.life.add(root, id, box, n, size) lets n of them loose in a box and
   returns a list for CS.life.update(). Each one is a body and two wings on
   hinges, following a lazy path of its own that never quite repeats.      */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var N = CS.nature, hash = N.hash, geos = {};

  /* One wing, hinged along z at x = 0, reaching out to x = 1. */
  function wing(kind) {
    if (geos[kind]) return geos[kind];
    var pts = {
      fly: [[0, 0.12], [0.45, 0.75], [0.95, 0.7], [1, 0.3], [0.62, 0.02], [0.85, -0.35], [0.6, -0.72], [0.2, -0.5], [0, -0.14]],
      bird: [[0, 0.24], [0.4, 0.34], [0.72, 0.2], [1, -0.14], [0.84, -0.12], [0.7, -0.2], [0.55, -0.16], [0.4, -0.28], [0.2, -0.24], [0, -0.3]],
      bat: [[0, 0.2], [0.35, 0.42], [1, 0.1], [0.82, -0.3], [0.62, -0.08], [0.46, -0.4], [0.28, -0.12], [0, -0.3]],
      thin: [[0, 0.06], [0.5, 0.2], [1, 0.14], [1, 0.02], [0.5, 0.0], [0.5, -0.04], [0.95, -0.12], [0.9, -0.24], [0.4, -0.2], [0, -0.06]]
    }[kind];
    var P = [0.01, 0, 0], U = [0, 0.5], I = [], C = [0.6, 0.6, 0.6], Q = [0, 1, 0];
    pts.forEach(function (p, i) {
      var d = p[0];
      P.push(p[0], 0, p[1]); Q.push(0, 1, 0); U.push(p[0], p[1]);
      var v = kind === 'fly' ? (d > 0.8 ? 0.18 : 1) : kind === 'bird' ? (d > 0.9 ? 0.25 : 1) : 0.75 + d * 0.25;      // dark tips
      C.push(v, v, v); if (i) I.push(0, i, i + 1);
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    return (geos[kind] = g);
  }

  /* shape, colours, how many in ten, speed, flap speed, flap size, size, how high in the box [low, high] */
  var KIND = {
    butterfly: { w: 'fly', v: 0.8, f: 13, a: 1.1, s: 0.2, y: [0.06, 0.35], wob: 0.5 },
    swallow: { w: 'bird', v: 3.4, f: 9, a: 0.6, s: 0.5, y: [0.55, 1], glide: 1 },
    gull: { w: 'bird', v: 2.6, f: 5, a: 0.5, s: 0.95, y: [0.5, 1], glide: 1 },
    vulture: { w: 'bird', v: 2.0, f: 2.4, a: 0.28, s: 1.5, y: [0.75, 1], glide: 1 },
    bat: { w: 'bat', v: 2.8, f: 15, a: 0.8, s: 0.45, y: [0.4, 0.95], wob: 0.5 },
    dragonfly: { w: 'thin', v: 1.9, f: 38, a: 0.35, s: 0.34, y: [0.06, 0.3], dart: 1 },
    fairy: { w: 'fly', v: 0.9, f: 18, a: 0.7, s: 0.24, y: [0.1, 0.5], glow: 1, wob: 0.4 },
    saucer: { v: 1.5, s: 0.55, y: [0.45, 0.95], glow: 1 },
    balloon: { v: 0.35, s: 0.9, y: [0.4, 0.95], up: 1 }
  };
  var WHO = {
    farm: [['butterfly', [0xff9a3a, 0xfff0a0, 0x7ac0ff, 0xff8ab8]], ['swallow', [0x34486e]], ['butterfly', [0xffffff, 0xf6d24a]]],
    candy: [['butterfly', [0xff5a9a, 0x6ac8ff, 0xffd83a]], ['balloon', [0xff6a9a, 0x7ac8ff, 0xffd24a, 0xb08aff]]],
    beach: [['gull', [0xffffff]], ['gull', [0xf4f6fa]], ['butterfly', [0xffb04a]]],
    swamp: [['dragonfly', [0x4ad0c8, 0x8ae04a]], ['dragonfly', [0xf0704a]], ['bat', [0x4a4038]]],
    forest: [['fairy', [0x9af8ff, 0xe0a8ff, 0xb8ffc0]], ['butterfly', [0x8a7af0, 0x5ad0e0]], ['bat', [0x3a3450]]],
    city: [['bat', [0x4a3850]], ['swallow', [0x8a94a8]]],
    desert: [['vulture', [0x4a3830]], ['butterfly', [0xffd04a, 0xff6a4a]]],
    ice: [['gull', [0xffffff]], ['fairy', [0xb8f0ff]]],
    thunder: [['vulture', [0x4a4458]], ['bat', [0x34344a]]],
    fire: [['swallow', [0xff8a2a]], ['bat', [0x2a1618]], ['fairy', [0xffa03a]]],
    clouds: [['fairy', [0xffb8e0, 0xc0d8ff, 0xfff0a0]], ['gull', [0xffe0f0]], ['butterfly', [0xc8a0ff, 0xff9ad0]]],
    galaxy: [['saucer', [0xc8c0f0, 0x8affd8]], ['fairy', [0x7dffe8, 0xff8ae0]]]
  };

  function make(name, hex) {
    var K = KIND[name], g = new THREE.Group(), o = { g: g, K: K }, b = new CS.scenery.Bag();
    if (name === 'saucer') {
      b.ball(1, 0.22, 1, hex, 0, 0, 0); b.ball(0.45, 0.42, 0.45, 0x9affe0, 0, 0.16, 0, { glow: true });
      for (var k = 0; k < 7; k++) b.ball(0.09, 0.09, 0.09, k % 2 ? 0xff6ab0 : 0xfff07a, Math.sin(k * 0.9) * 0.86, -0.06, Math.cos(k * 0.9) * 0.86, { glow: true });
    } else if (name === 'balloon') {
      b.ball(0.75, 0.85, 0.75, hex, 0, 1.2, 0, { k: 'gloss' }); for (var v = 0; v < 8; v++) { var a = v * 0.785; b.ball(0.1, 0.84, 0.1, 0xffffff, Math.sin(a) * 0.68, 1.2, Math.cos(a) * 0.68, { k: 'cloth' }); }
      b.box(0.42, 0.34, 0.42, 0xa8743a, 0, 0, 0, { k: 'plank' }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { b.cyl(0.015, 0.015, 0.6, 0x6a4428, p[0] * 0.2, 0.36, p[1] * 0.2, { seg: 4 }); });
    } else {
      var fly = K.w === 'fly', thin = K.w === 'thin', L = thin ? 0.75 : fly ? 0.45 : 0.5, r = thin ? 0.05 : fly ? 0.07 : 0.15;
      b.ball(r, r, L, fly && !K.glow ? 0x3a2a28 : hex, 0, 0, thin ? -0.3 : 0, { glow: !!K.glow });
      b.ball(r * 1.15, r * 1.1, r * 1.2, K.glow ? 0xffffff : fly ? 0x3a2a28 : CS.shade(hex, 12), 0, r * 0.4, thin ? 0.4 : L * 0.95, { glow: !!K.glow });
      if (K.w === 'bird') { b.cone(0.05, 0.2, 0xf0a02a, 0, 0.04, L + 0.2, { rx: 1.57, seg: 6 }); b.box(0.26, 0.02, 0.34, CS.shade(hex, -20), 0, 0, -0.6); }
      var m = CS.mat({ color: hex, rough: 0.7, vc: true, side: true, basic: !!K.glow });
      o.w = [-1, 1].map(function (s) { var h = new THREE.Group(), w = new THREE.Mesh(wing(K.w), m); w.scale.set(s, 1, fly ? 1 : 1); h.add(w); g.add(h); return h; });
    }
    b.bake(g);
    return o;
  }

  var p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  function where(c, t, out) {
    var B = c.box, K = c.K, s = c.seed, w = K.v * c.pace, y = K.y[0] + (K.y[1] - K.y[0]) * hash(s * 3.1);
    if (K.dart) t = Math.floor(t) + Math.min(1, (t - Math.floor(t)) * 2.6);                     // hover, then dash
    out.set(B[0] + B[3] * (0.5 + 0.34 * Math.sin(t * w + s * 7) + 0.14 * Math.sin(t * w * 2.3 + s * 13)),
      B[1] + B[4] * CS.clamp(y + 0.05 * Math.sin(t * w * 3.1 + s * 5) + (K.wob ? 0.03 * Math.sin(t * 5 + s * 9) : 0), 0.02, 1),
      B[2] + B[5] * (0.5 + 0.34 * Math.cos(t * w * 0.83 + s * 11) + 0.14 * Math.sin(t * w * 1.9 + s * 3)));
    if (K.up) { var k = (t * 0.016 + hash(s)) % 1; out.y = B[1] + B[4] * k * 1.3; }
    return out;
  }

  CS.life = {
    /* box: [x0, y0, z0, w, h, d] */
    add: function (root, id, box, n, size) {
      var who = WHO[id] || [], list = [];
      for (var i = 0; who.length && i < n; i++) {
        var w = who[i % who.length], c = make(w[0], w[1][Math.floor(i / who.length) % w[1].length]);
        c.seed = i * 1.37 + 0.4; c.box = box; c.size = c.K.s * size * (0.8 + hash(i) * 0.5); c.pace = 2.2 * size / Math.max(box[3], box[5]);
        c.g.scale.setScalar(c.size); root.add(c.g); list.push(c);
      }
      return list;
    },
    update: function (list, t) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i], K = c.K, g = c.g, q = t + c.seed * 20;
        where(c, q, p0); where(c, q + 0.12, p1);
        g.position.copy(p0);
        if (list.hole) { var H = list.hole, out = Math.max(H[0] - p0.x, p0.x - H[1], H[2] - p0.z, p0.z - H[3]); g.visible = out > 0.05; g.scale.setScalar(c.size * CS.clamp(out / 1.5, 0.01, 1)); }
        var dx = p1.x - p0.x, dz = p1.z - p0.z, l = Math.hypot(dx, dz);
        if (l > 1e-4 && !K.up) { g.rotation.y = K.w ? Math.atan2(dx, dz) : t * 1.5; if (K.w) g.rotation.x = -Math.atan2(p1.y - p0.y, l) * 0.6; }
        if (c.w) {
          var f = Math.sin(q * K.f), soar = K.glide ? CS.clamp(Math.sin(q * 0.7) * 1.6 + 0.6, 0.08, 1) : 1;
          c.w[0].rotation.z = -(f * K.a * soar + 0.18); c.w[1].rotation.z = f * K.a * soar + 0.18;
        }
      }
    }
  };
})(window.CS);
