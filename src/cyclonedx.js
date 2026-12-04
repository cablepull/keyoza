/*! keyoza CycloneDX reader and writer. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* CycloneDX is the reference model for a CBOM. read() turns CycloneDX BOMs into one Keyoza dataset; write() turns a dataset into one merged CBOM
   plus a sidecar. Everything a BOM carried survives, with one exception made on purpose: the value of secret key material is dropped on the way in,
   and every drop is reported with its path. Checked against the CycloneDX 1.7 JSON schema; see docs/CYCLONEDX.md for the field-by-field mapping. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.KeyozaCycloneDX = factory(root.KeyozaEngineJS);
})(typeof self !== 'undefined' ? self : this, function (Engine) {
  'use strict';
  var V = Engine.vocabulary, SPEC = '1.7';
  var STATE_OF = { declared: 'declared', found: 'present', observed: 'observed' };
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function isBom(x) { return isObj(x) && x.bomFormat === 'CycloneDX'; }
  /* CycloneDX date-times become the one form Keyoza reads; anything that will not parse is left out and reported */
  function time(t) { if (typeof t !== 'string') return undefined; var d = new Date(t); return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 19) + 'Z'; }
  function fingerprint(f) { return isObj(f) && typeof f.content === 'string' ? (typeof f.alg === 'string' ? f.alg + ':' : '') + f.content : typeof f === 'string' ? f : undefined; }

  /* entries: [{ bom, feed: { id, name, class, vantage }, place: { id, name, type }, observedAt }]. options: { id, title, asOf }. Returns { dataset, report }. */
  function read(entries, options) {
    options = options || {};
    var ds = { keyoza: Engine.contract, meta: { id: options.id || 'cyclonedx-import', title: options.title || 'Imported CycloneDX CBOMs', asOf: options.asOf || '', profiles: arr(options.profiles) },
      rings: [], boundaries: [], places: [], feeds: [], assets: [], uses: [], claims: [], adjudications: [], carried: { cyclonedx: [] } };
    var report = { boms: 0, assets: 0, uses: 0, stripped: [], notes: [] }, latest = '';
    function note(bom, path, message) { report.notes.push({ bom: bom, path: path, message: message }); }
    arr(entries).forEach(function (entry, bi) {
      var bom = isBom(entry) ? entry : entry && entry.bom;
      if (!isBom(bom)) { note(bi, '', 'not a CycloneDX BOM; skipped'); return; }
      report.boms++;
      var meta = isObj(bom.metadata) ? bom.metadata : {}, when = time(entry.observedAt) || time(meta.timestamp);
      if (!when) { when = options.asOf; note(bi, '/metadata/timestamp', 'no usable timestamp; the dataset date is used for what this BOM says'); }
      if (when && when > latest) latest = when;
      var f = isObj(entry.feed) ? entry.feed : {}, feed = { id: f.id || 'cdx:' + bi, name: f.name || (bom.serialNumber || 'CycloneDX BOM ' + (bi + 1)), class: f.class || 'vendorCbom', vantage: f.vantage || 'declared', looks: [] };
      var subject = isObj(meta.component) ? meta.component : null, pl = isObj(entry.place) ? entry.place : {};
      var placeId = pl.id || (subject && (subject['bom-ref'] || subject.name)) || 'cdx-place:' + bi;
      if (!ds.places.some(function (p) { return p.id === placeId; })) ds.places.push({ id: placeId, name: pl.name || (subject && subject.name) || placeId, type: pl.type || (subject && subject.type) || 'application', ref: placeId });
      /* every component, nested ones too, with the JSON pointer it was found at */
      var crypto = [], others = [];
      (function walk(list, base) {
        arr(list).forEach(function (c, i) {
          var ptr = base + '/' + i; if (!isObj(c)) return;
          if (c.type === 'cryptographic-asset' && isObj(c.cryptoProperties)) crypto.push({ c: c, ptr: ptr, nested: base !== '/components' }); else others.push({ c: c, ptr: ptr, nested: base !== '/components' });
          walk(c.components, ptr + '/components');
        });
      })(bom.components, '/components');
      var idOf = {}, typeOf = {};
      crypto.forEach(function (x) { var id = typeof x.c['bom-ref'] === 'string' && x.c['bom-ref'] ? x.c['bom-ref'] : 'cdx:' + bi + ':' + x.ptr; x.id = id; idOf[x.ptr] = id; typeOf[id] = x.c.cryptoProperties.assetType; });
      var referenced = {};
      function link(to, want, ptr, field) {
        if (typeof to !== 'string' || !to) return undefined;
        if (typeOf[to] === undefined) { note(bi, ptr, field + ' points at ' + to + ', which is not a cryptographic asset in this BOM; the link is kept in cdx and not followed'); return undefined; }
        if (want && typeOf[to] !== want) { note(bi, ptr, field + ' points at ' + to + ', which is not ' + want + '; the link is kept in cdx and not followed'); return undefined; }
        referenced[to] = true; return to;
      }
      crypto.forEach(function (x) {
        var c = x.c, cp = c.cryptoProperties, kept = clone(c), a = { id: x.id, name: typeof c.name === 'string' ? c.name : x.id }, t = cp.assetType, p;
        delete kept.components;
        if (typeof cp.oid === 'string') a.oid = cp.oid;
        if (t === 'algorithm') {
          p = isObj(cp.algorithmProperties) ? cp.algorithmProperties : {}; a.type = 'algorithm';
          a.family = typeof p.algorithmFamily === 'string' && p.algorithmFamily ? p.algorithmFamily : a.name;
          if (typeof p.primitive === 'string') a.primitive = p.primitive;
          if (typeof p.parameterSetIdentifier === 'string') { a.parameterSet = p.parameterSetIdentifier; if (/^[0-9]{1,6}$/.test(p.parameterSetIdentifier)) a.bits = +p.parameterSetIdentifier; }
          if (typeof p.mode === 'string') a.mode = p.mode;
          if (typeof p.ellipticCurve === 'string') a.curve = p.ellipticCurve; else if (typeof p.curve === 'string') a.curve = p.curve;
        } else if (t === 'certificate') {
          p = isObj(cp.certificateProperties) ? cp.certificateProperties : {}; a.type = 'certificate';
          if (typeof p.subjectName === 'string') a.subject = p.subjectName;
          if (typeof p.issuerName === 'string') a.issuer = p.issuerName;
          if (typeof p.serialNumber === 'string') a.serial = p.serialNumber;
          ['notValidBefore', 'notValidAfter'].forEach(function (k, i) { if (p[k] === undefined) return; var tt = time(p[k]); if (tt) a[i ? 'notAfter' : 'notBefore'] = tt; else note(bi, x.ptr, k + ' is not a date-time Keyoza can read; left in cdx'); });
          a.signatureAlgorithm = link(p.signatureAlgorithmRef, 'algorithm', x.ptr, 'signatureAlgorithmRef');
          a.subjectKey = link(p.subjectPublicKeyRef, 'related-crypto-material', x.ptr, 'subjectPublicKeyRef');
          if (p.subjectName !== undefined && p.subjectName === p.issuerName) a.selfSigned = true;
          if (fingerprint(p.fingerprint)) a.fingerprint = fingerprint(p.fingerprint);
        } else if (t === 'protocol') {
          p = isObj(cp.protocolProperties) ? cp.protocolProperties : {}; a.type = 'protocol';
          a.protocol = typeof p.type === 'string' && p.type ? p.type : 'unknown';
          if (typeof p.version === 'string') a.version = p.version;
          var suites = arr(p.cipherSuites).filter(isObj).map(function (s, i) { return { name: typeof s.name === 'string' && s.name ? s.name : 'suite ' + (i + 1), algorithms: arr(s.algorithms).map(function (r) { return link(r, 'algorithm', x.ptr, 'cipherSuites.algorithms'); }).filter(Boolean) }; });
          if (suites.length) a.suites = suites;
          var direct = arr(p.cryptoRefArray).map(function (r) { return link(r, 'algorithm', x.ptr, 'cryptoRefArray'); }).filter(Boolean);
          if (direct.length) a.algorithms = direct;
        } else if (t === 'related-crypto-material') {
          p = isObj(cp.relatedCryptoMaterialProperties) ? cp.relatedCryptoMaterialProperties : {}; a.type = 'key';
          a.material = V.material.indexOf(p.type) >= 0 ? p.type : 'unknown';
          if (typeof p.size === 'number') a.bits = p.size;
          a.algorithm = link(p.algorithmRef, 'algorithm', x.ptr, 'algorithmRef');
          if (isObj(p.securedBy)) a.securedBy = link(p.securedBy.algorithmRef, '', x.ptr, 'securedBy.algorithmRef');
          [['creationDate', 'createdAt'], ['activationDate', 'activatedAt'], ['expirationDate', 'expiresAt']].forEach(function (k) { if (p[k[0]] === undefined) return; var tt = time(p[k[0]]); if (tt) a[k[1]] = tt; else note(bi, x.ptr, k[0] + ' is not a date-time Keyoza can read; left in cdx'); });
          if (fingerprint(p.fingerprint)) a.fingerprint = fingerprint(p.fingerprint);
          if (p.value !== undefined) {
            if (V.publicMaterial.indexOf(a.material) >= 0) a.value = p.value;
            else { delete kept.cryptoProperties.relatedCryptoMaterialProperties.value; report.stripped.push({ bom: bi, path: x.ptr + '/cryptoProperties/relatedCryptoMaterialProperties/value', ref: x.id, material: a.material }); }
          }
        } else { note(bi, x.ptr, 'unknown assetType ' + String(t) + '; carried, not analysed'); others.push(x); return; }
        Object.keys(a).forEach(function (k) { if (a[k] === undefined) delete a[k]; });
        a.cdx = kept; x.asset = a;
        var seen = ds.assets.filter(function (o) { return o.id === a.id; })[0];
        if (seen) note(bi, x.ptr, 'the bom-ref ' + a.id + ' was already read from another BOM; the first reading is kept and this one is carried');
        else { ds.assets.push(a); report.assets++; }
      });
      /* what the place uses: the assets nothing else in the BOM points at, and those the BOM's own dependencies name */
      var named = {};
      arr(bom.dependencies).forEach(function (d) { if (!isObj(d) || typeOf[d.ref] !== undefined) return; arr(d.dependsOn).concat(arr(d.provides)).forEach(function (r) { if (typeOf[r] !== undefined) named[r] = true; }); });
      crypto.forEach(function (x) {
        if (!x.asset || (referenced[x.id] && !named[x.id])) return;
        var uid = 'use:' + placeId + ':' + x.id;
        if (!ds.uses.some(function (u) { return u.id === uid; })) { ds.uses.push({ id: uid, place: placeId, asset: x.id }); report.uses++; }
        var ev = { bom: bom.serialNumber || 'entry ' + bi, ref: x.id }; if (isObj(x.c.evidence) && x.c.evidence.occurrences !== undefined) ev.occurrences = clone(x.c.evidence.occurrences);
        if (STATE_OF[feed.vantage]) ds.claims.push({ subject: uid, attribute: STATE_OF[feed.vantage], value: true, feed: feed.id, observedAt: when, evidence: ev });
        else if (x.asset.type === 'key' || x.asset.type === 'certificate') ds.claims.push({ subject: x.id, attribute: 'managed', value: true, feed: feed.id, observedAt: when, evidence: ev });
      });
      /* how complete the BOM says it is: its own compositions, carried through as the look's aggregate */
      var aggs = []; arr(bom.compositions).forEach(function (c) { if (isObj(c) && V.aggregates.indexOf(c.aggregate) >= 0 && aggs.indexOf(c.aggregate) < 0) aggs.push(c.aggregate); });
      if (!aggs.length) aggs.push('not_specified');
      /* a BOM is complete only if every composition it carries says so */
      var agg = aggs.length === 1 ? aggs[0] : aggs.filter(function (g) { return g !== 'complete'; })[0];
      feed.looks.push({ scope: { places: [placeId] }, at: when, aggregate: agg });
      ds.feeds.push(feed);
      var rest = {}; Object.keys(bom).forEach(function (k) { if (k !== 'components') rest[k] = clone(bom[k]); });
      /* a cryptographic asset nested inside another component is lifted out with the rest; its parent is carried without it */
      function prune(n, base) {
        if (!Array.isArray(n.components)) return n;
        var keep = [];
        n.components.forEach(function (ch, i) { var q = base + '/components/' + i; if (crypto.some(function (y) { return y.ptr === q && y.asset; })) { report.notes.push({ bom: bi, path: q, message: 'a nested cryptographic asset; it is written back at the top level' }); return; } keep.push(isObj(ch) ? prune(ch, q) : ch); });
        if (keep.length) n.components = keep; else delete n.components;
        return n;
      }
      rest.components = others.filter(function (x) { return !x.nested; }).map(function (x) { return prune(clone(x.c), x.ptr); });
      ds.carried.cyclonedx.push({ index: bi, feed: feed.id, place: placeId, bom: rest });
    });
    if (!ds.meta.asOf) ds.meta.asOf = latest || '1970-01-01T00:00:00Z';
    return { dataset: ds, report: report };
  }

  var PLACE_TYPES = ['application', 'framework', 'library', 'container', 'platform', 'operating-system', 'device', 'device-driver', 'firmware', 'file', 'machine-learning-model', 'data'];
  function prop(name, value) { return { name: 'keyoza:' + name, value: String(value) }; }
  /* dataset: a valid Keyoza dataset. analysis: what an engine said about it, optional. Returns { bom, sidecar }. */
  function write(ds, analysis) {
    var carried = isObj(ds.carried) ? arr(ds.carried.cyclonedx) : [], an = analysis && analysis.ok ? analysis : null;
    var bom = { bomFormat: 'CycloneDX', specVersion: SPEC, version: 1, metadata: { timestamp: ds.meta.asOf, component: { type: 'application', 'bom-ref': 'keyoza:dataset:' + ds.meta.id, name: ds.meta.title || ds.meta.id },
      tools: { components: [{ type: 'application', 'bom-ref': 'keyoza:tool', name: 'keyoza', version: Engine.version }] }, properties: [prop('contract', ds.keyoza), prop('dataset', ds.meta.id)] }, components: [], dependencies: [], compositions: [] };
    var refs = {}, index = {};
    function add(c) { var r = c['bom-ref']; if (typeof r === 'string' && refs[r]) return false; if (typeof r === 'string') { refs[r] = true; index[r] = bom.components.length; } bom.components.push(c); return true; }
    /* the feeds are the sources: they go in as tools, so a citation can name who said what */
    arr(ds.feeds).forEach(function (f) { bom.metadata.tools.components.push({ type: 'application', 'bom-ref': 'keyoza:feed:' + f.id, name: f.name || f.id, properties: [prop('feed:class', f.class), prop('feed:vantage', f.vantage)] }); });
    /* components that were carried come back as they were */
    var original = {};
    carried.forEach(function (e) { arr(e.bom && e.bom.components).forEach(function (c) { if (isObj(c) && typeof c['bom-ref'] === 'string' && !original[c['bom-ref']]) original[c['bom-ref']] = c; }); if (e.bom && isObj(e.bom.metadata) && isObj(e.bom.metadata.component) && typeof e.bom.metadata.component['bom-ref'] === 'string' && !original[e.bom.metadata.component['bom-ref']]) original[e.bom.metadata.component['bom-ref']] = e.bom.metadata.component; });
    var placeOut = {}; if (an) an.places.forEach(function (p) { placeOut[p.id] = p; });
    arr(ds.places).forEach(function (p) {
      var c = original[p.id] ? clone(original[p.id]) : { type: PLACE_TYPES.indexOf(p.type) >= 0 ? p.type : 'platform', 'bom-ref': p.id, name: p.name || p.id };
      var extra = [prop('place', 'true')]; if (p.boundary) extra.push(prop('boundary', p.boundary)); if (p.ring) extra.push(prop('ring', p.ring));
      if (placeOut[p.id]) { extra.push(prop('place:state', placeOut[p.id].state)); placeOut[p.id].coverage.forEach(function (cv) { extra.push(prop('coverage:' + cv.vantage, cv.state)); }); }
      c.properties = arr(c.properties).concat(extra); add(c);
    });
    var assetOut = {}; if (an) an.assets.forEach(function (a) { assetOut[a.id] = a; });
    arr(ds.assets).forEach(function (a) {
      var c = isObj(a.cdx) ? clone(a.cdx) : { type: 'cryptographic-asset', 'bom-ref': a.id, name: a.name || a.id, cryptoProperties: fresh(a) };
      var extra = []; var o = assetOut[a.id];
      if (o) { arr(o.verdicts).forEach(function (v) { if (v.status !== 'unlisted') extra.push(prop('verdict:' + v.profile, v.status)); }); ['managed', 'owner', 'lifecycle'].forEach(function (k) { if (o[k]) extra.push(prop(k, o[k].state + (k === 'owner' && o[k].value ? ':' + o[k].value : ''))); }); }
      if (a.issuerCert) extra.push(prop('issuerCert', a.issuerCert)); if (a.selfSigned === true) extra.push(prop('selfSigned', 'true'));
      if (extra.length) c.properties = arr(c.properties).concat(extra);
      add(c);
    });
    carried.forEach(function (e) { arr(e.bom && e.bom.components).forEach(function (c) { if (isObj(c)) add(clone(c)); }); });
    /* dependencies: a place depends on what it uses, an asset on its chain, and whatever the source BOMs said stays */
    var deps = {}, order = [];
    function dep(ref, key, to) { if (!deps[ref]) { deps[ref] = { ref: ref }; order.push(ref); } if (to === undefined) return; if (!deps[ref][key]) deps[ref][key] = []; if (deps[ref][key].indexOf(to) < 0) deps[ref][key].push(to); }
    carried.forEach(function (e) { arr(e.bom && e.bom.dependencies).forEach(function (d) { if (!isObj(d) || typeof d.ref !== 'string') return; dep(d.ref); arr(d.dependsOn).forEach(function (t) { dep(d.ref, 'dependsOn', t); }); arr(d.provides).forEach(function (t) { dep(d.ref, 'provides', t); }); }); });
    arr(ds.uses).forEach(function (u) { dep(u.place, 'dependsOn', u.asset); arr(u.with).forEach(function (w) { dep(u.place, 'dependsOn', w); }); });
    arr(ds.assets).forEach(function (a) {
      var out = [];
      if (a.type === 'protocol') { arr(a.suites).forEach(function (s) { arr(s.algorithms).forEach(function (x) { out.push(x); }); }); arr(a.algorithms).forEach(function (x) { out.push(x); }); }
      if (a.type === 'certificate') [a.signatureAlgorithm, a.subjectKey, a.issuerCert].forEach(function (x) { if (x) out.push(x); });
      if (a.type === 'key') [a.algorithm, a.securedBy].forEach(function (x) { if (x) out.push(x); });
      out.forEach(function (x) { dep(a.id, 'dependsOn', x); });
    });
    bom.dependencies = order.map(function (r) { return deps[r]; });
    /* compositions: the source BOMs' own, then one per look that did not come from a BOM */
    var fromBom = {}; carried.forEach(function (e) { fromBom[e.feed] = true; arr(e.bom && e.bom.compositions).forEach(function (c) { bom.compositions.push(clone(c)); }); });
    arr(ds.feeds).forEach(function (f) {
      if (fromBom[f.id]) return;
      arr(f.looks).forEach(function (l) {
        var where = arr(ds.places).filter(function (p) { return l.scope.all === true || arr(l.scope.places).indexOf(p.id) >= 0 || inBoundary(ds, p, arr(l.scope.boundaries)); }).map(function (p) { return p.id; });
        var comp = { aggregate: l.aggregate, assemblies: where }, key = JSON.stringify(comp);
        if (where.length && !bom.compositions.some(function (c) { return JSON.stringify(c) === key; })) bom.compositions.push(comp);
      });
    });
    /* every other top-level section a source BOM carried */
    ['services', 'externalReferences', 'vulnerabilities', 'annotations', 'properties', 'citations'].forEach(function (k) { carried.forEach(function (e) { arr(e.bom && e.bom[k]).forEach(function (x) { if (!bom[k]) bom[k] = []; bom[k].push(clone(x)); }); }); });
    ['formulation', 'declarations', 'definitions'].forEach(function (k) { var first = carried.filter(function (e) { return e.bom && e.bom[k] !== undefined; })[0]; if (first) bom[k] = clone(first.bom[k]); });
    /* who said what and when, as CycloneDX 1.7 citations: one per claim, attributed to the feed */
    var cites = [];
    arr(ds.claims).forEach(function (c, i) {
      var target = c.subject; arr(ds.uses).forEach(function (u) { if (u.id === c.subject) target = u.asset; });
      if (index[target] === undefined) return;
      cites.push({ 'bom-ref': 'keyoza:claim:' + i, pointers: ['/components/' + index[target]], timestamp: c.observedAt, attributedTo: 'keyoza:feed:' + c.feed, note: c.subject + ' ' + c.attribute + ' = ' + String(c.value) });
    });
    if (cites.length) bom.citations = arr(bom.citations).concat(cites);
    if (!bom.compositions.length) delete bom.compositions;
    var sidecar = { keyoza: 'sidecar-1', dataset: ds.meta.id, asOf: ds.meta.asOf, about: 'What Keyoza knows beyond the merged CBOM, in full. The CBOM carries a summary as properties named keyoza:* and as citations.',
      feeds: clone(arr(ds.feeds)), claims: clone(arr(ds.claims)), adjudications: clone(arr(ds.adjudications)), uses: clone(arr(ds.uses)),
      sources: carried.map(function (e) { var b = e.bom || {}; return { index: e.index, feed: e.feed, place: e.place, bomFormat: b.bomFormat, specVersion: b.specVersion, serialNumber: b.serialNumber, version: b.version, metadata: clone(b.metadata), signature: clone(b.signature), formulation: clone(b.formulation), declarations: clone(b.declarations), definitions: clone(b.definitions) }; }) };
    if (an) { sidecar.summary = clone(an.summary); sidecar.findings = clone(an.findings); sidecar.disagreements = clone(an.disagreements); sidecar.coverage = an.places.map(function (p) { return { place: p.id, state: p.state, coverage: clone(p.coverage) }; }); }
    return { bom: bom, sidecar: sidecar };
  }
  function inBoundary(ds, p, list) { var b = p.boundary, guard = 0; while (b !== undefined && guard++ < 64) { if (list.indexOf(b) >= 0) return true; var next; arr(ds.boundaries).forEach(function (x) { if (x.id === b) next = x.parent; }); b = next; } return false; }
  /* cryptoProperties for an asset that did not come from a BOM */
  function fresh(a) {
    var p = {};
    if (a.type === 'algorithm') { ['primitive', 'mode'].forEach(function (k) { if (a[k]) p[k] = a[k]; }); p.algorithmFamily = a.family; if (a.parameterSet) p.parameterSetIdentifier = a.parameterSet; else if (a.bits !== undefined) p.parameterSetIdentifier = String(a.bits); if (a.curve) p.ellipticCurve = a.curve; return { assetType: 'algorithm', algorithmProperties: p }; }
    if (a.type === 'certificate') { if (a.subject) p.subjectName = a.subject; if (a.issuer) p.issuerName = a.issuer; if (a.serial) p.serialNumber = a.serial; if (a.notBefore) p.notValidBefore = a.notBefore; if (a.notAfter) p.notValidAfter = a.notAfter; if (a.signatureAlgorithm) p.signatureAlgorithmRef = a.signatureAlgorithm; if (a.subjectKey) p.subjectPublicKeyRef = a.subjectKey; return { assetType: 'certificate', certificateProperties: p }; }
    if (a.type === 'protocol') { p.type = a.protocol; if (a.version) p.version = a.version; if (arr(a.suites).length) p.cipherSuites = a.suites.map(function (s) { return { name: s.name, algorithms: arr(s.algorithms) }; }); if (arr(a.algorithms).length) p.cryptoRefArray = a.algorithms; return { assetType: 'protocol', protocolProperties: p }; }
    p.type = a.material; if (a.bits !== undefined) p.size = a.bits; if (a.algorithm) p.algorithmRef = a.algorithm; if (a.createdAt) p.creationDate = a.createdAt; if (a.activatedAt) p.activationDate = a.activatedAt; if (a.expiresAt) p.expirationDate = a.expiresAt; if (a.value !== undefined) p.value = a.value;
    return { assetType: 'related-crypto-material', relatedCryptoMaterialProperties: p };
  }
  return { specVersion: SPEC, isBom: isBom, read: read, write: write };
});
