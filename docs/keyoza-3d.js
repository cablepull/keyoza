/*! keyoza 0.1.0: 3D module | Copyright (c) 2026 Mehmet Yilmaz | PolyForm Noncommercial License 1.0.0 | https://github.com/cablepull/keyoza */
/*! keyoza 3D form of the rings view. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* An optional module, loaded when a 3D view is first shown. One meaning: the ring is exposure, height is how much cryptography is known at a place.
   Each use is one block. A place nobody looked at is a wire frame as tall as the tallest tower, so a blind spot has a shape and cannot be read as a low one. */
(function (root) {
  'use strict';
  var K = root.Keyoza; if (!K) return;
  K.register3D(function (g, scene, cam, H) {
    var C = H.C, cx = cam.w / 2, cy = cam.h / 2 + 90, R = Math.min(cam.w, cam.h * 1.3) / 2.3 * cam.zoom, U = 0.105, B = 0.044;
    var ct = Math.cos(cam.yaw), st = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    function P(x, y, z) { var xr = x * ct - z * st, zr = x * st + z * ct; return { x: cx + xr * R, y: cy - (y * cp - zr * sp) * R, d: y * sp + zr * cp }; }
    function poly(pts, close) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); if (close) g.closePath(); }
    function circle(r) { var pts = []; for (var i = 0; i <= 72; i++) { var t = i * Math.PI / 36; pts.push(P(r * Math.cos(t), 0, r * Math.sin(t))); } return pts; }
    /* the ground: one band per ring, the outermost the most exposed */
    scene.levels.forEach(function (l, i) { poly(circle(l.r), true); g.fillStyle = i % 2 ? '#171411' : '#1d1a16'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.setLineDash([]); g.stroke(); });
    poly(circle(0.24), true); g.fillStyle = C.bg; g.fill(); g.strokeStyle = C.line; g.stroke();
    g.font = '11px system-ui,sans-serif'; g.textAlign = 'center';
    /* each ring is named at the point of its band nearest the viewer */
    scene.levels.forEach(function (l) { var rr = l.r - 0.3 * scene.band, q = P(rr * st, 0, rr * ct); g.fillStyle = C.dim; g.fillText(l.name, q.x, q.y); });
    g.textAlign = 'left';
    var tallest = 1; scene.nodes.forEach(function (n) { if (n.blocks.length > tallest) tallest = n.blocks.length; });
    var FACES = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    function corners(n, y0, y1) { var c = [[-B, -B], [B, -B], [B, B], [-B, B]], out = []; [y0, y1].forEach(function (y) { c.forEach(function (o) { out.push(P(n.x + o[0], y, n.z + o[1])); }); }); return out; }
    function shade(hex, f) { var v = parseInt(hex.slice(1), 16), r = Math.round(((v >> 16) & 255) * f), gg = Math.round(((v >> 8) & 255) * f), b = Math.round((v & 255) * f); return 'rgb(' + r + ',' + gg + ',' + b + ')'; }
    function block(n, i, b) {
      var y0 = i * U + 0.004, y1 = y0 + U * 0.86, c = corners(n, y0, y1);
      if (b.hollow) { g.strokeStyle = b.color; g.lineWidth = 1.4; g.setLineDash([3, 3]); FACES.forEach(function (f) { poly(f.map(function (k) { return c[k]; }), true); g.stroke(); }); poly([c[4], c[5], c[6], c[7]], true); g.stroke(); g.setLineDash([]); return; }
      FACES.map(function (f) { var pts = f.map(function (k) { return c[k]; }); return { pts: pts, d: (pts[0].d + pts[1].d + pts[2].d + pts[3].d) / 4 }; }).sort(function (a, z) { return a.d - z.d; }).slice(2)
        .forEach(function (f, k) { poly(f.pts, true); g.fillStyle = shade(b.color, k ? 0.8 : 0.62); g.fill(); g.strokeStyle = C.bg; g.lineWidth = 0.6; g.stroke(); });
      poly([c[4], c[5], c[6], c[7]], true); g.fillStyle = b.color; g.fill(); g.strokeStyle = C.bg; g.stroke();
    }
    /* far to near, so nearer towers cover farther ones */
    scene.nodes.map(function (n) { return { n: n, d: P(n.x, 0, n.z).d }; }).sort(function (a, z) { return a.d - z.d; }).forEach(function (e) {
      var n = e.n, base = P(n.x, 0, n.z), top = n.blocks.length;
      if (n.state === 'uncovered' || n.state === 'partial') {
        var c = corners(n, 0.004, tallest * U); g.strokeStyle = C.unknown; g.lineWidth = 1.5; g.setLineDash([5, 4]);
        FACES.forEach(function (f) { poly(f.map(function (k) { return c[k]; }), true); g.stroke(); }); g.setLineDash([]);
        var mid = P(n.x, tallest * U / 2, n.z); g.fillStyle = C.unknown; g.font = 'bold 16px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(n.state === 'uncovered' ? '?' : '…', mid.x, mid.y); g.textAlign = 'left'; g.font = '11px system-ui,sans-serif'; top = tallest;
      } else if (n.state === 'empty') { var t = corners(n, 0, 0.004); poly([t[4], t[5], t[6], t[7]], true); g.strokeStyle = C.yes; g.lineWidth = 2; g.stroke(); }
      else n.blocks.forEach(function (b, i) { block(n, i, b); });
      var head = P(n.x, top * U + 0.03, n.z);
      if (n.sel) { g.strokeStyle = C.accent; g.lineWidth = 2; g.beginPath(); g.ellipse(base.x, base.y, B * R * 1.9, B * R * 1.9 * sp, 0, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = n.state === 'uncovered' ? C.unknown : C.ink; g.textAlign = 'center'; g.fillText(H.short(n.name, 24), head.x, head.y - 4); g.textAlign = 'left';
      var w = B * R * 2.4, hh = (base.y - head.y) + 18; H.hit(base.x - w / 2, head.y - 12, w, hh, n.id);
    });
    g.lineWidth = 1; g.font = '12px system-ui,sans-serif';
  });
})(typeof self !== 'undefined' ? self : this);
