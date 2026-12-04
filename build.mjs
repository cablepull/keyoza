// Builds dist/ and the published pages. No dependencies. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node build.mjs          (run `cargo build --release --target wasm32-unknown-unknown` in wasm/ first to refresh the module)
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const VERSION = '0.1.1';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const out = (p, t) => { mkdirSync(new URL(p.replace(/[^/]+$/, ''), import.meta.url), { recursive: true }); writeFileSync(new URL(p, import.meta.url), t); console.log(p, (Buffer.byteLength(t) / 1024).toFixed(0) + ' kB'); };
const NOTE = 'Copyright (c) 2026 Mehmet Yilmaz | PolyForm Noncommercial License 1.0.0 | https://github.com/cablepull/keyoza';

const built = new URL('wasm/target/wasm32-unknown-unknown/release/keyoza_engine.wasm', import.meta.url);
mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
if (existsSync(built)) copyFileSync(built, new URL('dist/keyoza-engine.wasm', import.meta.url));
const wasmFile = new URL('dist/keyoza-engine.wasm', import.meta.url);
const wasm = existsSync(wasmFile) ? readFileSync(wasmFile) : null;
if (!wasm) console.log('note: no WebAssembly engine built; the bundle will run on the JavaScript engine');
const png = (f) => existsSync(new URL(f, import.meta.url)) ? 'data:image/png;base64,' + readFileSync(new URL(f, import.meta.url)).toString('base64') : '';
const logo = png('docs/img/icon-64.png'), favicon = png('docs/img/icon-32.png');
const banner = `/*! keyoza ${VERSION} | ${NOTE} */\n`;
const start = `
/* One call: Keyoza.start(element, { datasets: [{ title, data }] }). Uses the embedded WebAssembly engine, or JavaScript if it will not load.
   Optional parts are modules beside this file, fetched when first needed: keyoza-3d.js (the 3D form of the rings view),
   profiles/<id>.json (a policy profile a dataset names in meta.profiles) and registry/algorithms.json (algorithm names). */
(function (root) {
  var B64 = '${wasm ? wasm.toString('base64') : ''}';
  var K = root.Keyoza;
  K.logo = '${logo}';
  var cs = typeof document !== 'undefined' ? document.currentScript : null;
  K.moduleBase = cs && cs.src ? cs.src.replace(/[^/]*$/, '') : '';
  K.set3DLoader(function (done) {
    if (!K.moduleBase) { done(false); return; }
    var s = document.createElement('script'); s.src = K.moduleBase + 'keyoza-3d.js'; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s);
  });
  K.profileLoader = function (id, done) {
    if (!K.moduleBase || typeof fetch !== 'function' || !/^[a-z0-9.-]+$/.test(id)) { done(null); return; }
    fetch(K.moduleBase + 'profiles/' + id + '.json').then(function (r) { return r.ok ? r.json() : null; }).then(done, function () { done(null); });
  };
  K.loadRegistry = function () { return K.moduleBase && typeof fetch === 'function' ? fetch(K.moduleBase + 'registry/algorithms.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null); };
  K.wasmBytes = function () { if (!B64) return null; var s = atob(B64), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  K.start = function (element, options) {
    options = options || {};
    if (!options.wasmBytes && options.engine !== 'javascript') { try { options.wasmBytes = K.wasmBytes(); } catch (e) { /* JavaScript engine */ } }
    if (!options.profiles && K.embeddedProfiles) options.profiles = K.embeddedProfiles;
    if (!options.registry && K.embeddedRegistry) options.registry = K.embeddedRegistry;
    return K.mount(element, options).ready;
  };
})(typeof self !== 'undefined' ? self : this);
`;
const bundle = banner + ['src/engine.js', 'src/wasm-engine.js', 'src/text.js', 'src/profiles.js', 'src/cyclonedx.js', 'src/shell.js'].map(read).join('\n') + start;
const three = `/*! keyoza ${VERSION}: 3D module | ${NOTE} */\n` + read('src/three.js');
out('dist/keyoza.js', bundle);
out('dist/keyoza-3d.js', three);

// the modules: policy profiles and the algorithm registry, as data beside the library
const profileFiles = readdirSync(new URL('profiles/', import.meta.url)).sort();
const profiles = {}; for (const f of profileFiles) { const p = JSON.parse(read('profiles/' + f)); profiles[p.id] = p; }
const registry = JSON.parse(read('registry/algorithms.json'));
for (const dir of ['dist/', 'docs/']) { for (const f of profileFiles) out(dir + 'profiles/' + f, read('profiles/' + f)); out(dir + 'registry/algorithms.json', read('registry/algorithms.json')); }

const order = ['dashi-labs', 'miso-mutual', 'umami-assist', 'tamago-water'];
const examples = readdirSync(new URL('examples/data/', import.meta.url)).sort().map((f) => JSON.parse(read('examples/data/' + f))).sort((a, b) => order.indexOf(a.meta.id) - order.indexOf(b.meta.id));
const safe = (t) => t.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const page = (script, data) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>keyoza</title>
<meta name="description" content="Keyoza: what cryptography do we depend on, where is it, and how do we know? A cryptography bill of materials, reconciled across what is declared, found, held and observed.">
<!-- keyoza ${VERSION} | ${NOTE} -->
${favicon ? `<link rel="icon" type="image/png" href="${favicon}">` : ''}
<style>html,body{margin:0;height:100%;background:#12100e}#app{height:100vh;height:100dvh}</style>
</head>
<body>
<div id="app"></div>
<noscript>Keyoza needs JavaScript.</noscript>
${script}
<script>
(function () {
  var params = {}; (location.hash || '').replace(/^#/, '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) params[p[0]] = decodeURIComponent(p[1] || ''); });
  function go(datasets, extra) {
    var o = { datasets: datasets, dataset: params.example, view: params.view, mode: params.mode, engine: params.engine, select: params.select, profileIds: params.profiles,
      onState: function (s) { try { history.replaceState(null, '', '#example=' + encodeURIComponent(s.dataset || '') + '&view=' + s.view + (s.select ? '&select=' + encodeURIComponent(s.select) : '') + (s.mode === '2d' ? '&mode=2d' : '')
        + (s.profiles ? '&profiles=' + encodeURIComponent(s.profiles) : '') + (params.engine ? '&engine=' + params.engine : '')); } catch (e) { /* file pages may refuse */ } } };
    for (var k in extra || {}) o[k] = extra[k];
    Keyoza.start(document.getElementById('app'), o).then(function (app) { window.keyozaApp = app; });
  }
  ${data}
})();
</script>
</body>
</html>
`;
const inline = 'go(' + safe(JSON.stringify(examples.map((d) => ({ title: d.meta.title, data: d })))) + ');';
const fetched = (prefix) => `Promise.all(${JSON.stringify(examples.map((d) => prefix + d.meta.id + '.json'))}.map(function (u) { return fetch(u).then(function (r) { return r.json(); }); }).concat([Keyoza.loadRegistry()])).then(function (list) { var reg = list.pop(); go(list.map(function (d) { return { title: d.meta.title, data: d }; }), reg ? { registry: reg } : {}); });`;
// 1. the single file: both engines, the 3D module, the profiles, the registry and the examples inside; runs from disk with no network
const embedded = `Keyoza.embeddedProfiles = ${safe(JSON.stringify(profiles))};\nKeyoza.embeddedRegistry = ${safe(JSON.stringify(registry))};`;
const single = page('<script>\n' + safe(bundle) + '\n' + safe(three) + '\n' + embedded + '\n</script>', inline);
out('dist/keyoza.html', single);
out('docs/app/index.html', single);
// 2. the library as GitHub Pages serves it: the 3D module, the profiles and the registry load on demand from beside it
out('docs/keyoza.js', bundle); out('docs/keyoza-3d.js', three);
for (const d of examples) out('docs/examples/data/' + d.meta.id + '.json', JSON.stringify(d) + '\n');
out('docs/examples/modular.html', page('<script src="../keyoza.js"></script>', fetched('data/')));
// 3. the examples from the CDN: the library, its modules and the example data all come from the commit that is the release.
//    examples/cdn.html shows the newest release in docs/releases.json; examples/cdn.html?v=0.1.0 shows that one.
out('docs/examples/cdn.html', page('', `var want = (location.search.match(/[?&]v=([^&]+)/) || [])[1];
  fetch('../releases.json').then(function (r) { return r.json(); }).then(function (list) {
    var rel = list.filter(function (x) { return x.version === want; })[0] || list[0];
    if (!rel) { document.getElementById('app').textContent = 'No release is on record yet.'; return; }
    var base = 'https://cdn.jsdelivr.net/gh/cablepull/keyoza@' + rel.commit + '/';
    var s = document.createElement('script'); s.src = base + rel.library;
    s.onload = function () {
      Promise.all(rel.examples.map(function (id) { return fetch(base + 'docs/examples/data/' + id + '.json').then(function (r) { return r.json(); }); }).concat([Keyoza.loadRegistry()]))
        .then(function (data) { var reg = data.pop(); go(data.map(function (d) { return { title: d.meta.title, data: d }; }), reg ? { registry: reg } : {}); document.title = 'keyoza ' + rel.version + ' from the CDN'; });
    };
    s.onerror = function () { document.getElementById('app').textContent = 'The CDN did not serve release ' + rel.version + ' (' + rel.commit.slice(0, 7) + ').'; };
    document.head.appendChild(s);
  });`));
out('docs/llms.txt', read('llms.txt'));
out('docs/dataset.schema.json', read('schema/dataset.schema.json'));
// 4. the vocabulary, generated from the code, for people and models
const E = require('./src/engine.js'), T = require('./src/text.js'), P = require('./src/profiles.js');
const words = {}; for (const k of Object.keys(T)) if (typeof T[k] !== 'function') words[k] = T[k];
out('docs/ontology.json', JSON.stringify({ keyoza: VERSION, engine: E.version, contract: E.contract, cyclonedx: require('./src/cyclonedx.js').specVersion, vocabulary: E.vocabulary, words,
  profiles: Object.values(profiles).map((p) => ({ id: p.id, name: p.name, document: p.document, version: p.version, published: p.published, checkedAt: p.checkedAt, checkedAgainst: p.checkedAgainst, rules: p.rules.length })),
  registry: { source: registry.source, sourceLastUpdated: registry.sourceLastUpdated, families: registry.families.length, curves: registry.curves.length } }, null, 1) + '\n');
// 5. the examples in numbers, so no document has to quote a count by hand
const rows = examples.map((d) => ({ d, a: E.analyze(P.attach(d, profiles).dataset) }));
const kinds = E.vocabulary.kinds.map((k) => k.kind);
out('docs/EXAMPLES.md', `# The examples, in numbers\n\nGenerated by \`build.mjs\` from the four example datasets with the JavaScript engine ${E.version} and the ${Object.keys(profiles).length} profiles in \`profiles/\`. Do not edit.\n\n`
  + '> ' + examples[0].meta.disclaimer + '\n\n'
  + '| Example | Places | Assets | Uses | Feeds | Claims | Findings | Open disagreements | Profile disagreements |\n|---|---|---|---|---|---|---|---|---|\n'
  + rows.map(({ d, a }) => `| [${d.meta.title}](app/#example=${d.meta.id}) | ${a.summary.places} | ${a.summary.assets} | ${a.summary.uses} | ${a.summary.feeds} | ${a.summary.claims} | ${a.summary.findings} | ${a.summary.disagreements} | ${a.summary.profileDisagreements} |`).join('\n')
  + '\n\n## Uses by kind\n\n| Example | ' + kinds.join(' | ') + ' |\n|---|' + kinds.map(() => '---|').join('') + '\n'
  + rows.map(({ d, a }) => `| ${d.meta.id} | ` + kinds.map((k) => a.summary.kinds[k]).join(' | ') + ' |').join('\n')
  + '\n\n## Places and coverage\n\nA place has four coverage cells, one per vantage point.\n\n| Example | Inventoried | Looked at, empty | Partly looked at | Uncovered | Cells: complete | partial | nobody looked |\n|---|---|---|---|---|---|---|---|\n'
  + rows.map(({ d, a }) => `| ${d.meta.id} | ${a.summary.placeStates.inventoried} | ${a.summary.placeStates.empty} | ${a.summary.placeStates.partial} | ${a.summary.placeStates.uncovered} | ${a.summary.coverage.full} | ${a.summary.coverage.partial} | ${a.summary.coverage.none} |`).join('\n')
  + '\n\n## Verdicts and dates\n\nVerdicts are the worst any loaded profile gives any algorithm or protocol a use rests on, as of the dataset date.\n\n| Example | Disallowed | Legacy | Deprecated | Acceptable | Unlisted | Outlive their algorithm | Expired | Expiring within the horizon |\n|---|---|---|---|---|---|---|---|---|\n'
  + rows.map(({ d, a }) => `| ${d.meta.id} | ${a.summary.verdicts.disallowed} | ${a.summary.verdicts.legacy} | ${a.summary.verdicts.deprecated} | ${a.summary.verdicts.acceptable} | ${a.summary.verdicts.unlisted} | ${a.summary.outlived} | ${a.summary.expired} | ${a.summary.expiring} |`).join('\n')
  + '\n\n## The top finding in each\n\n| Example | Use | Kind | Verdict | Score |\n|---|---|---|---|---|\n'
  + rows.map(({ d, a }) => { const f = a.findings[0]; return `| ${d.meta.id} | \`${f.subject}\` | ${f.kind} | ${f.verdict} | ${f.score} |`; }).join('\n')
  + '\n\n## What each example is for\n\n' + examples.map((d) => `- **${d.meta.title}.** ${d.meta.description}`).join('\n') + '\n');
