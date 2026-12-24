/* Melting: turning a heap of balls into one smooth body.

   The bosses are modelled the quick way, as dozens of overlapping balls, and
   where two balls cross there is a crease: a tail looks like a string of
   beads and a shoulder like something stuck on. CS.melt(root) finds every
   run of touching balls that share a pivot and a material, works out the
   smooth surface that wraps the lot (each ball as a distance field, joined
   with a soft minimum, then skinned with surface nets) and swaps it in. The
   pivots and materials are untouched, so everything still animates.

   Balls that stand alone, or are too small for the grid to catch (pearls,
   buttons, nostrils), are left exactly as they were.                      */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  function skin(list, cells) {
    var box = new THREE.Box3(), v = new THREE.Vector3();
    var E = list.map(function (m) {
      m.updateMatrix();
      var e = m.matrix.elements, s = m.scale, ext = [0, 1, 2].map(function (a) { return Math.sqrt(e[a] * e[a] + e[a + 4] * e[a + 4] + e[a + 8] * e[a + 8]); });
      var c = [e[12], e[13], e[14]], r = Math.min(s.x, s.y, s.z);
      box.expandByPoint(v.set(c[0] - ext[0], c[1] - ext[1], c[2] - ext[2])); box.expandByPoint(v.set(c[0] + ext[0], c[1] + ext[1], c[2] + ext[2]));
      return { c: c, ext: ext, inv: new THREE.Matrix4().copy(m.matrix).invert().elements, s: [s.x, s.y, s.z], k: r * 0.46 };
    });
    var size = box.getSize(new THREE.Vector3()), h = Math.max(size.x, size.y, size.z) / cells, pad = h * 2.5;
    var o = [box.min.x - pad, box.min.y - pad, box.min.z - pad], n = [size.x, size.y, size.z].map(function (d) { return Math.ceil((d + pad * 2) / h) + 1; });
    var sx = 1, sy = n[0], sz = n[0] * n[1], F = new Float32Array(sz * n[2]).fill(1e3), i, j, k;
    E.forEach(function (b) {
      var m = b.inv, lo = [], hi = [];
      for (var a = 0; a < 3; a++) { lo[a] = Math.max(0, Math.floor((b.c[a] - b.ext[a] - b.k - h * 2 - o[a]) / h)); hi[a] = Math.min(n[a] - 1, Math.ceil((b.c[a] + b.ext[a] + b.k + h * 2 - o[a]) / h)); }
      for (k = lo[2]; k <= hi[2]; k++) for (j = lo[1]; j <= hi[1]; j++) for (i = lo[0]; i <= hi[0]; i++) {
        var x = o[0] + i * h, y = o[1] + j * h, z = o[2] + k * h;
        var p = m[0] * x + m[4] * y + m[8] * z + m[12], q = m[1] * x + m[5] * y + m[9] * z + m[13], r = m[2] * x + m[6] * y + m[10] * z + m[14];
        var l = Math.sqrt(p * p + q * q + r * r), g = Math.sqrt(p * p / (b.s[0] * b.s[0]) + q * q / (b.s[1] * b.s[1]) + r * r / (b.s[2] * b.s[2]));
        var d = g > 1e-6 ? l * (l - 1) / g : -Math.min(b.s[0], b.s[1], b.s[2]), at = i + j * sy + k * sz, f = F[at], t = Math.max(0, b.k - Math.abs(f - d)) / b.k;
        F[at] = Math.min(f, d) - t * t * b.k * 0.25;
      }
    });
    // surface nets: one vertex in every cell the surface passes through
    var P = [], U = [], I = [], id = new Int32Array(F.length).fill(-1), C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
    var EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (k = 0; k < n[2] - 1; k++) for (j = 0; j < n[1] - 1; j++) for (i = 0; i < n[0] - 1; i++) {
      var at = i + j * sy + k * sz, cnt = 0, X = 0, Y = 0, Z = 0;
      for (var e = 0; e < 12; e++) {
        var a = EDGE[e][0], b = EDGE[e][1], fa = F[at + C[a]], fb = F[at + C[b]];
        if ((fa < 0) === (fb < 0)) continue;
        var t = fa / (fa - fb); cnt++;
        X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      }
      if (!cnt) continue;
      id[at] = P.length / 3;
      X = o[0] + (i + X / cnt) * h; Y = o[1] + (j + Y / cnt) * h; Z = o[2] + (k + Z / cnt) * h;
      P.push(X, Y, Z); U.push((X - box.min.x) / (size.x || 1), (Y - box.min.y) / (size.y || 1));
    }
    function quad(a, b, c, d, flip) { if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
    for (k = 1; k < n[2] - 1; k++) for (j = 1; j < n[1] - 1; j++) for (i = 1; i < n[0] - 1; i++) {
      var q0 = i + j * sy + k * sz, s0 = F[q0] < 0;
      if (s0 !== F[q0 + sx] < 0) quad(id[q0 - sy - sz], id[q0 - sz], id[q0 - sy], id[q0], !s0);
      if (s0 !== F[q0 + sy] < 0) quad(id[q0 - sx - sz], id[q0 - sx], id[q0 - sz], id[q0], !s0);
      if (s0 !== F[q0 + sz] < 0) quad(id[q0 - sx - sy], id[q0 - sy], id[q0 - sx], id[q0], !s0);
    }
    var G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
    G.userData.baked = true;
    return G;
  }

  CS.melt = function (root) {
    var ball = CS.ball(1, 1, 1, 0xffffff).geometry, cells = CS.platform && CS.platform.mobile ? 34 : 52, groups = [];
    root.traverse(function (o) {
      var by = {};
      o.children.forEach(function (m) {
        var t = m.material;
        if (!m.isMesh || m.geometry !== ball || m.children.length || !t.isMeshStandardMaterial || t.transparent || t.roughness < 0.11) return;      // pearls stay pearls
        (by[t.uuid] = by[t.uuid] || []).push(m);
      });
      Object.keys(by).forEach(function (k) { if (by[k].length > 1) groups.push([o, by[k]]); });
    });
    groups.forEach(function (g) {
      // runs of balls that overlap: each run becomes one skin
      var L = g[1], run = L.map(function (m, i) { return i; });
      function top(i) { while (run[i] !== i) i = run[i]; return i; }
      function rad(m) { return (m.scale.x + m.scale.y + m.scale.z) / 3; }
      for (var i = 0; i < L.length; i++) for (var j = 0; j < i; j++) if (L[i].position.distanceTo(L[j].position) < (rad(L[i]) + rad(L[j])) * 0.96) run[top(i)] = top(j);
      var runs = {};
      L.forEach(function (m, i) { var t = top(i); (runs[t] = runs[t] || []).push(m); });
      Object.keys(runs).forEach(function (k) {
        var r = runs[k], big = 0;
        r.forEach(function (m) { big = Math.max(big, m.scale.x, m.scale.y, m.scale.z); });
        var span = new THREE.Box3(); r.forEach(function (m) { span.expandByPoint(m.position); });
        var cell = (span.getSize(new THREE.Vector3()).length() * 0.7 + big * 2) / cells;
        r = r.filter(function (m) { return Math.min(m.scale.x, m.scale.y, m.scale.z) > cell * 1.4; });
        if (r.length < 2) return;
        var s = new THREE.Mesh(skin(r, cells), r[0].material);
        s.castShadow = r[0].castShadow; s.receiveShadow = r[0].receiveShadow;
        r.forEach(function (m) { g[0].remove(m); });
        g[0].add(s);
      });
    });
    return root;
  };
})(window.CS);
