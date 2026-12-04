/*! keyoza engine (JavaScript reference). Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* Pure computation over one dataset. No DOM, no state between calls. The WebAssembly engine must give the same answers. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KeyozaEngineJS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ENGINE_VERSION = '0.1.2';
  var CONTRACT = '1';

  /* ---- vocabulary. docs/ontology.json is generated from these. ---- */
  /* asset types follow CycloneDX assetType; "key" is CycloneDX related-crypto-material */
  var TYPES = ['algorithm', 'certificate', 'protocol', 'key'];
  var VANTAGES = ['declared', 'found', 'held', 'observed'];
  var USE_STATES = ['declared', 'present', 'enabled', 'observed'];
  var ASSET_ATTRS = ['managed', 'owner', 'lifecycle'];
  /* what a vantage point speaks for unless a look says otherwise */
  var VANTAGE_STATES = [['declared'], ['present', 'enabled'], ['managed', 'owner', 'lifecycle'], ['observed']];
  /* how complete a look claims to be: the CycloneDX aggregateType values, verbatim. Only "complete" proves absence. */
  var AGGREGATES = ['complete', 'incomplete', 'incomplete_first_party_only', 'incomplete_first_party_proprietary_only', 'incomplete_first_party_opensource_only',
    'incomplete_third_party_only', 'incomplete_third_party_proprietary_only', 'incomplete_third_party_opensource_only', 'unknown', 'not_specified'];
  var CLASSES = ['vendorCbom', 'buildCbom', 'sbom', 'sourceAnalysis', 'binaryAnalysis', 'filesystemDiscovery', 'configurationAudit', 'keyManagement', 'hsm',
    'certificateAuthority', 'certificateInventory', 'secretStore', 'networkObservation', 'runtimeInstrumentation', 'declaredRecord'];
  /* CycloneDX relatedCryptoMaterialProperties.type, verbatim */
  var MATERIAL = ['private-key', 'public-key', 'secret-key', 'key', 'ciphertext', 'signature', 'digest', 'initialization-vector', 'nonce', 'seed', 'salt',
    'shared-secret', 'tag', 'additional-data', 'password', 'credential', 'token', 'other', 'unknown'];
  /* material that is not a secret: only these may carry a value, and only these are not expected in a managed store */
  var PUBLIC_MATERIAL = ['public-key', 'ciphertext', 'signature', 'digest', 'initialization-vector', 'nonce', 'salt', 'tag', 'additional-data'];
  var SECRET_KEYS = ['password', 'passphrase', 'secret', 'privatekey', 'private_key', 'token', 'apikey', 'api_key', 'secretvalue'];
  var LINKS = ['protocol', 'suite', 'algorithm', 'key', 'certificate', 'issuer', 'store'];
  var CELLS = ['yes', 'weak', 'unknown', 'na'];
  var RESOLVED = ['yes', 'no', 'unknown', 'disputed'];
  var PROOFS = ['', 'reported', 'looked', 'noFeed', 'adjudicated'];
  /* gap kinds for a use: [kind, weight]. Order here is the order of seriousness. */
  var KINDS = [['undeclared', 10], ['unmanaged', 8], ['unknownLink', 7], ['unconfirmed', 4], ['disputed', 2], ['inventoried', 0]];
  var PLACE_STATES = ['uncovered', 'partial', 'empty', 'inventoried'];
  var COVERAGE = ['full', 'partial', 'none'];
  /* a profile's verdict, least to most severe: [status, weight]. "unlisted" means the profile says nothing. */
  var STATUSES = [['acceptable', 0], ['deprecated', 3], ['legacy', 4], ['disallowed', 6]];
  var RING_WEIGHT = [5, 4, 3, 2, 1];
  var REASONS = ['', 'inUseNotDeclared', 'presentNotDeclared', 'outsideStore', 'noOwner', 'noLifecycle', 'suitesUnknown', 'algorithmUnknown', 'keyUnknown', 'validityUnknown',
    'issuerUnknown', 'keyLocationUnknown', 'storeDisputed', 'expired', 'declaredNotFound', 'nothingCouldConfirm', 'noClaims', 'sourcesDisagree', 'deprecated', 'legacy', 'disallowed'];
  var MATCH_LISTS = ['families', 'primitives', 'protocols', 'versions', 'parameterSets', 'modes'];
  var MATCH_FIELDS = ['family', 'primitive', 'protocol', 'version', 'parameterSet', 'mode'];

  /* ---- small helpers, written so the Rust engine can mirror them line for line ---- */
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function isStr(v) { return typeof v === 'string' && v.length > 0; }
  function isInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 0 && v < 1e9; }
  function has(list, x) { for (var i = 0; i < list.length; i++) if (list[i] === x) return true; return false; }
  function push(list, x) { if (!has(list, x)) list.push(x); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function show(v) { return typeof v === 'string' ? v : v === undefined ? '(missing)' : '(not a string)'; }
  function sortStr(list) { return list.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }); }
  function lower(s) { var o = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); o += c >= 65 && c <= 90 ? String.fromCharCode(c + 32) : s.charAt(i); } return o; }
  function sev(status) { for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i][0] === status) return i; return -1; }
  function statusWeight(status) { var i = sev(status); return i < 0 ? 0 : STATUSES[i][1]; }
  function kindWeight(kind) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === kind) return KINDS[i][1]; return 0; }
  /* Timestamps are exactly YYYY-MM-DDTHH:MM:SSZ. Returns seconds since 1970, or -1. */
  function stamp(t) {
    if (typeof t !== 'string' || t.length !== 20) return -1;
    var pat = 'dddd-dd-ddTdd:dd:ddZ';
    for (var i = 0; i < 20; i++) { var c = t.charCodeAt(i); if (pat.charAt(i) === 'd') { if (c < 48 || c > 57) return -1; } else if (t.charAt(i) !== pat.charAt(i)) return -1; }
    var y = +t.slice(0, 4), m = +t.slice(5, 7), d = +t.slice(8, 10), hh = +t.slice(11, 13), mm = +t.slice(14, 16), ss = +t.slice(17, 19);
    if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) return -1;
    var yy = m <= 2 ? y - 1 : y, era = Math.floor(yy / 400), yoe = yy - era * 400, mp = (m + 9) % 12;
    var doy = Math.floor((153 * mp + 2) / 5) + d - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return (era * 146097 + doe - 719468) * 86400 + hh * 3600 + mm * 60 + ss;
  }

  /* ---- validation: every problem, each with a path ---- */
  function validate(ds) {
    var P = [];
    function bad(path, message) { P.push({ path: path, message: message }); }
    if (!isObj(ds)) { bad('', 'the dataset must be a JSON object'); return P; }
    if (ds.keyoza !== CONTRACT) bad('keyoza', 'must be the string "' + CONTRACT + '", the input contract version');
    if (!isObj(ds.meta)) bad('meta', 'must be an object');
    else {
      if (!isStr(ds.meta.id)) bad('meta.id', 'must be a non-empty string');
      if (stamp(ds.meta.asOf) < 0) bad('meta.asOf', 'must be a UTC timestamp like 2026-12-01T12:00:00Z');
      ['staleDays', 'horizonDays'].forEach(function (k) { if (ds.meta[k] !== undefined && !isInt(ds.meta[k])) bad('meta.' + k, 'must be a whole number of days'); });
    }
    var NAMES = ['rings', 'boundaries', 'places', 'feeds', 'assets', 'uses', 'profiles', 'claims', 'adjudications'];
    var ids = {};
    NAMES.forEach(function (name) {
      ids[name] = [];
      var list = ds[name];
      if (list === undefined) { if (name === 'places' || name === 'feeds' || name === 'assets') bad(name, 'is required and must be an array'); return; }
      if (!Array.isArray(list)) { bad(name, 'must be an array'); return; }
      if (name === 'claims' || name === 'adjudications') return;
      list.forEach(function (x, i) {
        var p = name + '[' + i + ']';
        if (!isObj(x)) { bad(p, 'must be an object'); return; }
        if (!isStr(x.id)) { bad(p + '.id', 'must be a non-empty string'); return; }
        if (has(ids[name], x.id)) bad(p + '.id', 'is used twice: ' + x.id); else ids[name].push(x.id);
      });
    });
    ids.places.forEach(function (id) { if (has(ids.assets, id) || has(ids.uses, id)) bad('places', 'the id ' + id + ' is also an asset or a use; claims could not tell them apart'); });
    ids.assets.forEach(function (id) { if (has(ids.uses, id)) bad('assets', 'the id ' + id + ' is also a use; claims could not tell them apart'); });
    var typeOf = {};
    arr(ds.assets).forEach(function (x) { if (isObj(x) && isStr(x.id) && typeOf[' ' + x.id] === undefined) typeOf[' ' + x.id] = typeof x.type === 'string' ? x.type : ''; });
    function each(name, fn) { arr(ds[name]).forEach(function (x, i) { if (isObj(x)) fn(x, name + '[' + i + ']'); }); }
    function refs(v, known, p, what, required) {
      if (v === undefined) { if (required) bad(p, 'is required and must be an array'); return; }
      if (!Array.isArray(v)) { bad(p, 'must be an array'); return; }
      v.forEach(function (x, i) { if (!has(known, x)) bad(p + '[' + i + ']', 'is not a known ' + what + ': ' + show(x)); });
    }
    function words(v, allowed, p) {
      if (v === undefined) return;
      if (!Array.isArray(v)) { bad(p, 'must be an array'); return; }
      v.forEach(function (x, i) { if (!has(allowed, x)) bad(p + '[' + i + ']', 'must be one of ' + allowed.join(', ')); });
    }
    function assetRef(v, type, p, what) {
      if (v === undefined) return;
      if (!has(ids.assets, v)) { bad(p, 'is not a known asset: ' + show(v)); return; }
      if (type !== '' && typeOf[' ' + v] !== type) bad(p, 'must be ' + what + ': ' + v + ' is not');
    }
    function time(v, p) { if (v !== undefined && stamp(v) < 0) bad(p, 'must be a UTC timestamp like 2026-12-01T12:00:00Z'); }
    function scope(s, p) {
      if (!isObj(s)) { bad(p, 'must be an object: {"all": true}, {"boundaries": [...]} or {"places": [...]}'); return; }
      if (s.all !== undefined && s.all !== true) bad(p + '.all', 'must be true when present');
      if (s.boundaries !== undefined) refs(s.boundaries, ids.boundaries, p + '.boundaries', 'boundary', false);
      if (s.places !== undefined) refs(s.places, ids.places, p + '.places', 'place', false);
      if (s.all === undefined && s.boundaries === undefined && s.places === undefined) bad(p, 'names nothing: give all, boundaries or places');
    }
    each('rings', function (x, p) { if (!isInt(x.rank)) bad(p + '.rank', 'must be a whole number, 0 for the most exposed ring'); });
    each('boundaries', function (x, p) { if (x.parent !== undefined && !has(ids.boundaries, x.parent)) bad(p + '.parent', 'is not a known boundary: ' + show(x.parent)); });
    each('places', function (x, p) {
      if (x.boundary !== undefined && !has(ids.boundaries, x.boundary)) bad(p + '.boundary', 'is not a known boundary: ' + show(x.boundary));
      if (x.ring !== undefined && !has(ids.rings, x.ring)) bad(p + '.ring', 'is not a known ring: ' + show(x.ring));
    });
    each('feeds', function (x, p) {
      if (!has(CLASSES, x.class)) bad(p + '.class', 'must be one of ' + CLASSES.join(', '));
      if (!has(VANTAGES, x.vantage)) bad(p + '.vantage', 'must be one of ' + VANTAGES.join(', '));
      if (x.looks !== undefined && !Array.isArray(x.looks)) bad(p + '.looks', 'must be an array');
      arr(x.looks).forEach(function (l, i) {
        var q = p + '.looks[' + i + ']';
        if (!isObj(l)) { bad(q, 'must be an object'); return; }
        scope(l.scope, q + '.scope');
        if (stamp(l.at) < 0) bad(q + '.at', 'must be a UTC timestamp like 2026-12-01T12:00:00Z');
        if (!has(AGGREGATES, l.aggregate)) bad(q + '.aggregate', 'must be a CycloneDX aggregate value: ' + AGGREGATES.join(', '));
        words(l.states, USE_STATES.concat(ASSET_ATTRS), q + '.states');
        words(l.types, TYPES, q + '.types');
      });
    });
    each('assets', function (x, p) {
      if (!has(TYPES, x.type)) { bad(p + '.type', 'must be one of ' + TYPES.join(', ')); return; }
      if (x.bits !== undefined && !isInt(x.bits)) bad(p + '.bits', 'must be a whole number of bits');
      if (x.type === 'algorithm') { if (!isStr(x.family)) bad(p + '.family', 'must be a non-empty string: the algorithm family, by its published name'); }
      if (x.type === 'protocol') {
        if (!isStr(x.protocol)) bad(p + '.protocol', 'must be a non-empty string: the protocol type, such as tls or ssh');
        if (x.suites !== undefined && !Array.isArray(x.suites)) bad(p + '.suites', 'must be an array');
        arr(x.suites).forEach(function (s, i) {
          var q = p + '.suites[' + i + ']';
          if (!isObj(s)) { bad(q, 'must be an object'); return; }
          if (!isStr(s.name)) bad(q + '.name', 'must be a non-empty string: the cipher suite, by its published name');
          arr(s.algorithms).forEach(function (a, j) { assetRef(a, 'algorithm', q + '.algorithms[' + j + ']', 'an algorithm'); });
          if (s.algorithms !== undefined && !Array.isArray(s.algorithms)) bad(q + '.algorithms', 'must be an array');
        });
        if (x.algorithms !== undefined && !Array.isArray(x.algorithms)) bad(p + '.algorithms', 'must be an array');
        arr(x.algorithms).forEach(function (a, j) { assetRef(a, 'algorithm', p + '.algorithms[' + j + ']', 'an algorithm'); });
      }
      if (x.type === 'certificate') {
        time(x.notBefore, p + '.notBefore'); time(x.notAfter, p + '.notAfter');
        assetRef(x.signatureAlgorithm, 'algorithm', p + '.signatureAlgorithm', 'an algorithm');
        assetRef(x.subjectKey, 'key', p + '.subjectKey', 'a key');
        assetRef(x.issuerCert, 'certificate', p + '.issuerCert', 'a certificate');
        if (x.selfSigned !== undefined && typeof x.selfSigned !== 'boolean') bad(p + '.selfSigned', 'must be true or false');
      }
      if (x.type === 'key') {
        if (!has(MATERIAL, x.material)) bad(p + '.material', 'must be a CycloneDX related crypto material type: ' + MATERIAL.join(', '));
        assetRef(x.algorithm, 'algorithm', p + '.algorithm', 'an algorithm');
        assetRef(x.securedBy, '', p + '.securedBy', 'an asset');
        time(x.createdAt, p + '.createdAt'); time(x.activatedAt, p + '.activatedAt'); time(x.expiresAt, p + '.expiresAt');
        if (x.value !== undefined && !has(PUBLIC_MATERIAL, x.material)) bad(p + '.value', 'must not be carried: Keyoza knows a key by fingerprint, identifier, type, size and location, never by its material');
      }
    });
    each('uses', function (x, p) {
      if (!has(ids.places, x.place)) bad(p + '.place', 'is not a known place: ' + show(x.place));
      if (!has(ids.assets, x.asset)) bad(p + '.asset', 'is not a known asset: ' + show(x.asset));
      if (x.with !== undefined) refs(x.with, ids.assets, p + '.with', 'asset', false);
      if (x.protectYears !== undefined && !isInt(x.protectYears)) bad(p + '.protectYears', 'must be a whole number of years');
    });
    each('profiles', function (x, p) {
      if (!Array.isArray(x.rules)) { bad(p + '.rules', 'is required and must be an array'); return; }
      var seen = [];
      x.rules.forEach(function (r, i) {
        var q = p + '.rules[' + i + ']';
        if (!isObj(r)) { bad(q, 'must be an object'); return; }
        if (!isStr(r.id)) bad(q + '.id', 'must be a non-empty string'); else if (has(seen, r.id)) bad(q + '.id', 'is used twice: ' + r.id); else seen.push(r.id);
        if (sev(r.status) < 0) bad(q + '.status', 'must be one of acceptable, deprecated, legacy, disallowed');
        time(r.from, q + '.from'); time(r.until, q + '.until');
        if (!isObj(r.match)) { bad(q + '.match', 'must be an object that says which assets the rule is about'); return; }
        var n = 0;
        if (r.match.type !== undefined) { n++; if (!has(TYPES, r.match.type)) bad(q + '.match.type', 'must be one of ' + TYPES.join(', ')); }
        MATCH_LISTS.forEach(function (k) {
          var v = r.match[k]; if (v === undefined) return; n++;
          if (!Array.isArray(v)) { bad(q + '.match.' + k, 'must be an array of strings'); return; }
          v.forEach(function (s, j) { if (!isStr(s)) bad(q + '.match.' + k + '[' + j + ']', 'must be a non-empty string'); });
        });
        ['bitsBelow', 'bitsAtLeast'].forEach(function (k) { if (r.match[k] !== undefined) { n++; if (!isInt(r.match[k])) bad(q + '.match.' + k, 'must be a whole number of bits'); } });
        if (n === 0) bad(q + '.match', 'names nothing: give at least one of type, ' + MATCH_LISTS.join(', ') + ', bitsBelow, bitsAtLeast');
      });
    });
    function claimShape(x, p, timeKey) {
      var kind = has(ids.uses, x.subject) ? 'use' : has(ids.assets, x.subject) ? 'asset' : '';
      if (!kind) { bad(p + '.subject', 'is not a known use or asset: ' + show(x.subject)); return; }
      if (stamp(x[timeKey]) < 0) bad(p + '.' + timeKey, 'must be a UTC timestamp like 2026-12-01T12:00:00Z');
      if (kind === 'use') {
        if (!has(USE_STATES, x.attribute)) bad(p + '.attribute', 'for a use must be one of ' + USE_STATES.join(', '));
        else if (typeof x.value !== 'boolean') bad(p + '.value', 'must be true or false');
        return;
      }
      var t = typeOf[' ' + x.subject];
      if (t !== 'key' && t !== 'certificate') { bad(p + '.subject', 'claims about an asset are for keys and certificates: ' + x.subject + ' is neither'); return; }
      if (!has(ASSET_ATTRS, x.attribute)) bad(p + '.attribute', 'for a key or certificate must be one of ' + ASSET_ATTRS.join(', '));
      else if (x.attribute === 'owner') { if (!isStr(x.value)) bad(p + '.value', 'must be a non-empty string naming the owner'); }
      else if (typeof x.value !== 'boolean') bad(p + '.value', 'must be true or false');
    }
    arr(ds.claims).forEach(function (x, i) {
      var p = 'claims[' + i + ']';
      if (!isObj(x)) { bad(p, 'must be an object'); return; }
      if (!has(ids.feeds, x.feed)) bad(p + '.feed', 'is not a known feed: ' + show(x.feed));
      claimShape(x, p, 'observedAt');
    });
    arr(ds.adjudications).forEach(function (x, i) {
      var p = 'adjudications[' + i + ']';
      if (!isObj(x)) { bad(p, 'must be an object'); return; }
      if (!isStr(x.author)) bad(p + '.author', 'must be a non-empty string');
      claimShape(x, p, 'decidedAt');
    });
    secrets(ds, '', P);
    return P;
  }
  /* Never carry secrets: a dataset that appears to contain one is rejected, with the place it was seen. */
  function secrets(v, path, P) {
    if (typeof v === 'string') { if (v.indexOf('PRIVATE KEY-----') >= 0) P.push({ path: path, message: 'appears to contain a private key; Keyoza never carries key material' }); return; }
    if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) secrets(v[i], path + '[' + i + ']', P); return; }
    if (!isObj(v)) return;
    Object.keys(v).forEach(function (k) {
      var q = path === '' ? k : path + '.' + k;
      if (has(SECRET_KEYS, lower(k)) && isStr(v[k])) P.push({ path: q, message: 'appears to contain a secret (' + k + '); Keyoza never carries passwords, tokens or key material' });
      secrets(v[k], q, P);
    });
  }

  /* ---- the model shared by analysis and provenance ---- */
  function model(ds) {
    var M = { ds: ds, asOf: stamp(ds.meta.asOf), stale: (isInt(ds.meta.staleDays) ? ds.meta.staleDays : 30) * 86400, horizon: isInt(ds.meta.horizonDays) ? ds.meta.horizonDays : 365 };
    M.places = arr(ds.places); M.feeds = arr(ds.feeds); M.assets = arr(ds.assets); M.uses = arr(ds.uses); M.claims = arr(ds.claims);
    M.adjudications = arr(ds.adjudications); M.profiles = arr(ds.profiles); M.boundaries = arr(ds.boundaries); M.rings = arr(ds.rings);
    M.asset = function (id) { for (var i = 0; i < M.assets.length; i++) if (M.assets[i].id === id) return M.assets[i]; return null; };
    M.place = function (id) { for (var i = 0; i < M.places.length; i++) if (M.places[i].id === id) return M.places[i]; return null; };
    /* what an asset depends on directly, in field order */
    M.deps = function (a, own) {
      var out = [];
      if (a.type === 'protocol') { arr(a.suites).forEach(function (s) { arr(s.algorithms).forEach(function (x) { push(out, x); }); }); arr(a.algorithms).forEach(function (x) { push(out, x); }); }
      if (a.type === 'certificate') { [a.signatureAlgorithm, a.subjectKey, own ? undefined : a.issuerCert].forEach(function (x) { if (x !== undefined) push(out, x); }); }
      if (a.type === 'key') { [a.algorithm, a.securedBy].forEach(function (x) { if (x !== undefined) push(out, x); }); }
      return out;
    };
    /* everything reachable from the given roots, roots first, depth first, each once. own: stop at the issuer, whose keys are someone else's to keep */
    M.closure = function (roots, own) {
      var out = [];
      function walk(id) { if (has(out, id)) return; out.push(id); var a = M.asset(id); if (a) M.deps(a, own).forEach(walk); }
      roots.forEach(walk);
      return out;
    };
    M.roots = function (u) { var r = [u.asset]; arr(u.with).forEach(function (x) { push(r, x); }); return r; };
    M.reach = M.uses.map(function (u) { return M.closure(M.roots(u), false); });
    M.own = M.uses.map(function (u) { return M.closure(M.roots(u), true); });
    /* the places an asset is used in */
    M.placesOf = function (id) { var out = []; M.uses.forEach(function (u, i) { if (has(M.reach[i], id)) push(out, u.place); }); return out; };
    M.inScope = function (s, placeId) {
      if (s.all === true) return true;
      if (has(arr(s.places), placeId)) return true;
      var p = M.place(placeId), b = p ? p.boundary : undefined, guard = 0;
      while (b !== undefined && guard++ < 64) {
        if (has(arr(s.boundaries), b)) return true;
        var next = undefined; for (var i = 0; i < M.boundaries.length; i++) if (M.boundaries[i].id === b) next = M.boundaries[i].parent;
        b = next;
      }
      return false;
    };
    M.speaks = function (feed, look, attr) {
      if (look.states !== undefined) return has(look.states, attr);
      var v = VANTAGES.indexOf(feed.vantage); return v >= 0 && has(VANTAGE_STATES[v], attr);
    };
    /* the newest complete look by this feed that would have listed the thing: its time, or -1 */
    M.lookedAt = function (feed, attr, placeIds, type) {
      var best = -1;
      arr(feed.looks).forEach(function (l) {
        if (l.aggregate !== 'complete' || !M.speaks(feed, l, attr)) return;
        if (l.types !== undefined && !has(l.types, type)) return;
        var covered = false; placeIds.forEach(function (p) { if (M.inScope(l.scope, p)) covered = true; });
        if (covered) { var t = stamp(l.at); if (t > best) best = t; }
      });
      return best;
    };
    /* one answer for one question about one subject: every feed votes once, by its newest claim or by a complete look that did not list it */
    M.resolve = function (subject, attr, placeIds, type) {
      var yes = [], no = [], looked = [], texts = [], n = 0, fresh = 0, explicitNo = false;
      M.feeds.forEach(function (f) {
        var bt = -1, bv = null;
        M.claims.forEach(function (c) { if (c.subject === subject && c.attribute === attr && c.feed === f.id) { var t = stamp(c.observedAt); if (t >= bt) { bt = t; bv = c.value; } } });
        var t2;
        if (bt >= 0) { t2 = bt; if (attr === 'owner' || bv === true) { yes.push(f.id); if (attr === 'owner') push(texts, bv); } else { no.push(f.id); explicitNo = true; } }
        else { t2 = M.lookedAt(f, attr, placeIds, type); if (t2 < 0) return; no.push(f.id); looked.push(f.id); }
        n++; if (M.asOf - t2 <= M.stale) fresh++;
      });
      var mixed = (yes.length > 0 && no.length > 0) || texts.length > 1;
      var r = { state: n === 0 ? 'unknown' : mixed ? 'disputed' : yes.length > 0 ? 'yes' : 'no', proof: n === 0 ? 'noFeed' : mixed ? '' : yes.length > 0 || explicitNo ? 'reported' : 'looked',
        stale: n > 0 && fresh === 0, yes: yes, no: no, looked: looked, disputed: mixed, adjudicated: false };
      if (attr === 'owner') r.value = texts.length === 1 && !mixed ? texts[0] : '';
      var at = -1, pick = null;
      M.adjudications.forEach(function (j) { if (j.subject === subject && j.attribute === attr) { var t = stamp(j.decidedAt); if (t >= at) { at = t; pick = j; } } });
      if (pick) { r.adjudicated = true; r.proof = 'adjudicated'; r.state = pick.value === false ? 'no' : 'yes'; if (attr === 'owner') r.value = typeof pick.value === 'string' ? pick.value : ''; }
      return r;
    };
    /* a profile rule: does it speak about this asset, and when */
    M.matches = function (rule, a) {
      var m = rule.match, ok = true;
      if (m.type !== undefined && m.type !== a.type) return false;
      MATCH_LISTS.forEach(function (k, i) { if (m[k] !== undefined && !(typeof a[MATCH_FIELDS[i]] === 'string' && has(m[k], a[MATCH_FIELDS[i]]))) ok = false; });
      if (m.bitsBelow !== undefined && !(isInt(a.bits) && a.bits < m.bitsBelow)) ok = false;
      if (m.bitsAtLeast !== undefined && !(isInt(a.bits) && a.bits >= m.bitsAtLeast)) ok = false;
      return ok;
    };
    M.statusAt = function (profile, a, t) {
      var best = { status: 'unlisted', rule: '', term: '', source: '' };
      arr(profile.rules).forEach(function (r) {
        if (!M.matches(r, a)) return;
        if (r.from !== undefined && stamp(r.from) > t) return;
        if (r.until !== undefined && t >= stamp(r.until)) return;
        if (sev(r.status) > sev(best.status)) best = { status: r.status, rule: r.id, term: typeof r.term === 'string' ? r.term : '', source: typeof r.source === 'string' ? r.source : '' };
      });
      return best;
    };
    /* the next date on which this profile's verdict on this asset gets worse */
    M.nextChange = function (profile, a) {
      var now = sev(M.statusAt(profile, a, M.asOf).status), best = null;
      arr(profile.rules).forEach(function (r) {
        if (r.from === undefined || !M.matches(r, a)) return;
        var t = stamp(r.from); if (t <= M.asOf || sev(r.status) <= now) return;
        if (r.until !== undefined && stamp(r.until) <= t) return;
        if (!best || t < best.t || (t === best.t && sev(r.status) > sev(best.status))) best = { t: t, status: r.status, on: r.from, rule: r.id };
      });
      return best ? { status: best.status, on: best.on, rule: best.rule } : null;
    };
    /* the worst verdict any loaded profile gives any of these assets at time t */
    M.worst = function (idsList, t) {
      var w = { status: 'unlisted', profile: '', rule: '', asset: '' };
      idsList.forEach(function (id) {
        var a = M.asset(id); if (!a || (a.type !== 'algorithm' && a.type !== 'protocol')) return;
        M.profiles.forEach(function (p) { var s = M.statusAt(p, a, t); if (sev(s.status) > sev(w.status)) w = { status: s.status, profile: p.id, rule: s.rule, asset: id }; });
      });
      return w;
    };
    M.isSecret = function (a) { return a.type === 'key' && !has(PUBLIC_MATERIAL, a.material); };
    return M;
  }

  /* ---- analysis ---- */
  function analyze(ds) {
    var M = model(ds), asOf = M.asOf;
    function days(t) { return Math.floor((t - asOf) / 86400); }
    /* keys and certificates: who holds them, who owns them, is there a lifecycle record */
    var held = {};
    M.assets.forEach(function (a) {
      if (a.type !== 'key' && a.type !== 'certificate') return;
      var pl = M.placesOf(a.id);
      held[' ' + a.id] = { managed: M.resolve(a.id, 'managed', pl, a.type), owner: M.resolve(a.id, 'owner', pl, a.type), lifecycle: M.resolve(a.id, 'lifecycle', pl, a.type) };
    });
    /* uses: four states, a chain of dependence, a kind, a verdict and a score */
    var uses = M.uses.map(function (u, ui) {
      var R = M.reach[ui], OWN = M.own[ui], primary = M.asset(u.asset), type = primary ? primary.type : '';
      var st = {}; USE_STATES.forEach(function (s) { st[s] = M.resolve(u.id, s, [u.place], type); });
      var of = function (t) { return R.filter(function (id) { var a = M.asset(id); return a && a.type === t; }); };
      var protos = of('protocol'), algs = of('algorithm'), certs = of('certificate');
      var keys = OWN.filter(function (id) { var a = M.asset(id); return a && a.type === 'key'; }), ownCerts = OWN.filter(function (id) { var a = M.asset(id); return a && a.type === 'certificate'; });
      var now = M.worst(R, asOf), years = isInt(u.protectYears) ? u.protectYears : 0, later = years > 0 ? M.worst(R, asOf + years * 365 * 86400) : now;
      function cell(link, state, reason, assets) { return { link: link, state: state, reason: reason, assets: assets }; }
      var chain = [];
      /* protocol */
      if (!protos.length) chain.push(cell('protocol', 'na', '', []));
      else { var pw = M.worst(protos, asOf); chain.push(cell('protocol', sev(pw.status) > 0 ? 'weak' : 'yes', sev(pw.status) > 0 ? pw.status : '', protos)); }
      /* cipher suite */
      if (!protos.length) chain.push(cell('suite', 'na', '', []));
      else { var bare = protos.filter(function (id) { var a = M.asset(id); return !arr(a.suites).length && !arr(a.algorithms).length; }); chain.push(cell('suite', bare.length ? 'unknown' : 'yes', bare.length ? 'suitesUnknown' : '', bare.length ? bare : protos)); }
      /* algorithms */
      var blind = keys.filter(function (id) { return M.asset(id).algorithm === undefined; }).concat(certs.filter(function (id) { return M.asset(id).signatureAlgorithm === undefined; }));
      if (!algs.length || blind.length) chain.push(cell('algorithm', 'unknown', 'algorithmUnknown', blind));
      else { var aw = M.worst(algs, asOf); chain.push(cell('algorithm', sev(aw.status) > 0 ? 'weak' : 'yes', sev(aw.status) > 0 ? aw.status : '', algs)); }
      /* keys */
      var keyless = ownCerts.filter(function (id) { return M.asset(id).subjectKey === undefined; });
      var spent = keys.filter(function (id) { var t = stamp(M.asset(id).expiresAt); return t >= 0 && t < asOf; });
      if (keyless.length) chain.push(cell('key', 'unknown', 'keyUnknown', keyless));
      else if (!keys.length) chain.push(cell('key', 'na', '', []));
      else chain.push(cell('key', spent.length ? 'weak' : 'yes', spent.length ? 'expired' : '', spent.length ? spent : keys));
      /* certificate */
      var over = certs.filter(function (id) { var t = stamp(M.asset(id).notAfter); return t >= 0 && t < asOf; });
      var undated = certs.filter(function (id) { return stamp(M.asset(id).notAfter) < 0; });
      if (!certs.length) chain.push(cell('certificate', 'na', '', []));
      else if (over.length) chain.push(cell('certificate', 'weak', 'expired', over));
      else chain.push(cell('certificate', undated.length ? 'unknown' : 'yes', undated.length ? 'validityUnknown' : '', undated.length ? undated : certs));
      /* issuer */
      var orphan = certs.filter(function (id) { var a = M.asset(id); return a.issuerCert === undefined && a.selfSigned !== true; });
      if (!certs.length) chain.push(cell('issuer', 'na', '', []));
      else chain.push(cell('issuer', orphan.length ? 'unknown' : 'yes', orphan.length ? 'issuerUnknown' : '', orphan.length ? orphan : certs));
      /* where the key is kept */
      var secret = keys.filter(function (id) { return M.isSecret(M.asset(id)); });
      var out = secret.filter(function (id) { return held[' ' + id].managed.state === 'no'; });
      var lost = secret.filter(function (id) { return held[' ' + id].managed.state === 'unknown'; });
      var argued = secret.filter(function (id) { return held[' ' + id].managed.state === 'disputed'; });
      if (!secret.length) chain.push(cell('store', 'na', '', []));
      else if (out.length) chain.push(cell('store', 'weak', 'outsideStore', out));
      else if (lost.length) chain.push(cell('store', 'unknown', 'keyLocationUnknown', lost));
      else chain.push(cell('store', argued.length ? 'unknown' : 'yes', argued.length ? 'storeDisputed' : '', argued.length ? argued : secret));
      var first = -1, firstUnknown = -1;
      chain.forEach(function (c, i) { if ((c.state === 'weak' || c.state === 'unknown') && first < 0) first = i; if (c.state === 'unknown' && firstUnknown < 0) firstUnknown = i; });
      /* the kind: the most serious gap that applies */
      var D = st.declared.state, inUse = st.observed.state === 'yes' || st.enabled.state === 'yes', seen = inUse || st.present.state === 'yes';
      var kind = 'inventoried', reason = '', about = '';
      var loose = '';
      OWN.forEach(function (id) {
        var a = M.asset(id); if (loose !== '' || !a || !(a.type === 'certificate' || M.isSecret(a))) return;
        var h = held[' ' + id];
        if (h.managed.state === 'no') { loose = 'outsideStore'; about = id; } else if (h.owner.state === 'no') { loose = 'noOwner'; about = id; } else if (h.lifecycle.state === 'no') { loose = 'noLifecycle'; about = id; }
      });
      var anyNo = false, argue = false;
      ['present', 'enabled', 'observed'].forEach(function (s) { if (st[s].state === 'no') anyNo = true; });
      USE_STATES.forEach(function (s) { if (st[s].state === 'disputed') argue = true; });
      if (seen && D !== 'yes') { kind = 'undeclared'; reason = inUse ? 'inUseNotDeclared' : 'presentNotDeclared'; about = ''; }
      else if (loose !== '') { kind = 'unmanaged'; reason = loose; }
      else if (firstUnknown >= 0) { kind = 'unknownLink'; reason = chain[firstUnknown].reason; about = chain[firstUnknown].assets.length ? chain[firstUnknown].assets[0] : ''; }
      else if (!seen) { kind = 'unconfirmed'; reason = D !== 'yes' ? 'noClaims' : anyNo ? 'declaredNotFound' : 'nothingCouldConfirm'; }
      else if (argue) { kind = 'disputed'; reason = 'sourcesDisagree'; }
      /* the score: where the chain breaks, what the profiles say now and at the end of protection, in use or not, how exposed the place is, how long it must hold */
      var place = M.place(u.place), rank = -1;
      if (place && place.ring !== undefined) M.rings.forEach(function (r) { if (r.id === place.ring && isInt(r.rank)) rank = r.rank; });
      var W = rank < 0 ? 3 : RING_WEIGHT[rank > 4 ? 4 : rank];
      var V = statusWeight(now.status), H = statusWeight(later.status) - 2; if (H > V) V = H;
      var K = kindWeight(kind), L = years >= 10 ? 3 : years >= 5 ? 2 : years >= 1 ? 1 : 0;
      var score = K + V > 0 ? (K + V + (inUse ? 2 : 0)) * W + L : 0;
      var next = null;
      R.forEach(function (id) {
        var a = M.asset(id); if (!a || (a.type !== 'algorithm' && a.type !== 'protocol')) return;
        M.profiles.forEach(function (p) { var c = M.nextChange(p, a); if (c && (!next || stamp(c.on) < stamp(next.on))) next = { status: c.status, on: c.on, rule: c.rule, profile: p.id, asset: id }; });
      });
      return { id: u.id, place: u.place, asset: u.asset, with: arr(u.with), purpose: typeof u.purpose === 'string' ? u.purpose : '', protects: typeof u.protects === 'string' ? u.protects : '', protectYears: years,
        states: st, chain: chain, first: first, reach: R, kind: kind, reason: reason, about: about, inUse: inUse,
        verdict: { status: now.status, profile: now.profile, rule: now.rule, asset: now.asset, atEnd: later.status, atEndProfile: later.profile, atEndAsset: later.asset, outlived: sev(later.status) > sev(now.status), next: next },
        exposure: { ring: place && typeof place.ring === 'string' ? place.ring : '', rank: rank, weight: W }, score: score };
    });
    /* assets: verdicts by profile, what they hold up, and the dates that matter */
    var timeline = [];
    var assets = M.assets.map(function (a) {
      var o = { id: a.id, type: a.type, name: typeof a.name === 'string' ? a.name : a.id, uses: [], places: [], dependsOn: M.closure([a.id], false).slice(1), falls: { assets: [], uses: [], places: [] }, verdicts: [], disagree: false };
      M.uses.forEach(function (u, i) { if (has(M.reach[i], a.id)) { o.uses.push(u.id); push(o.places, u.place); } });
      /* what falls if this falls: every asset that reaches it, every use that reaches it, every place those uses are in */
      M.assets.forEach(function (b) { if (b.id !== a.id && has(M.closure([b.id], false), a.id)) o.falls.assets.push(b.id); });
      o.falls.uses = o.uses.slice(); o.falls.places = o.places.slice();
      if (a.type === 'algorithm' || a.type === 'protocol') {
        var said = [];
        M.profiles.forEach(function (p) {
          var s = M.statusAt(p, a, asOf), nx = M.nextChange(p, a);
          o.verdicts.push({ profile: p.id, status: s.status, term: s.term, rule: s.rule, source: s.source, next: nx });
          if (s.status !== 'unlisted') push(said, s.status);
          if (nx) timeline.push({ on: nx.on, days: days(stamp(nx.on)), what: 'retires', subject: a.id, profile: p.id, status: nx.status, rule: nx.rule });
        });
        o.disagree = said.length > 1;
      }
      if (a.type === 'key' || a.type === 'certificate') {
        var h = held[' ' + a.id]; o.managed = h.managed; o.owner = h.owner; o.lifecycle = h.lifecycle;
        var end = a.type === 'key' ? a.expiresAt : a.notAfter;
        if (stamp(end) >= 0) timeline.push({ on: end, days: days(stamp(end)), what: a.type === 'key' ? 'keyExpires' : 'certificateExpires', subject: a.id, profile: '', status: '', rule: '' });
      }
      return o;
    });
    timeline.sort(function (x, y) { var a = stamp(x.on), b = stamp(y.on); if (a !== b) return a - b; if (x.what !== y.what) return x.what < y.what ? -1 : 1; if (x.subject !== y.subject) return x.subject < y.subject ? -1 : 1; return x.profile < y.profile ? -1 : x.profile > y.profile ? 1 : 0; });
    /* places: which vantage points looked, when, and how completely */
    var places = M.places.map(function (p) {
      var mine = []; uses.forEach(function (u) { if (u.place === p.id) mine.push(u.id); });
      var full = 0, part = 0;
      var coverage = VANTAGES.map(function (v) {
        var state = 'none', at = -1, atText = '', feeds = [];
        M.feeds.forEach(function (f) {
          if (f.vantage !== v) return;
          arr(f.looks).forEach(function (l) {
            if (!M.inScope(l.scope, p.id)) return;
            push(feeds, f.id); if (l.aggregate === 'complete') state = 'full'; else if (state === 'none') state = 'partial';
            var t = stamp(l.at); if (t > at) { at = t; atText = l.at; }
          });
          /* a feed that says something about a use here without declaring a look has looked, to an unstated depth */
          M.claims.forEach(function (c) { if (c.feed === f.id && (has(mine, c.subject))) { push(feeds, f.id); if (state === 'none') state = 'partial'; var t = stamp(c.observedAt); if (t > at) { at = t; atText = c.observedAt; } } });
        });
        if (state === 'full') full++; if (state === 'partial') part++;
        return { vantage: v, state: state, at: atText, stale: at >= 0 && asOf - at > M.stale, feeds: feeds };
      });
      var rank = -1; if (p.ring !== undefined) M.rings.forEach(function (r) { if (r.id === p.ring && isInt(r.rank)) rank = r.rank; });
      var score = 0; uses.forEach(function (u) { if (u.place === p.id && u.score > score) score = u.score; });
      return { id: p.id, name: typeof p.name === 'string' ? p.name : p.id, type: typeof p.type === 'string' ? p.type : '', boundary: typeof p.boundary === 'string' ? p.boundary : '', ring: typeof p.ring === 'string' ? p.ring : '', rank: rank,
        ref: typeof p.ref === 'string' ? p.ref : '', coverage: coverage, uses: mine, state: mine.length ? 'inventoried' : full ? 'empty' : part ? 'partial' : 'uncovered', score: score };
    });
    /* findings, most serious first: uses with a gap or a verdict, and the places nobody looked at */
    var findings = [];
    uses.forEach(function (u) { if (u.score > 0) findings.push({ on: 'use', subject: u.id, kind: u.kind, reason: u.reason, verdict: u.verdict.status, score: u.score }); });
    places.forEach(function (p) { if (p.state === 'uncovered') findings.push({ on: 'place', subject: p.id, kind: 'uncovered', reason: '', verdict: '', score: 0 }); });
    findings.sort(function (x, y) { if (x.score !== y.score) return y.score - x.score; return x.subject < y.subject ? -1 : x.subject > y.subject ? 1 : 0; });
    /* where sources disagree */
    var disagreements = [];
    uses.forEach(function (u) { USE_STATES.forEach(function (s) { var r = u.states[s]; if (r.disputed) disagreements.push({ subject: u.id, attribute: s, yes: r.yes, no: r.no, adjudicated: r.adjudicated }); }); });
    assets.forEach(function (a) { if (a.managed) ASSET_ATTRS.forEach(function (s) { var r = a[s]; if (r.disputed) disagreements.push({ subject: a.id, attribute: s, yes: r.yes, no: r.no, adjudicated: r.adjudicated }); }); });
    var kinds = {}; KINDS.forEach(function (k) { kinds[k[0]] = 0; }); uses.forEach(function (u) { kinds[u.kind]++; });
    var verdicts = { unlisted: 0 }; STATUSES.forEach(function (s) { verdicts[s[0]] = 0; }); uses.forEach(function (u) { verdicts[u.verdict.status]++; });
    var states = {}; PLACE_STATES.forEach(function (s) { states[s] = 0; }); places.forEach(function (p) { states[p.state]++; });
    var cells = { full: 0, partial: 0, none: 0 }; places.forEach(function (p) { p.coverage.forEach(function (c) { cells[c.state]++; }); });
    var expired = 0, expiring = 0, retiring = 0;
    timeline.forEach(function (e) { if (e.what === 'retires') { if (e.days <= M.horizon) retiring++; } else if (e.days < 0) expired++; else if (e.days <= M.horizon) expiring++; });
    var open = 0; disagreements.forEach(function (d) { if (!d.adjudicated) open++; });
    var split = 0; assets.forEach(function (a) { if (a.disagree) split++; });
    var outlived = 0; uses.forEach(function (u) { if (u.verdict.outlived) outlived++; });
    return { ok: true, version: ENGINE_VERSION, contract: CONTRACT, asOf: ds.meta.asOf,
      summary: { places: places.length, assets: assets.length, uses: uses.length, feeds: M.feeds.length, claims: M.claims.length, profiles: M.profiles.length, findings: findings.length,
        kinds: kinds, verdicts: verdicts, placeStates: states, coverage: cells, disagreements: open, profileDisagreements: split, expired: expired, expiring: expiring, retiring: retiring, outlived: outlived, horizonDays: M.horizon },
      places: places, uses: uses, assets: assets, findings: findings, timeline: timeline, disagreements: disagreements,
      profiles: M.profiles.map(function (p) { return { id: p.id, name: typeof p.name === 'string' ? p.name : p.id, version: typeof p.version === 'string' ? p.version : '', published: typeof p.published === 'string' ? p.published : '',
        checkedAt: typeof p.checkedAt === 'string' ? p.checkedAt : '', checkedAgainst: typeof p.checkedAgainst === 'string' ? p.checkedAgainst : '', rules: arr(p.rules).length }; }) };
  }

  /* ---- provenance: everything that was said about one subject, untouched ---- */
  function provenance(ds, subject) {
    var M = model(ds), kind = '', places = [], type = '';
    M.uses.forEach(function (u) { if (u.id === subject) { kind = 'use'; places = [u.place]; var a = M.asset(u.asset); type = a ? a.type : ''; } });
    if (!kind) { var a = M.asset(subject); if (a && typeof subject === 'string') { kind = 'asset'; places = M.placesOf(subject); type = a.type; } }
    if (!kind && M.place(subject) && typeof subject === 'string') { kind = 'place'; places = [subject]; }
    if (!kind) return { ok: false, problems: [{ path: 'subject', message: 'is not a known use, asset or place: ' + show(subject) }] };
    var subjects = [subject];
    if (kind === 'place') M.uses.forEach(function (u) { if (u.place === subject) subjects.push(u.id); });
    var claims = [], adjudications = [], looks = [], rules = [];
    M.claims.forEach(function (c, i) { if (has(subjects, c.subject)) claims.push({ index: i, claim: c }); });
    M.adjudications.forEach(function (j, i) { if (has(subjects, j.subject)) adjudications.push({ index: i, adjudication: j }); });
    M.feeds.forEach(function (f) {
      arr(f.looks).forEach(function (l, i) {
        var covered = false; places.forEach(function (p) { if (M.inScope(l.scope, p)) covered = true; });
        if (covered && (kind === 'place' || l.types === undefined || has(l.types, type))) looks.push({ feed: f.id, vantage: f.vantage, index: i, look: l });
      });
    });
    if (kind === 'asset' && (type === 'algorithm' || type === 'protocol')) {
      var a2 = M.asset(subject);
      M.profiles.forEach(function (p) { arr(p.rules).forEach(function (r) { if (M.matches(r, a2)) rules.push({ profile: p.id, rule: r }); }); });
    }
    return { ok: true, subject: subject, kind: kind, places: places, claims: claims, adjudications: adjudications, looks: looks, rules: rules };
  }

  /* ---- one entry point, the same for both engines ---- */
  function run(request) {
    if (!isObj(request)) return { ok: false, problems: [{ path: '', message: 'the request must be an object with an op' }] };
    if (request.op === 'none') return { ok: true, version: ENGINE_VERSION, contract: CONTRACT };
    if (request.op !== 'validate' && request.op !== 'analyze' && request.op !== 'provenance') return { ok: false, problems: [{ path: 'op', message: 'must be one of none, validate, analyze, provenance' }] };
    var problems = validate(request.dataset);
    if (request.op === 'validate') return { ok: problems.length === 0, problems: problems };
    if (problems.length) return { ok: false, problems: problems };
    return request.op === 'analyze' ? analyze(request.dataset) : provenance(request.dataset, request.subject);
  }

  return {
    name: 'JavaScript', version: ENGINE_VERSION, contract: CONTRACT, run: run,
    validate: function (ds) { return run({ op: 'validate', dataset: ds }).problems; },
    analyze: function (ds) { return run({ op: 'analyze', dataset: ds }); },
    provenance: function (ds, subject) { return run({ op: 'provenance', dataset: ds, subject: subject }); },
    stamp: stamp,
    vocabulary: { types: TYPES, vantages: VANTAGES, vantageStates: VANTAGE_STATES, useStates: USE_STATES, assetAttributes: ASSET_ATTRS, aggregates: AGGREGATES, feedClasses: CLASSES, material: MATERIAL, publicMaterial: PUBLIC_MATERIAL,
      secretKeys: SECRET_KEYS, links: LINKS, cells: CELLS, resolved: RESOLVED, proofs: PROOFS, kinds: KINDS.map(function (k) { return { kind: k[0], weight: k[1] }; }), placeStates: PLACE_STATES, coverage: COVERAGE,
      statuses: STATUSES.map(function (s) { return { status: s[0], weight: s[1] }; }), ringWeight: RING_WEIGHT, reasons: REASONS, matchLists: MATCH_LISTS }
  };
});
