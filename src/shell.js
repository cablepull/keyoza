/*! keyoza shell: the renderer and the interface. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* Draws one analysis. Decides nothing about cryptography itself: every answer on screen comes from the engine, and every verdict from a profile. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./wasm-engine.js'), require('./text.js'), require('./profiles.js'), require('./cyclonedx.js'));
  else root.Keyoza = factory(root.KeyozaEngineJS, root.KeyozaEngineWasm, root.KeyozaText, root.KeyozaProfiles, root.KeyozaCycloneDX);
})(typeof self !== 'undefined' ? self : this, function (EngineJS, WasmLoader, Text, Profiles, CycloneDX) {
  'use strict';
  var VERSION = '0.1.2';
  var C = { bg: '#12100e', panel: '#1b1815', line: '#37322b', ink: '#efe9df', dim: '#a39a8d', yes: '#57c7a0', no: '#ff6b5e', unknown: '#e2b04a', disputed: '#b48cff', blocked: '#5a534a', accent: '#a98bff', weak: '#ff9d5c', falls: '#ff6b5e', rests: '#6fb6ff' };
  var VIEWS = [['coverage', 'Coverage'], ['findings', 'Findings'], ['chains', 'Chains'], ['dependence', 'Dependence'], ['lifecycle', 'Lifecycle'], ['profiles', 'Profiles'], ['rings', 'Rings'], ['sources', 'Sources']];
  var VANT = EngineJS.vocabulary.vantages, LINKS = EngineJS.vocabulary.links, USE_STATES = EngineJS.vocabulary.useStates;
  var CSS = '.kz{position:relative;display:flex;flex-direction:column;height:100%;background:' + C.bg + ';color:' + C.ink + ';font:13px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow:hidden}'
    + '.kz *{box-sizing:border-box}.kz-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid ' + C.line + ';background:' + C.panel + '}'
    + '.kz-mark{font-weight:700;font-size:17px;letter-spacing:.2px;display:flex;align-items:center;gap:8px}.kz-mark img{width:26px;height:26px;border-radius:6px}.kz-mark b{color:' + C.unknown + ';font-weight:700}.kz-mark i{color:' + C.accent + ';font-style:normal}'
    + '.kz select{max-width:230px}.kz select,.kz-btn{background:' + C.bg + ';color:' + C.ink + ';border:1px solid ' + C.line + ';border-radius:6px;padding:4px 8px;font:inherit;cursor:pointer}.kz-btn:hover,.kz-btn.on{border-color:' + C.accent + '}.kz-btn.on{background:#2a2340}'
    + '.kz-tabs{display:flex;gap:4px;flex-wrap:wrap}.kz-engine{margin-left:auto;color:' + C.dim + ';font-size:12px;cursor:pointer;border:1px dashed ' + C.line + ';border-radius:6px;padding:3px 8px}'
    + '.kz-body{flex:1;display:flex;min-height:0}.kz-stage{flex:1;min-width:0;position:relative;overflow:auto}.kz-stage canvas{display:block}.kz-doc{padding:14px 16px;max-width:1150px}'
    + '.kz-side{width:380px;max-width:44%;border-left:1px solid ' + C.line + ';background:' + C.panel + ';overflow:auto;padding:12px 14px}'
    + '.kz-foot{display:flex;flex-wrap:wrap;gap:14px;align-items:center;padding:6px 12px;border-top:1px solid ' + C.line + ';color:' + C.dim + ';font-size:12px;background:' + C.panel + '}'
    + '.kz h3{margin:0 0 6px;font-size:15px}.kz h4{margin:14px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.6px;color:' + C.dim + '}.kz p{margin:4px 0}.kz small,.kz .dim{color:' + C.dim + '}'
    + '.kz table{border-collapse:collapse;width:100%}.kz td,.kz th{text-align:left;padding:4px 8px;border-bottom:1px solid ' + C.line + ';vertical-align:top}.kz th{color:' + C.dim + ';font-weight:500;font-size:12px;position:sticky;top:0;background:' + C.bg + '}'
    + '.kz tr.pick,.kz .pick{cursor:pointer}.kz tr.pick:hover td{background:#211d19}.kz tr.sel td{background:#2a2340}.kz .link{color:' + C.accent + ';cursor:pointer;text-decoration:underline dotted}'
    + '.kz-c{display:inline-block;width:18px;height:18px;border-radius:3px;vertical-align:middle;margin-right:2px}'
    + '.kz-c.yes,.kz-c.full,.kz-c.acceptable{background:' + C.yes + '}.kz-c.weak,.kz-c.deprecated,.kz-c.legacy{background:' + C.weak + '}.kz-c.disallowed{background:' + C.no + '}'
    + '.kz-c.no,.kz-c.none{border:2px solid ' + C.no + ';background:linear-gradient(45deg,transparent 44%,' + C.no + ' 44%,' + C.no + ' 56%,transparent 56%),linear-gradient(-45deg,transparent 44%,' + C.no + ' 44%,' + C.no + ' 56%,transparent 56%)}'
    + '.kz-c.unknown,.kz-c.partial,.kz-c.unlisted{border:2px dashed ' + C.unknown + ';background:repeating-linear-gradient(45deg,transparent 0 3px,' + C.unknown + '88 3px 5px)}.kz-c.unlisted{border-color:' + C.blocked + ';background:none}'
    + '.kz-c.disputed{background:linear-gradient(90deg,' + C.disputed + ' 50%,transparent 50%);border:2px solid ' + C.disputed + '}.kz-c.na{border:1px dotted ' + C.blocked + '}'
    + '.kz-gap{padding:8px 10px;border:1px solid ' + C.line + ';border-radius:8px;margin:6px 0;cursor:pointer;border-left-width:4px}.kz-gap:hover{border-color:' + C.accent + '}'
    + '.kz-tag{display:inline-block;border-radius:10px;padding:0 8px;font-size:11px;border:1px solid ' + C.line + ';color:' + C.dim + ';margin-right:4px}.kz-score{float:right;font-variant-numeric:tabular-nums;color:' + C.dim + '}'
    + '.kz a{color:' + C.accent + '}.kz-note{color:' + C.unknown + '}.kz code{font:12px ui-monospace,Menlo,Consolas,monospace;color:#d8cfc2;word-break:break-all}.kz-legend{padding:8px 14px;color:' + C.dim + ';font-size:12px;display:flex;gap:14px;flex-wrap:wrap}';
  function kindColor(kind) { return kind === 'inventoried' ? C.yes : kind === 'uncovered' ? C.unknown : kind === 'disputed' ? C.disputed : kind === 'unconfirmed' ? C.weak : C.no; }
  function statusColor(s) { return s === 'acceptable' ? C.yes : s === 'disallowed' ? C.no : s === 'unlisted' || s === '' ? C.blocked : C.weak; }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag), k;
    for (k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'on') { for (var ev in attrs.on) e.addEventListener(ev, attrs.on[ev]); } else if (attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k]); }
    [].concat(kids || []).forEach(function (c) { if (c !== null && c !== undefined) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function download(name, text, type) { var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = v === undefined || v === null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n') + '\n'; }
  function chip(cls, title) { return h('span', { class: 'kz-c ' + cls, title: title || cls }); }
  function short(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function day(t) { return typeof t === 'string' ? t.slice(0, 10) : ''; }
  function count(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  /* One rule for drawing a cell on any canvas: presence is solid, absence is drawn, never left blank. */
  function drawCell(g, x, y, w, hh, state) {
    g.save(); g.setLineDash([]); g.lineWidth = 1.5;
    if (state === 'full' || state === 'yes') { g.fillStyle = C.yes; g.fillRect(x, y, w, hh); }
    else if (state === 'none' || state === 'no') { g.strokeStyle = C.no; g.strokeRect(x + 1, y + 1, w - 2, hh - 2); g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + w - 2, y + hh - 2); g.moveTo(x + w - 2, y + 2); g.lineTo(x + 2, y + hh - 2); g.stroke(); }
    else { g.strokeStyle = C.unknown; g.setLineDash([4, 3]); g.strokeRect(x + 1, y + 1, w - 2, hh - 2); g.setLineDash([]); g.globalAlpha = 0.55; g.beginPath(); for (var i = -hh; i < w; i += 7) { g.moveTo(x + Math.max(i, 0), y + (i < 0 ? -i : 0)); g.lineTo(x + Math.min(i + hh, w), y + Math.min(hh, w - i)); } g.stroke(); }
    g.restore();
  }
  var draw3D = null, load3D = null;

  function mount(element, options) {
    options = options || {};
    if (!document.getElementById('kz-css')) document.head.appendChild(h('style', { id: 'kz-css', text: CSS }));
    var S = { datasets: (options.datasets || []).slice(), di: 0, view: 'coverage', select: '', mode: options.mode === '2d' ? '2d' : '3d', profileIds: null, engine: EngineJS, an: null, ds: null, missing: [], note: '', cam: { yaw: 0.6, pitch: 0.55, zoom: 1 } };
    var library = {}; Object.keys(options.profiles || {}).forEach(function (k) { library[k] = options.profiles[k]; });
    var registry = options.registry || null, tried = {}, hits = [], loading3D = false;
    if (VIEWS.some(function (v) { return v[0] === options.view; })) S.view = options.view;
    if (options.dataset) S.datasets.forEach(function (d, i) { if (d.data && d.data.meta && d.data.meta.id === options.dataset) S.di = i; });
    if (typeof options.select === 'string') S.select = options.select;
    if (typeof options.profileIds === 'string' && options.profileIds) S.profileIds = options.profileIds.split(',');
    var rootEl = h('div', { class: 'kz' }), pick = h('select', { 'aria-label': 'Dataset', on: { change: function () { S.di = +pick.value; S.select = ''; S.profileIds = null; analyse(); } } });
    var tabs = h('div', { class: 'kz-tabs' }), engineEl = h('span', { class: 'kz-engine', title: 'The engine that computed what is on screen. Click to switch.', on: { click: switchEngine } });
    var stage = h('div', { class: 'kz-stage' }), side = h('div', { class: 'kz-side' }), foot = h('div', { class: 'kz-foot' });
    rootEl.appendChild(h('div', { class: 'kz-head' }, [h('div', { class: 'kz-mark' }, [Keyoza.logo ? h('img', { src: Keyoza.logo, alt: '' }) : null, h('span', {}, [h('b', { text: 'key' }), h('i', { text: 'oza' })])]), pick, tabs,
      h('button', { class: 'kz-btn', title: 'Download what this view shows as CSV', text: 'CSV', on: { click: function () { var r = viewCsv(); if (r) download('keyoza-' + S.ds.meta.id + '-' + S.view + '.csv', csv(r), 'text/csv'); } } }), engineEl]));
    rootEl.appendChild(h('div', { class: 'kz-body' }, [stage, side])); rootEl.appendChild(foot);
    element.innerHTML = ''; element.appendChild(rootEl);
    var wasm = null;
    function fillPick() { pick.innerHTML = ''; S.datasets.forEach(function (d, i) { pick.appendChild(h('option', { value: i, text: d.title || (d.data && d.data.meta && d.data.meta.id) || 'dataset ' + (i + 1) })); }); pick.value = S.di; }
    function switchEngine() { if (S.engine === EngineJS) { if (!wasm) { S.note = 'The WebAssembly engine is not available here; this is the JavaScript engine.'; render(); return; } S.engine = wasm; } else S.engine = EngineJS; analyse(); }
    function state() { if (options.onState && S.ds) options.onState({ dataset: S.ds.meta && S.ds.meta.id, view: S.view, select: S.select, mode: S.mode, profiles: S.profileIds ? S.profileIds.join(',') : '', engine: S.engine.name }); }
    function select(id) { S.select = id || ''; render(); }
    function go(view, id) { S.view = view; if (id !== undefined) S.select = id; render(); }
    function analyse() {
      var raw = S.datasets[S.di] ? S.datasets[S.di].data : null;
      var at = Profiles.attach(raw, library, S.profileIds); S.ds = at.dataset; S.missing = at.missing;
      at.missing.forEach(function (id) { if (tried[id] || !Keyoza.profileLoader) return; tried[id] = true; Keyoza.profileLoader(id, function (p) { if (p && p.id) { library[p.id] = p; analyse(); } }); });
      S.an = S.engine.analyze(S.ds); render();
    }
    function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
    function raw(kind, id) { return byId((S.ds && S.ds[kind]) || [], id); }
    function nameOf(id) { var a = raw('assets', id) || raw('places', id); return a ? a.name || id : id; }
    function useLabel(u) { return nameOf(u.asset) + ' at ' + nameOf(u.place); }
    function link(id, label) { return h('span', { class: 'link', text: label || nameOf(id), on: { click: function (e) { e.stopPropagation(); select(id); } } }); }

    /* ---------- canvas plumbing ---------- */
    function canvas(w, hh, paint, legend) {
      var cv = h('canvas'), dpr = window.devicePixelRatio || 1; cv.width = w * dpr; cv.height = hh * dpr; cv.style.width = w + 'px'; cv.style.height = hh + 'px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr); g.font = '12px system-ui,sans-serif'; g.textBaseline = 'middle'; hits = []; paint(g, w, hh);
      cv.addEventListener('click', function (e) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, found = ''; hits.forEach(function (t) { if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) found = t.id; }); select(found); });
      stage.appendChild(cv); if (legend) stage.appendChild(legend); return cv;
    }
    function hit(x, y, w, hh, id) { hits.push({ x: x, y: y, w: w, h: hh, id: id }); }
    function width() { return Math.max(stage.clientWidth || 900, 640); }
    function legend(items) { return h('div', { class: 'kz-legend' }, items.map(function (i) { return h('span', {}, [chip(i[0]), ' ' + i[1]]); })); }

    /* ---------- Coverage: for every place, which vantage points looked ---------- */
    function ordered() { return S.an.places.slice().sort(function (a, b) { var ra = a.rank < 0 ? 99 : a.rank, rb = b.rank < 0 ? 99 : b.rank; return ra !== rb ? ra - rb : b.score - a.score; }); }
    function viewCoverage() {
      var rows = ordered(), W = width(), L = 290, cw = Math.min(120, Math.max(70, (W - L - 300) / 4)), top = 58, rh = 30;
      canvas(W, top + rows.length * rh + 20, function (g) {
        g.fillStyle = C.dim; g.fillText('Place', 14, 22); g.fillText('most exposed first', 14, 40);
        VANT.forEach(function (v, i) { g.fillStyle = C.ink; g.fillText(Text.VANTAGE[v][0], L + i * cw, 22); g.fillStyle = C.dim; g.fillText(['CBOMs, records', 'code, disk, config', 'key stores, CAs', 'wire, run time'][i], L + i * cw, 40); });
        g.fillStyle = C.dim; g.fillText('Uses', L + 4 * cw + 8, 22); g.fillText('Result', L + 4 * cw + 60, 22);
        rows.forEach(function (p, r) {
          var y = top + r * rh, sel = S.select === p.id;
          if (sel) { g.fillStyle = '#2a2340'; g.fillRect(0, y - 2, W, rh); }
          g.fillStyle = p.state === 'uncovered' ? C.unknown : C.ink; g.fillText(short(p.name, 30), 14, y + 9);
          g.fillStyle = C.dim; g.font = '10px system-ui,sans-serif'; g.fillText((p.ring ? p.ring : 'exposure unknown') + (p.boundary ? ' · ' + p.boundary : ''), 14, y + 22); g.font = '12px system-ui,sans-serif';
          p.coverage.forEach(function (c, i) {
            drawCell(g, L + i * cw, y + 2, cw - 14, rh - 8, c.state);
            if (c.stale) { g.fillStyle = C.bg; g.globalAlpha = 0.55; g.fillRect(L + i * cw, y + 2, cw - 14, rh - 8); g.globalAlpha = 1; g.fillStyle = C.ink; g.font = '10px system-ui,sans-serif'; g.fillText('stale', L + i * cw + 6, y + rh / 2 - 2); g.font = '12px system-ui,sans-serif'; }
          });
          g.fillStyle = C.ink; g.fillText(String(p.uses.length), L + 4 * cw + 8, y + rh / 2 - 2);
          g.fillStyle = p.state === 'uncovered' ? C.unknown : p.state === 'inventoried' ? C.ink : p.state === 'empty' ? C.yes : C.dim; g.fillText(Text.PLACE_STATE[p.state][0], L + 4 * cw + 60, y + rh / 2 - 2);
          hit(0, y - 2, W, rh, p.id);
        });
      }, legend([['full', Text.COVERAGE.full[0] + ': silence means absence'], ['partial', Text.COVERAGE.partial[0]], ['none', Text.COVERAGE.none[0] + ': nothing is known']]));
    }

    /* ---------- Rings: exposure outside in, what is known at each place ---------- */
    function scene() {
      var ranks = []; (S.ds.rings || []).forEach(function (r) { if (ranks.indexOf(r.rank) < 0) ranks.push(r.rank); }); ranks.sort(function (a, b) { return a - b; });
      var hasUnknown = S.an.places.some(function (p) { return p.rank < 0; }), n = ranks.length + (hasUnknown ? 1 : 0) || 1, levels = [];
      if (hasUnknown) levels.push({ rank: -1, r: 1, name: 'Exposure unknown' });
      var band = 0.76 / n;
      ranks.forEach(function (rk, i) { var names = (S.ds.rings || []).filter(function (r) { return r.rank === rk; }).map(function (r) { return r.name || r.id; }); levels.push({ rank: rk, r: 1 - (i + (hasUnknown ? 1 : 0)) * band, name: names.join(' / ') }); });
      var nodes = [];
      levels.forEach(function (l, li) {
        var here = S.an.places.filter(function (p) { return p.rank === l.rank; }), mid = l.r - band / 2;
        here.forEach(function (p, i) {
          var a = (i + 0.5) / here.length * Math.PI * 2 + li * 0.7, blocks = p.uses.map(function (id) { return byId(S.an.uses, id); }).sort(function (x, y) { return y.score - x.score; })
            .map(function (u) { return { id: u.id, color: u.kind !== 'inventoried' ? kindColor(u.kind) : statusColor(u.verdict.status === 'unlisted' ? 'acceptable' : u.verdict.status), hollow: u.kind === 'unconfirmed' }; });
          nodes.push({ id: p.id, name: p.name, state: p.state, x: Math.cos(a) * mid, z: Math.sin(a) * mid, blocks: blocks, sel: S.select === p.id || p.uses.indexOf(S.select) >= 0 });
        });
      });
      return { levels: levels, nodes: nodes, n: n, band: band };
    }
    function viewRings() {
      var sc = scene(), W = width(), H = Math.max(480, Math.min(760, (stage.clientHeight || 600) - 96));
      var bar = h('div', { class: 'kz-legend' }, [h('button', { class: 'kz-btn' + (S.mode === '3d' ? ' on' : ''), text: '3D', on: { click: function () { S.mode = '3d'; render(); } } }), h('button', { class: 'kz-btn' + (S.mode === '2d' ? ' on' : ''), text: '2D', on: { click: function () { S.mode = '2d'; render(); } } }),
        h('span', { text: S.mode === '3d' ? 'One meaning: the ring is exposure, height is how much cryptography is known at the place. A wire frame is a place nobody looked at. Drag to turn.' : 'The same picture flat: the ring is exposure, the dots are uses, a dashed circle is a place nobody looked at.' })]);
      stage.appendChild(bar);
      /* the module is fetched once; anything that redraws while it is on its way waits for it instead of settling for 2D */
      if (S.mode === '3d' && !draw3D) {
        if (load3D && !tried['3d']) { tried['3d'] = true; loading3D = true; load3D(function (ok) { loading3D = false; if (!ok) { S.mode = '2d'; S.note = 'The 3D module did not load; showing the 2D form.'; } render(); }); }
        if (loading3D) { stage.appendChild(h('div', { class: 'kz-doc dim', text: 'Loading the 3D module…' })); return; }
        S.mode = '2d';
      }
      var cv = canvas(W, H, function (g) {
        if (S.mode === '3d') { draw3D(g, sc, { w: W, h: H, yaw: S.cam.yaw, pitch: S.cam.pitch, zoom: S.cam.zoom }, { C: C, hit: hit, short: short }); return; }
        var cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 30;
        sc.levels.forEach(function (l, i) { g.beginPath(); g.arc(cx, cy, l.r * R, 0, Math.PI * 2); g.fillStyle = i % 2 ? '#171411' : '#1d1a16'; g.fill(); g.strokeStyle = C.line; g.stroke(); g.fillStyle = C.dim; g.textAlign = 'center'; g.fillText(l.name, cx, cy + l.r * R - 11); });
        g.beginPath(); g.arc(cx, cy, 0.24 * R - 2, 0, Math.PI * 2); g.fillStyle = C.bg; g.fill(); g.strokeStyle = C.line; g.stroke();
        g.textAlign = 'left';
        var boxes = [];
        sc.nodes.forEach(function (nd) {
          var x = cx + nd.x * R, y = cy + nd.z * R, rad = 9 + Math.min(nd.blocks.length, 6) * 2;
          if (nd.state === 'uncovered' || nd.state === 'partial') { g.setLineDash([4, 3]); g.strokeStyle = C.unknown; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); if (nd.state === 'uncovered') { g.fillStyle = C.unknown; g.textAlign = 'center'; g.fillText('?', x, y); g.textAlign = 'left'; } }
          else if (nd.state === 'empty') { g.strokeStyle = C.yes; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.stroke(); }
          else { g.fillStyle = '#2a2622'; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); nd.blocks.forEach(function (b, i) { var a = i / nd.blocks.length * Math.PI * 2 - Math.PI / 2, bx = x + Math.cos(a) * (rad - 6) * (nd.blocks.length > 1 ? 1 : 0), by = y + Math.sin(a) * (rad - 6) * (nd.blocks.length > 1 ? 1 : 0);
            g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); if (b.hollow) { g.strokeStyle = b.color; g.lineWidth = 1.5; g.stroke(); } else { g.fillStyle = b.color; g.fill(); } }); }
          if (nd.sel) { g.strokeStyle = C.accent; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad + 4, 0, Math.PI * 2); g.stroke(); }
          /* labels run outwards from the centre, so two rings' labels do not meet in the middle */
          g.lineWidth = 1; g.fillStyle = nd.state === 'uncovered' ? C.unknown : C.ink; var text = short(nd.name, 26), tw = g.measureText(text).width, lx = nd.x < 0 ? x - rad - 6 - tw : x + rad + 6, ly = y + (nd.z < 0 ? -9 : 9), step = nd.z < 0 ? -14 : 14, tries = 0;
          /* a label that would land on one already drawn moves along until it is clear */
          while (tries++ < 8 && boxes.some(function (bx) { return lx < bx.x + bx.w + 4 && lx + tw + 4 > bx.x && Math.abs(ly - bx.y) < 13; })) ly += step;
          boxes.push({ x: lx, y: ly, w: tw }); g.fillText(text, lx, ly); hit(x - rad - 2, y - rad - 2, rad * 2 + 4, rad * 2 + 4, nd.id);
        });
      }, legend([['disallowed', 'a use with a gap, or disallowed'], ['weak', 'unconfirmed, deprecated or legacy'], ['yes', 'inventoried and acceptable'], ['partial', 'a place nobody looked at']]));
      if (S.mode === '3d') { var drag = null; cv.addEventListener('mousedown', function (e) { drag = { x: e.clientX, y: e.clientY, yaw: S.cam.yaw, pitch: S.cam.pitch, moved: false }; });
        window.addEventListener('mousemove', function (e) { if (!drag || !cv.isConnected) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) < 4) return; drag.moved = true; S.cam.yaw = drag.yaw + dx / 200; S.cam.pitch = Math.max(0.15, Math.min(1.35, drag.pitch + dy / 250));
          var g = cv.getContext('2d'); g.clearRect(0, 0, W, H); hits = []; draw3D(g, sc, { w: W, h: H, yaw: S.cam.yaw, pitch: S.cam.pitch, zoom: S.cam.zoom }, { C: C, hit: hit, short: short }); });
        window.addEventListener('mouseup', function () { drag = null; }); }
    }

    /* ---------- Dependence: what rests on what, and what falls with it ---------- */
    function viewDependence() {
      var cols = [['Places', S.an.places.filter(function (p) { return p.uses.length; }).map(function (p) { return p.id; })]];
      [['protocol', 'Protocols'], ['certificate', 'Certificates'], ['key', 'Keys'], ['algorithm', 'Algorithms']].forEach(function (t) { cols.push([t[1], S.an.assets.filter(function (a) { return a.type === t[0]; }).map(function (a) { return a.id; })]); });
      var W = Math.max(width(), 900), rows = Math.max.apply(null, cols.map(function (c) { return c[1].length; })), rh = 24, top = 44, H = top + rows * rh + 30, pos = {}, cw = (W - 40) / cols.length;
      cols.forEach(function (c, ci) { var off = (rows - c[1].length) * rh / 2; c[1].forEach(function (id, i) { pos[id] = { x: 20 + ci * cw, y: top + off + i * rh + rh / 2, col: ci }; }); });
      var falls = {}, rests = {}, sel = S.select, a = byId(S.an.assets, sel), u = byId(S.an.uses, sel), p = byId(S.an.places, sel);
      if (a) { a.falls.assets.concat(a.falls.places).forEach(function (id) { falls[id] = true; }); a.dependsOn.forEach(function (id) { rests[id] = true; }); }
      if (u) { u.reach.forEach(function (id) { rests[id] = true; }); falls[u.place] = true; }
      if (p) p.uses.forEach(function (id) { byId(S.an.uses, id).reach.forEach(function (x) { rests[x] = true; }); });
      var any = !!(a || u || p), edges = [];
      S.an.uses.forEach(function (x) { [x.asset].concat(x.with).forEach(function (r) { edges.push([x.place, r]); }); });
      (S.ds.assets || []).forEach(function (x) { var d = []; if (x.type === 'protocol') { (x.suites || []).forEach(function (s) { (s.algorithms || []).forEach(function (y) { if (d.indexOf(y) < 0) d.push(y); }); }); (x.algorithms || []).forEach(function (y) { if (d.indexOf(y) < 0) d.push(y); }); }
        if (x.type === 'certificate') [x.signatureAlgorithm, x.subjectKey, x.issuerCert].forEach(function (y) { if (y) d.push(y); }); if (x.type === 'key') [x.algorithm, x.securedBy].forEach(function (y) { if (y) d.push(y); }); d.forEach(function (y) { edges.push([x.id, y]); }); });
      function lit(id) { return id === sel || falls[id] || rests[id]; }
      canvas(W, H, function (g) {
        cols.forEach(function (c, ci) { g.fillStyle = C.dim; g.fillText(c[0], 20 + ci * cw, 18); });
        edges.forEach(function (e) {
          var s = pos[e[0]], t = pos[e[1]]; if (!s || !t) return;
          var on = any && lit(e[0]) && lit(e[1]), up = on && (falls[e[0]] || e[0] === sel) && (falls[e[1]] || e[1] === sel);
          g.strokeStyle = on ? (up ? C.falls : C.rests) : C.line; g.globalAlpha = any && !on ? 0.25 : on ? 0.95 : 0.6; g.lineWidth = on ? 1.8 : 1;
          var x1 = s.x + cw - 34, x2 = t.x - 6; g.beginPath();
          if (s.col === t.col) { g.moveTo(s.x - 6, s.y); g.bezierCurveTo(s.x - 26, s.y, t.x - 26, t.y, t.x - 6, t.y); } else if (t.col < s.col) { g.moveTo(s.x - 6, s.y); g.bezierCurveTo(s.x - 40, s.y, t.x + cw, t.y, t.x + cw - 34, t.y); } else { g.moveTo(x1, s.y); g.bezierCurveTo(x1 + 30, s.y, x2 - 30, t.y, x2, t.y); }
          g.stroke(); g.globalAlpha = 1;
        });
        Object.keys(pos).forEach(function (id) {
          var q = pos[id], o = byId(S.an.assets, id), pl = byId(S.an.places, id), col = C.dim, hollow = false;
          if (pl) col = pl.score > 0 ? C.no : C.yes;
          else if (o.type === 'algorithm' || o.type === 'protocol') { var w = 'unlisted'; o.verdicts.forEach(function (v) { if (['unlisted', 'acceptable', 'deprecated', 'legacy', 'disallowed'].indexOf(v.status) > ['unlisted', 'acceptable', 'deprecated', 'legacy', 'disallowed'].indexOf(w)) w = v.status; }); col = statusColor(w); hollow = w === 'unlisted'; }
          else { col = o.managed.state === 'yes' ? C.yes : o.managed.state === 'no' ? C.no : C.unknown; hollow = o.managed.state === 'unknown' || o.managed.state === 'disputed'; }
          g.globalAlpha = any && !lit(id) ? 0.3 : 1;
          if (id === sel) { g.fillStyle = '#2a2340'; g.fillRect(q.x - 10, q.y - 11, cw - 22, 22); }
          g.beginPath(); g.arc(q.x, q.y, 5, 0, Math.PI * 2); if (hollow) { g.setLineDash([2, 2]); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); } else { g.fillStyle = col; g.fill(); }
          g.fillStyle = falls[id] ? C.falls : rests[id] ? C.rests : C.ink; g.fillText(short(nameOf(id), Math.floor((cw - 50) / 6.4)), q.x + 10, q.y); g.globalAlpha = 1; hit(q.x - 10, q.y - 11, cw - 22, 22, id);
        });
      }, h('div', { class: 'kz-legend' }, [h('span', { style: 'color:' + C.falls, text: '■ falls with the selection' }), h('span', { style: 'color:' + C.rests, text: '■ what the selection rests on' }), h('span', { text: 'Select an algorithm, key or issuer to see what falls if it falls.' })]));
    }

    /* ---------- Lifecycle: what expires or is retired next ---------- */
    function viewLifecycle() {
      var asOf = EngineJS.stamp(S.an.asOf), DAY = 86400, t0 = asOf - 400 * DAY, t1 = asOf + 3700 * DAY, W = Math.max(width(), 900), L = 190, lanes = [];
      var certs = S.an.timeline.filter(function (e) { return e.what === 'certificateExpires'; }), keys = S.an.timeline.filter(function (e) { return e.what === 'keyExpires'; });
      lanes.push(['Certificates', certs.map(function (e) { return { e: e, label: nameOf(e.subject), id: e.subject }; })]); lanes.push(['Keys', keys.map(function (e) { return { e: e, label: nameOf(e.subject), id: e.subject }; })]);
      S.an.profiles.forEach(function (p) { var groups = {}; S.an.timeline.forEach(function (e) { if (e.what !== 'retires' || e.profile !== p.id) return; var k = e.on + e.status; if (!groups[k]) groups[k] = { e: e, ids: [] }; groups[k].ids.push(e.subject); });
        lanes.push([p.name, Object.keys(groups).sort().map(function (k) { var gq = groups[k]; return { e: gq.e, label: gq.e.status + ': ' + gq.ids.length + (gq.ids.length === 1 ? ' asset' : ' assets') + ' (' + short(gq.ids.map(nameOf).join(', '), 50) + ')', id: gq.ids[0] }; })]); });
      var rh = 18, y = 50, H = 70; lanes.forEach(function (l) { H += Math.max(l[1].length, 1) * rh + 14; });
      function X(t) { return L + Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) * (W - L - 260); }
      canvas(W, H, function (g) {
        var xa = X(asOf), xh = X(asOf + S.an.summary.horizonDays * DAY);
        g.fillStyle = '#1f1a26'; g.fillRect(xa, 30, xh - xa, H - 40); g.fillStyle = C.dim; g.fillText('next ' + S.an.summary.horizonDays + ' days', xa + 6, 38);
        for (var yv = +S.an.asOf.slice(0, 4) - 1; yv <= +S.an.asOf.slice(0, 4) + 10; yv++) { var xt = X(EngineJS.stamp(yv + '-01-01T00:00:00Z')); if (xt <= L) continue; g.strokeStyle = C.line; g.beginPath(); g.moveTo(xt, 26); g.lineTo(xt, H - 10); g.stroke(); g.fillStyle = C.dim; g.fillText(String(yv), xt + 3, 16); }
        g.strokeStyle = C.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(xa, 24); g.lineTo(xa, H - 10); g.stroke(); g.lineWidth = 1; g.fillStyle = C.accent; g.textAlign = 'right'; g.fillText('as of ' + day(S.an.asOf), xa - 6, 38); g.textAlign = 'left';
        lanes.forEach(function (l) {
          g.fillStyle = C.ink; g.fillText(short(l[0], 26), 12, y + rh / 2);
          if (!l[1].length) { g.fillStyle = C.dim; g.fillText('nothing dated', L, y + rh / 2); }
          l[1].forEach(function (it, i) {
            var t = EngineJS.stamp(it.e.on), x = X(t), yy = y + i * rh + rh / 2, past = it.e.days < 0, soon = !past && it.e.days <= S.an.summary.horizonDays, col = it.e.what === 'retires' ? statusColor(it.e.status) : past ? C.no : soon ? C.unknown : C.yes;
            if (S.select === it.id) { g.fillStyle = '#2a2340'; g.fillRect(L - 4, yy - rh / 2, W - L, rh); }
            g.fillStyle = col; if (it.e.what === 'retires') { g.fillRect(x - 5, yy - 5, 10, 10); } else { g.beginPath(); g.moveTo(x, yy - 6); g.lineTo(x + 6, yy); g.lineTo(x, yy + 6); g.lineTo(x - 6, yy); g.closePath(); g.fill(); }
            var label = short(it.label, 60) + '  ' + day(it.e.on) + ', ' + Text.days(it.e.days) + (t < t0 || t > t1 ? ' (off the scale)' : ''), flip = x + 14 + g.measureText(label).width > W - 8;
            g.fillStyle = past ? C.no : C.ink; g.textAlign = flip ? 'right' : 'left'; g.fillText(label, flip ? x - 12 : x + 12, yy); g.textAlign = 'left'; hit(L - 4, yy - rh / 2, W - L, rh, it.id);
          });
          y += Math.max(l[1].length, 1) * rh + 14; g.strokeStyle = C.line; g.beginPath(); g.moveTo(8, y - 7); g.lineTo(W - 8, y - 7); g.stroke();
        });
      }, h('div', { class: 'kz-legend' }, [h('span', { style: 'color:' + C.no, text: '◆ expired' }), h('span', { style: 'color:' + C.unknown, text: '◆ expires inside the horizon' }), h('span', { style: 'color:' + C.yes, text: '◆ expires later' }), h('span', { text: '■ the date a profile changes its verdict' })]));
    }

    /* ---------- the views that are documents ---------- */
    function states(u) { return h('span', { style: 'white-space:nowrap' }, USE_STATES.map(function (s) { return chip(u.states[s].state, Text.USE_STATE[s][0] + ': ' + Text.stateSentence(u.states[s])); })); }
    function chain(u) { return h('span', { style: 'white-space:nowrap' }, u.chain.map(function (c) { return chip(c.state, Text.cellSentence(c)); })); }
    function verdictCell(u) { return h('span', {}, [chip(u.verdict.status, Text.STATUS[u.verdict.status][1]), ' ' + Text.STATUS[u.verdict.status][0] + (u.verdict.outlived ? ' → ' + Text.STATUS[u.verdict.atEnd][0] : '')]); }
    function viewFindings() {
      var d = h('div', { class: 'kz-doc' }, [h('h3', { text: 'Findings, most serious first' }), h('p', { class: 'dim', text: 'Ranked by where the chain is weakest, what the loaded profiles say now and at the end of the protection period, whether it is in use, how exposed the place is, and how long it must hold. A place nobody looked at scores nothing and is listed all the same.' })]);
      if (!S.an.findings.length) d.appendChild(h('p', { text: 'No findings in this dataset.' }));
      S.an.findings.forEach(function (f) {
        var u = f.on === 'use' ? byId(S.an.uses, f.subject) : null, p = f.on === 'place' ? byId(S.an.places, f.subject) : null;
        d.appendChild(h('div', { class: 'kz-gap', style: 'border-left-color:' + (u && u.kind === 'inventoried' ? statusColor(u.verdict.status === 'acceptable' ? u.verdict.atEnd : u.verdict.status) : kindColor(f.kind)) + (S.select === f.subject ? ';border-color:' + C.accent : ''), on: { click: function () { select(f.subject); } } }, [
          h('span', { class: 'kz-score', text: f.on === 'use' ? 'score ' + f.score : 'gap in the dataset' }), h('b', { text: u ? useLabel(u) : p.name }), h('div', {}, [h('span', { class: 'kz-tag', text: Text.KIND[f.kind][0] }), u && u.verdict.status !== 'acceptable' && u.verdict.status !== 'unlisted' ? h('span', { class: 'kz-tag', text: Text.STATUS[u.verdict.status][0] + ' · ' + u.verdict.profile }) : null,
            u && u.verdict.outlived ? h('span', { class: 'kz-tag', text: 'must hold ' + u.protectYears + ' years: ' + Text.STATUS[u.verdict.atEnd][0].toLowerCase() + ' by then' }) : null, u && u.exposure.ring ? h('span', { class: 'kz-tag', text: u.exposure.ring }) : null]),
          h('div', { class: 'dim', text: u ? (u.kind === 'inventoried' ? 'Inventoried. ' + Text.STATUS[u.verdict.status === 'acceptable' ? u.verdict.atEnd : u.verdict.status][1] : Text.REASON[u.reason] || Text.KIND[u.kind][1]) : Text.PLACE_STATE.uncovered[1] })]));
      });
      stage.appendChild(d);
    }
    function viewChains() {
      var t = h('table', {}, [h('tr', {}, ['Place', 'Cryptography', 'Declared · present · enabled · observed', 'Protocol · suite · algorithms · keys · certificate · issuer · key location', 'Kind', 'Profiles say', 'Score'].map(function (x) { return h('th', { text: x }); }))]);
      S.an.uses.slice().sort(function (a, b) { return b.score - a.score; }).forEach(function (u) {
        t.appendChild(h('tr', { class: 'pick' + (S.select === u.id ? ' sel' : ''), on: { click: function () { select(u.id); } } }, [h('td', { text: nameOf(u.place) }), h('td', {}, [nameOf(u.asset), u.purpose ? h('div', { class: 'dim', text: u.purpose + (u.protects ? ': ' + u.protects : '') }) : null]), h('td', {}, states(u)), h('td', {}, chain(u)),
          h('td', {}, [h('span', { style: 'color:' + kindColor(u.kind), text: Text.KIND[u.kind][0] }), u.reason ? h('div', { class: 'dim', text: short(Text.REASON[u.reason], 70) }) : null]), h('td', {}, verdictCell(u)), h('td', { text: String(u.score) })]));
      });
      stage.appendChild(h('div', { class: 'kz-doc', style: 'max-width:none' }, [h('h3', { text: 'Every use of cryptography, and its chain' }), h('p', { class: 'dim', text: 'A use is an asset in a place for a purpose. Four states are kept apart, and the chain of dependence is read left to right: the first link that is weak or unknown is the finding.' }), t]));
      stage.appendChild(legend([['yes', 'yes / known and sound'], ['weak', 'known and weak'], ['no', 'no, with proof'], ['unknown', 'no feed could tell us'], ['disputed', 'sources disagree'], ['na', 'does not apply']]));
    }
    function viewProfiles() {
      var all = (S.ds.meta.profiles || []).slice(); S.an.profiles.forEach(function (p) { if (all.indexOf(p.id) < 0) all.push(p.id); }); Object.keys(library).forEach(function (id) { if (all.indexOf(id) < 0) all.push(id); });
      var active = S.an.profiles.map(function (p) { return p.id; });
      var d = h('div', { class: 'kz-doc', style: 'max-width:none' }, [h('h3', { text: 'What the loaded profiles say' }), h('p', { class: 'dim', text: 'Keyoza holds no opinion on any algorithm. A verdict is a rule in a named, dated profile, loaded as data. Unlisted means no loaded profile speaks about it, which is not approval. Rows where profiles disagree are marked.' })]);
      var bar = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0' }, all.map(function (id) { var on = active.indexOf(id) >= 0; return h('button', { class: 'kz-btn' + (on ? ' on' : ''), text: (library[id] && library[id].name) || id, title: on ? 'Loaded. Click to leave it out.' : 'Not loaded. Click to load it.', on: { click: function () { var next = active.filter(function (x) { return x !== id; }); if (!on) next.push(id); S.profileIds = next; tried = {}; analyse(); } } }); }));
      d.appendChild(bar);
      if (S.missing.length) d.appendChild(h('p', { class: 'kz-note', text: 'Asked for and not loaded: ' + S.missing.join(', ') + '. Nothing is judged by a profile that is not loaded.' }));
      var meta = h('table', {}, [h('tr', {}, ['Profile', 'Version', 'Published', 'Rules', 'Checked', 'Against'].map(function (x) { return h('th', { text: x }); }))]);
      S.an.profiles.forEach(function (p) { var full = byId(S.ds.profiles, p.id) || {}; meta.appendChild(h('tr', {}, [h('td', {}, [h('b', { text: p.name }), full.note ? h('div', { class: full.note.indexOf('NOT CHECKED') === 0 ? 'kz-note' : 'dim', text: full.note }) : null]), h('td', { text: p.version }), h('td', { text: p.published }), h('td', { text: String(p.rules) }), h('td', { text: p.checkedAt }), h('td', {}, p.checkedAgainst ? h('a', { href: p.checkedAgainst, target: '_blank', rel: 'noopener', text: 'source' }) : null)])); });
      d.appendChild(meta);
      var t = h('table', { style: 'margin-top:14px' }, [h('tr', {}, [h('th', { text: 'Algorithm or protocol' }), h('th', { text: 'Used in' })].concat(S.an.profiles.map(function (p) { return h('th', { text: p.name }); })).concat([h('th', { text: 'Next change' })]))]);
      S.an.assets.filter(function (a) { return a.type === 'algorithm' || a.type === 'protocol'; }).forEach(function (a) {
        var next = null; a.verdicts.forEach(function (v) { if (v.next && (!next || v.next.on < next.on)) next = { on: v.next.on, status: v.next.status, profile: v.profile }; });
        t.appendChild(h('tr', { class: 'pick' + (S.select === a.id ? ' sel' : ''), on: { click: function () { select(a.id); } } }, [h('td', {}, [a.name, a.disagree ? h('span', { class: 'kz-tag', style: 'margin-left:6px;color:' + C.disputed + ';border-color:' + C.disputed, text: 'profiles disagree' }) : null]), h('td', { text: a.uses.length + (a.uses.length === 1 ? ' use' : ' uses') })]
          .concat(a.verdicts.map(function (v) { return h('td', { title: v.term + (v.source ? ' (' + v.source + ')' : '') }, [chip(v.status), ' ' + Text.STATUS[v.status][0]]); })).concat([h('td', { class: 'dim', text: next ? day(next.on) + ': ' + next.status + ' (' + next.profile + ')' : '' })])));
      });
      d.appendChild(t); stage.appendChild(d);
    }
    function viewSources() {
      var d = h('div', { class: 'kz-doc', style: 'max-width:none' }, [h('h3', { text: 'Sources, disagreements and exports' })]);
      var file = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', on: { change: function () { var f = file.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { openText(String(rd.result), f.name); }; rd.readAsText(f); } } });
      var out = function () { return CycloneDX.write(S.ds, S.an); };
      d.appendChild(h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0' }, [file,
        h('button', { class: 'kz-btn', text: 'Open a dataset or a CycloneDX CBOM…', on: { click: function () { file.click(); } } }),
        h('button', { class: 'kz-btn', text: 'Merged CBOM (CycloneDX ' + CycloneDX.specVersion + ')', on: { click: function () { download('keyoza-' + S.ds.meta.id + '.cdx.json', JSON.stringify(out().bom, null, 1), 'application/json'); } } }),
        h('button', { class: 'kz-btn', text: 'Sidecar: provenance, coverage, disagreement', on: { click: function () { download('keyoza-' + S.ds.meta.id + '.sidecar.json', JSON.stringify(out().sidecar, null, 1), 'application/json'); } } }),
        h('button', { class: 'kz-btn', text: 'Provenance CSV', on: { click: function () { download('keyoza-' + S.ds.meta.id + '-provenance.csv', csv(claimRows()), 'text/csv'); } } }),
        h('button', { class: 'kz-btn', text: 'Evidence gaps for Tempora', on: { click: function () { download('keyoza-' + S.ds.meta.id + '-gaps.json', JSON.stringify(gaps(), null, 1), 'application/json'); } } })]));
      if (S.note) d.appendChild(h('p', { class: 'kz-note', text: S.note }));
      d.appendChild(h('h4', { text: 'Feeds: who looked where, when, and how completely' }));
      var t = h('table', {}, [h('tr', {}, ['Feed', 'Vantage', 'Class', 'Looks', 'Claims'].map(function (x) { return h('th', { text: x }); }))]);
      (S.ds.feeds || []).forEach(function (f) { var n = (S.ds.claims || []).filter(function (c) { return c.feed === f.id; }).length;
        t.appendChild(h('tr', {}, [h('td', {}, [h('b', { text: f.name || f.id }), h('div', { class: 'dim', text: f.id })]), h('td', { text: Text.VANTAGE[f.vantage][0] }), h('td', { text: f.class }), h('td', {}, (f.looks || []).map(function (l) { return h('div', {}, [chip(l.aggregate === 'complete' ? 'full' : 'partial'), ' ' + l.aggregate + ', ' + day(l.at) + ', ' + (l.scope.all ? 'everything' : (l.scope.boundaries || []).concat(l.scope.places || []).join(', ')) + (l.types ? ' (' + l.types.join(', ') + ' only)' : '') + (l.states ? ' [' + l.states.join(', ') + ']' : '')]); })), h('td', { text: String(n) })])); });
      d.appendChild(t);
      d.appendChild(h('h4', { text: 'Where sources disagree' }));
      if (!S.an.disagreements.length) d.appendChild(h('p', { class: 'dim', text: 'No two sources contradict each other in this dataset.' }));
      S.an.disagreements.forEach(function (x) { d.appendChild(h('div', { class: 'kz-gap', style: 'border-left-color:' + C.disputed, on: { click: function () { select(x.subject); } } }, [h('b', { text: (byId(S.an.uses, x.subject) ? useLabel(byId(S.an.uses, x.subject)) : nameOf(x.subject)) + ': ' + x.attribute }), h('div', { class: 'dim', text: (x.attribute === 'owner' ? 'named differently by ' + x.yes.join(', ') : 'yes: ' + x.yes.join(', ') + ' · no: ' + x.no.join(', ')) + (x.adjudicated ? ' · a person has ruled' : ' · nobody has ruled') })])); });
      stage.appendChild(d);
    }
    function claimRows() { var rows = [['subject', 'attribute', 'value', 'feed', 'vantage', 'observedAt', 'evidence']]; (S.ds.claims || []).forEach(function (c) { var f = raw('feeds', c.feed); rows.push([c.subject, c.attribute, c.value, c.feed, f ? f.vantage : '', c.observedAt, c.evidence === undefined ? '' : JSON.stringify(c.evidence)]); }); return rows; }
    /* places and vantage points nobody covered, in the shape of Tempora's gaps records; t0 and t1 are for the case to fill */
    function gaps() { var out = []; S.an.places.forEach(function (p) { p.coverage.forEach(function (c) { if (c.state === 'full') return; out.push({ source: 'keyoza:' + c.vantage, entity: p.ref || p.id, reason: c.state === 'none' ? 'No ' + c.vantage + ' feed covers this place' : 'The ' + c.vantage + ' look here does not claim to be complete', cause: c.state === 'none' ? 'not-collected' : 'incomplete', t0: '', t1: '' }); }); }); return out; }
    function viewCsv() {
      if (!S.an || !S.an.ok) return null;
      var v = S.view, rows;
      if (v === 'coverage' || v === 'rings') { rows = [['place', 'name', 'ring', 'boundary', 'state', 'uses'].concat(VANT.map(function (x) { return x; })).concat(VANT.map(function (x) { return x + '_at'; }))]; ordered().forEach(function (p) { rows.push([p.id, p.name, p.ring, p.boundary, p.state, p.uses.length].concat(p.coverage.map(function (c) { return c.state + (c.stale ? ' (stale)' : ''); })).concat(p.coverage.map(function (c) { return c.at; }))); }); return rows; }
      if (v === 'findings' || v === 'chains') { rows = [['use', 'place', 'asset', 'purpose', 'protects', 'protectYears', 'kind', 'reason', 'about'].concat(USE_STATES).concat(LINKS).concat(['verdict', 'profile', 'rule', 'atEnd', 'nextChange', 'ring', 'score'])];
        S.an.uses.slice().sort(function (a, b) { return b.score - a.score; }).forEach(function (u) { rows.push([u.id, u.place, u.asset, u.purpose, u.protects, u.protectYears, u.kind, u.reason, u.about].concat(USE_STATES.map(function (s) { return u.states[s].state; })).concat(u.chain.map(function (c) { return c.state + (c.reason ? ':' + c.reason : ''); })).concat([u.verdict.status, u.verdict.profile, u.verdict.rule, u.verdict.atEnd, u.verdict.next ? u.verdict.next.on + ' ' + u.verdict.next.status : '', u.exposure.ring, u.score])); }); return rows; }
      if (v === 'dependence') { rows = [['asset', 'type', 'name', 'dependsOn', 'fallsAssets', 'fallsUses', 'fallsPlaces']]; S.an.assets.forEach(function (a) { rows.push([a.id, a.type, a.name, a.dependsOn.join(' '), a.falls.assets.join(' '), a.falls.uses.join(' '), a.falls.places.join(' ')]); }); return rows; }
      if (v === 'lifecycle') { rows = [['on', 'days', 'what', 'subject', 'profile', 'status', 'rule']]; S.an.timeline.forEach(function (e) { rows.push([e.on, e.days, e.what, e.subject, e.profile, e.status, e.rule]); }); return rows; }
      if (v === 'profiles') { rows = [['asset', 'type', 'name', 'uses', 'disagree'].concat(S.an.profiles.map(function (p) { return p.id; }))]; S.an.assets.forEach(function (a) { if (a.type === 'algorithm' || a.type === 'protocol') rows.push([a.id, a.type, a.name, a.uses.length, a.disagree].concat(a.verdicts.map(function (x) { return x.status; }))); }); return rows; }
      return claimRows();
    }
    function openText(text, name) {
      var data; try { data = JSON.parse(text); } catch (e) { S.note = name + ' is not JSON.'; render(); return; }
      if (CycloneDX.isBom(data)) { var r = CycloneDX.read([{ bom: data, feed: { name: name } }], { id: name.replace(/\.[^.]*$/, ''), title: name, profiles: Object.keys(library) }); data = r.dataset;
        S.note = 'Read ' + name + ' as CycloneDX ' + String(r.dataset.carried.cyclonedx[0] ? r.dataset.carried.cyclonedx[0].bom.specVersion : '') + ': ' + r.report.assets + ' assets, ' + r.report.uses + ' uses. ' + (r.report.stripped.length ? r.report.stripped.length + ' secret value(s) were dropped and not kept: ' + r.report.stripped.map(function (s) { return s.path; }).join(', ') + '. ' : 'No secret values were present. ') + (r.report.notes.length ? r.report.notes.length + ' note(s): ' + r.report.notes.slice(0, 4).map(function (n) { return n.path + ' ' + n.message; }).join('; ') : ''); }
      else S.note = 'Opened ' + name + '.';
      S.datasets.push({ title: (data && data.meta && data.meta.title) || name, data: data }); S.di = S.datasets.length - 1; S.select = ''; S.profileIds = null; fillPick(); analyse();
    }

    /* ---------- the side panel: one subject, everything that was said about it ---------- */
    function kv(rows) { var t = h('table'); rows.forEach(function (r) { if (r[1] === undefined || r[1] === '' || r[1] === null) return; t.appendChild(h('tr', {}, [h('td', { class: 'dim', style: 'white-space:nowrap', text: r[0] }), h('td', {}, typeof r[1] === 'object' ? r[1] : String(r[1]))])); }); return t; }
    function resolved(label, r) { return [label, h('span', {}, [chip(r.state), ' ' + Text.stateSentence(r) + (r.value ? ': ' + r.value : ''), h('div', { class: 'dim', text: (r.yes.length ? 'says yes: ' + r.yes.join(', ') : '') + (r.no.length ? (r.yes.length ? ' · ' : '') + 'says no: ' + r.no.join(', ') : '') + (r.looked.length ? ' (by a complete look that did not list it: ' + r.looked.join(', ') + ')' : '') })])]; }
    function pivots(on, ref) { var out = []; if (!ref) return out; (S.ds.meta.pivots || []).forEach(function (p) { if (p.on === on && typeof p.template === 'string') out.push(h('div', {}, h('a', { href: p.template.replace('{ref}', encodeURIComponent(ref)), target: '_blank', rel: 'noopener', text: p.label || p.family }))); }); return out; }
    function provenance(id) {
      var pr = S.engine.provenance(S.ds, id), box = h('div'); if (!pr.ok) return box;
      box.appendChild(h('h4', { text: 'Who said what, and when' }));
      if (!pr.claims.length && !pr.looks.length) box.appendChild(h('p', { class: 'kz-note', text: 'Nothing. No feed has said anything about this, and none looked.' }));
      pr.claims.forEach(function (c) { var f = raw('feeds', c.claim.feed); box.appendChild(h('div', { style: 'margin:4px 0' }, [h('b', { text: (f && f.name) || c.claim.feed }), h('span', { class: 'dim', text: ' · ' + day(c.claim.observedAt) }), h('div', {}, [c.claim.subject !== id ? h('span', { class: 'dim', text: c.claim.subject + ': ' }) : null, c.claim.attribute + ' = ' + String(c.claim.value)]), c.claim.evidence !== undefined ? h('code', { text: JSON.stringify(c.claim.evidence) }) : null])); });
      pr.adjudications.forEach(function (j) { box.appendChild(h('div', { style: 'margin:4px 0' }, [h('b', { text: j.adjudication.author + ' ruled' }), h('span', { class: 'dim', text: ' · ' + day(j.adjudication.decidedAt) }), h('div', { text: j.adjudication.attribute + ' = ' + String(j.adjudication.value) + (j.adjudication.note ? '. ' + j.adjudication.note : '') })])); });
      if (pr.looks.length) { box.appendChild(h('h4', { text: 'Who looked here' })); pr.looks.forEach(function (l) { var f = raw('feeds', l.feed); box.appendChild(h('div', {}, [chip(l.look.aggregate === 'complete' ? 'full' : 'partial'), ' ' + ((f && f.name) || l.feed) + ' · ' + l.vantage + ' · ' + l.look.aggregate + ' · ' + day(l.look.at)])); }); }
      pr.rules.forEach(function (r, i) { if (!i) box.appendChild(h('h4', { text: 'Profile rules that speak about it' })); box.appendChild(h('div', { style: 'margin:4px 0' }, [h('b', { text: r.profile + ' · ' + r.rule.id }), h('span', { class: 'dim', text: ' · ' + r.rule.status + (r.rule.from ? ' from ' + day(r.rule.from) : '') + (r.rule.until ? ' until ' + day(r.rule.until) : '') }), h('div', { text: r.rule.term || '' }), h('div', { class: 'dim', text: (r.rule.source || '') + (r.rule.checked ? ' · ' + r.rule.checked : '') + (r.rule.note ? ' · ' + r.rule.note : '') })])); });
      return box;
    }
    function renderSide() {
      side.innerHTML = '';
      var u = byId(S.an.uses, S.select), a = byId(S.an.assets, S.select), p = byId(S.an.places, S.select), s = S.an.summary;
      if (u) {
        side.appendChild(h('h3', { text: useLabel(u) }));
        side.appendChild(h('p', {}, [h('span', { class: 'kz-tag', style: 'color:' + kindColor(u.kind) + ';border-color:' + kindColor(u.kind), text: Text.KIND[u.kind][0] }), h('span', { class: 'kz-score', text: 'score ' + u.score })]));
        side.appendChild(h('p', { text: (u.reason && Text.REASON[u.reason]) || Text.KIND[u.kind][1] })); if (u.about) side.appendChild(h('p', { class: 'dim' }, ['About ', link(u.about)]));
        side.appendChild(kv([['Place', link(u.place)], ['Asset', link(u.asset)], ['With', u.with.length ? h('span', {}, u.with.map(function (w, i) { return h('span', {}, [i ? ', ' : '', link(w)]); })) : ''], ['Purpose', u.purpose], ['Protects', u.protects], ['Must hold', u.protectYears ? u.protectYears + ' years' : ''], ['Exposure', u.exposure.ring || 'unknown']]));
        side.appendChild(h('h4', { text: 'Four states, kept apart' })); side.appendChild(kv(USE_STATES.map(function (x) { return resolved(Text.USE_STATE[x][0], u.states[x]); })));
        side.appendChild(h('h4', { text: 'The chain of dependence' })); u.chain.forEach(function (c, i) { side.appendChild(h('div', { style: i === u.first ? 'font-weight:600' : '' }, [chip(c.state), ' ' + Text.cellSentence(c) + (i === u.first ? ' ← the first weak or unknown link' : ''), c.assets.length && c.state !== 'yes' ? h('div', { class: 'dim', style: 'margin-left:24px' }, c.assets.map(function (id, j) { return h('span', {}, [j ? ', ' : '', link(id)]); })) : null])); });
        side.appendChild(h('h4', { text: 'What the profiles say' }));
        side.appendChild(kv([['Now', h('span', {}, [chip(u.verdict.status), ' ' + Text.STATUS[u.verdict.status][0] + (u.verdict.profile ? ' · ' + u.verdict.profile + ' · ' + u.verdict.rule : ''), u.verdict.asset ? h('div', { class: 'dim' }, ['because of ', link(u.verdict.asset)]) : null])],
          ['At the end of protection', u.protectYears ? h('span', {}, [chip(u.verdict.atEnd), ' ' + Text.STATUS[u.verdict.atEnd][0] + (u.verdict.atEndProfile ? ' · ' + u.verdict.atEndProfile : ''), u.verdict.outlived ? h('div', { class: 'kz-note', text: 'What it protects must hold past the date a profile retires it.' }) : null]) : ''],
          ['Next change', u.verdict.next ? day(u.verdict.next.on) + ': ' + u.verdict.next.status + ' · ' + u.verdict.next.profile + ' · ' + nameOf(u.verdict.next.asset) : '']]));
        side.appendChild(provenance(u.id));
      } else if (a) {
        var r = raw('assets', a.id) || {};
        side.appendChild(h('h3', { text: a.name })); side.appendChild(h('p', { class: 'dim', text: a.type === 'key' ? 'key material: ' + r.material : a.type }));
        var known = registry && a.type === 'algorithm' ? registry.families.some(function (f) { return f.family === r.family; }) : null;
        side.appendChild(kv([['Family', r.family ? r.family + (known === false ? ' (not in the loaded registry)' : known ? ' (in the registry)' : '') : ''], ['Primitive', r.primitive], ['Parameter set', r.parameterSet], ['Bits', r.bits], ['Mode', r.mode], ['Curve', r.curve], ['Protocol', r.protocol ? r.protocol + ' ' + (r.version || '') : ''],
          ['Suites', (r.suites || []).map(function (x) { return x.name; }).join(', ')], ['Subject', r.subject], ['Issuer', r.issuer], ['Issued by', r.issuerCert ? link(r.issuerCert) : r.selfSigned ? 'itself' : a.type === 'certificate' ? h('span', { class: 'kz-note', text: 'nobody reports the issuer' }) : ''],
          ['Valid', r.notBefore || r.notAfter ? day(r.notBefore) + ' to ' + day(r.notAfter) : ''], ['Created', day(r.createdAt)], ['Expires', day(r.expiresAt)], ['Fingerprint', r.fingerprint ? h('code', { text: r.fingerprint }) : ''], ['Material', a.type === 'key' ? 'never carried' + (r.value !== undefined ? ' (a public value is)' : '') : '']]));
        if (a.managed) { side.appendChild(h('h4', { text: 'Held, owned, tracked' })); side.appendChild(kv([resolved(Text.ASSET_ATTR.managed[0], a.managed), resolved(Text.ASSET_ATTR.owner[0], a.owner), resolved(Text.ASSET_ATTR.lifecycle[0], a.lifecycle)])); }
        if (a.verdicts.length) { side.appendChild(h('h4', { text: 'What the profiles say' + (a.disagree ? ' (they disagree)' : '') })); a.verdicts.forEach(function (v) { side.appendChild(h('div', { style: 'margin:3px 0' }, [chip(v.status), ' ', h('b', { text: v.profile }), ' ' + Text.STATUS[v.status][0], v.term ? h('div', { class: 'dim', style: 'margin-left:24px', text: v.term + (v.source ? ' (' + v.source + ')' : '') + (v.next ? ' · then ' + v.next.status + ' from ' + day(v.next.on) : '') }) : null])); }); }
        side.appendChild(h('h4', { text: 'If this falls' }));
        side.appendChild(h('p', {}, [h('b', { style: 'color:' + C.falls, text: a.falls.places.length + (a.falls.places.length === 1 ? ' place' : ' places') + ', ' + a.falls.uses.length + (a.falls.uses.length === 1 ? ' use' : ' uses') + ', ' + a.falls.assets.length + ' other assets' }), ' fall with it. ', h('span', { class: 'link', text: 'Show in Dependence', on: { click: function () { go('dependence', a.id); } } })]));
        a.falls.uses.forEach(function (id) { var x = byId(S.an.uses, id); side.appendChild(h('div', {}, link(id, useLabel(x)))); });
        if (a.dependsOn.length) { side.appendChild(h('h4', { text: 'Rests on' })); side.appendChild(h('p', {}, a.dependsOn.map(function (id, i) { return h('span', {}, [i ? ', ' : '', link(id)]); }))); }
        pivots('asset', r.ref).forEach(function (x) { side.appendChild(x); });
        side.appendChild(provenance(a.id));
      } else if (p) {
        side.appendChild(h('h3', { text: p.name })); side.appendChild(h('p', {}, [h('span', { class: 'kz-tag', text: Text.PLACE_STATE[p.state][0] }), h('span', { class: 'dim', text: p.type })])); side.appendChild(h('p', { class: p.state === 'uncovered' ? 'kz-note' : '', text: Text.PLACE_STATE[p.state][1] }));
        side.appendChild(kv([['Exposure', p.ring || 'unknown'], ['Boundary', p.boundary]]));
        side.appendChild(h('h4', { text: 'Which vantage points looked' }));
        p.coverage.forEach(function (c) { side.appendChild(h('div', { style: 'margin:3px 0' }, [chip(c.state), ' ', h('b', { text: Text.VANTAGE[c.vantage][0] }), ' ' + Text.COVERAGE[c.state][0] + (c.at ? ' · ' + day(c.at) : '') + (c.stale ? ' · stale' : ''), h('div', { class: 'dim', style: 'margin-left:24px', text: c.feeds.length ? c.feeds.join(', ') : Text.COVERAGE.none[1] })])); });
        side.appendChild(h('h4', { text: 'Cryptography recorded here' })); if (!p.uses.length) side.appendChild(h('p', { class: 'dim', text: 'None.' }));
        p.uses.forEach(function (id) { var x = byId(S.an.uses, id); side.appendChild(h('div', {}, [chip(x.kind === 'inventoried' ? x.verdict.status : x.kind === 'disputed' ? 'disputed' : x.kind === 'unconfirmed' ? 'unknown' : 'no', Text.KIND[x.kind][0]), ' ', link(id, nameOf(x.asset)), h('span', { class: 'dim', text: ' · ' + Text.KIND[x.kind][0] })])); });
        pivots('place', p.ref).forEach(function (x) { side.appendChild(x); });
        side.appendChild(provenance(p.id));
      } else {
        var d = S.ds.meta; side.appendChild(h('h3', { text: d.title || d.id })); if (d.description) side.appendChild(h('p', { text: d.description })); if (d.disclaimer) side.appendChild(h('p', { class: 'kz-note', text: d.disclaimer }));
        side.appendChild(kv([['As of', day(S.an.asOf)], ['Places', s.places + ' (' + s.placeStates.uncovered + ' nobody looked at, ' + s.placeStates.empty + ' looked at and empty)'], ['Coverage', s.coverage.full + ' complete looks, ' + s.coverage.partial + ' partial, ' + s.coverage.none + ' of ' + s.places * 4 + ' cells with nobody looking'], ['Uses', s.uses], ['Assets', s.assets], ['Feeds', s.feeds + ' feeds, ' + s.claims + ' claims'], ['Profiles', S.an.profiles.map(function (x) { return x.name; }).join(', ') || 'none loaded: nothing is judged']]));
        side.appendChild(h('h4', { text: 'Gaps, most serious first' }));
        EngineJS.vocabulary.kinds.forEach(function (k) { side.appendChild(h('div', { class: 'pick', on: { click: function () { go('chains'); } } }, [h('b', { style: 'display:inline-block;width:28px;color:' + (s.kinds[k.kind] && k.kind !== 'inventoried' ? kindColor(k.kind) : C.dim), text: String(s.kinds[k.kind]) }), Text.KIND[k.kind][0], h('span', { class: 'dim', text: ' · ' + Text.KIND[k.kind][1] })])); });
        side.appendChild(h('div', {}, [h('b', { style: 'display:inline-block;width:28px;color:' + (s.placeStates.uncovered ? C.unknown : C.dim), text: String(s.placeStates.uncovered) }), Text.KIND.uncovered[0], h('span', { class: 'dim', text: ' · ' + Text.KIND.uncovered[1] })]));
        side.appendChild(h('h4', { text: 'Verdicts and dates' }));
        side.appendChild(kv([['Disallowed now', count(s.verdicts.disallowed, 'use')], ['Deprecated or legacy', count(s.verdicts.deprecated + s.verdicts.legacy, 'use')], ['No profile speaks', count(s.verdicts.unlisted, 'use')], ['Outlive their algorithm', count(s.outlived, 'use') + ' must hold past a retirement date'], ['Expired', s.expired + ' keys or certificates'], ['Expiring', s.expiring + ' inside ' + s.horizonDays + ' days'], ['Sources disagree', s.disagreements + ' open, ' + s.profileDisagreements + ' between profiles']]));
        side.appendChild(h('p', { class: 'dim', text: 'Select anything to see who said what about it, and when.' }));
      }
    }

    function render() {
      tabs.innerHTML = ''; VIEWS.forEach(function (v) { tabs.appendChild(h('button', { class: 'kz-btn' + (S.view === v[0] ? ' on' : ''), text: v[1], on: { click: function () { go(v[0]); } } })); });
      engineEl.textContent = 'engine: ' + S.engine.name + ' ' + S.engine.version;
      stage.innerHTML = ''; side.innerHTML = ''; foot.innerHTML = '';
      if (!S.an) { stage.appendChild(h('div', { class: 'kz-doc', text: 'No dataset.' })); return; }
      if (!S.an.ok) {
        var d = h('div', { class: 'kz-doc' }, [h('h3', { text: 'This dataset cannot be read' }), h('p', { class: 'dim', text: 'Every problem is listed, each with the path to it. Nothing is drawn from a dataset that does not validate.' })]);
        var t = h('table', {}, [h('tr', {}, [h('th', { text: 'Path' }), h('th', { text: 'Problem' })])]); S.an.problems.forEach(function (p) { t.appendChild(h('tr', {}, [h('td', {}, h('code', { text: p.path || '(the dataset)' })), h('td', { text: p.message })])); }); d.appendChild(t); stage.appendChild(d);
        foot.appendChild(h('span', { text: S.an.problems.length + ' problems' })); state(); return;
      }
      ({ coverage: viewCoverage, findings: viewFindings, chains: viewChains, dependence: viewDependence, lifecycle: viewLifecycle, profiles: viewProfiles, rings: viewRings, sources: viewSources })[S.view]();
      renderSide();
      var s = S.an.summary;
      [s.places + ' places', s.placeStates.uncovered + ' uncovered', s.uses + ' uses', s.kinds.undeclared + ' undeclared', s.kinds.unmanaged + ' unmanaged', s.kinds.unknownLink + ' unknown links', s.kinds.unconfirmed + ' unconfirmed', s.verdicts.disallowed + ' disallowed', s.outlived + ' outlive their algorithm', s.expired + ' expired', s.expiring + ' expiring']
        .forEach(function (x) { foot.appendChild(h('span', { text: x })); });
      if (S.note && S.view !== 'sources') foot.appendChild(h('span', { class: 'kz-note', text: S.note }));
      foot.appendChild(h('span', { style: 'margin-left:auto', text: 'keyoza ' + VERSION + ' · © Mehmet Yilmaz · PolyForm Noncommercial 1.0.0' }));
      state();
    }
    var onResize = function () { if (rootEl.isConnected && S.an && S.an.ok && ['coverage', 'dependence', 'lifecycle', 'rings'].indexOf(S.view) >= 0) render(); };
    window.addEventListener('resize', onResize);
    fillPick();
    var app = { select: select, view: go, state: function () { return { dataset: S.ds && S.ds.meta && S.ds.meta.id, view: S.view, select: S.select, mode: S.mode, engine: S.engine.name }; }, analysis: function () { return S.an; }, open: openText, engine: function () { return S.engine.name; } };
    var ready = (options.wasmBytes && options.engine !== 'javascript' && typeof WebAssembly === 'object' ? WasmLoader.create(options.wasmBytes).then(function (w) { wasm = w; S.engine = w; }) : Promise.resolve())
      .catch(function () { S.note = 'The WebAssembly engine did not load; this is the JavaScript engine.'; }).then(function () { analyse(); return app; });
    app.ready = ready;
    return app;
  }

  var Keyoza = { version: VERSION, mount: mount, logo: '', profileLoader: null, engineJS: EngineJS, text: Text, cyclonedx: CycloneDX, profiles: Profiles,
    register3D: function (fn) { draw3D = fn; }, set3DLoader: function (fn) { load3D = fn; } };
  return Keyoza;
});
