# Releasing and CDN use

## A release is a commit

Keyoza versions the way the rest of the family does: **the commit hash is the release.** No tags
and no GitHub releases are created. This repository uses the SHA-256 object format, so the full
hash is 64 characters. Every release is listed with its full hash in [../RELEASES.md](../RELEASES.md)
and [releases.json](releases.json). There is no npm package
([ADR 12](adr/0012-distribution-and-modules.md)).

## Using Keyoza from the CDN

```html
<div id="app" style="height:100vh"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/keyoza@<full-commit-hash>/dist/keyoza.js"></script>
<script>
  Keyoza.start(document.getElementById('app'), { datasets: [{ title: 'Mine', data: myDataset }] });
</script>
```

| Need | File, under the pinned commit |
|---|---|
| The library: both engines, the CycloneDX reader and writer, the shell | `dist/keyoza.js` |
| The 3D form of the rings view | `dist/keyoza-3d.js`, fetched by the library from beside itself the first time a 3D view is shown |
| A policy profile | `dist/profiles/<id>.json`, fetched when a dataset names it in `meta.profiles` |
| The algorithm registry | `dist/registry/algorithms.json`, fetched by `Keyoza.loadRegistry()` |
| Everything in one page, for use with no network | `dist/keyoza.html` |
| The WebAssembly engine alone | `dist/keyoza-engine.wasm` (already embedded in the library) |

Things to know:

- **The repository must be public.** jsDelivr's GitHub endpoint does not serve private repositories.
- **Pin the full commit hash**, never a branch.
- **Content security policy.** A strict policy needs `script-src` and `connect-src` for
  `cdn.jsdelivr.net`, and `'wasm-unsafe-eval'` for the WebAssembly engine. Without the latter the
  page runs on the JavaScript engine with the same results and says so in its header.

## Cutting a release

1. `node examples/generate.mjs` if the examples changed. `node tools/registry.mjs <path>` if the
   CycloneDX registry changed, then `node tools/check-names.mjs`.
2. `npm run wasm` if anything under `wasm/` changed. The binary is committed on purpose so the CDN
   can serve it.
3. Bump the version in `package.json`, `wasm/Cargo.toml`, `build.mjs`, `src/shell.js`,
   `src/engine.js` and `wasm/src/lib.rs`.
4. `node tools/schema.mjs`, `node build.mjs`, then `node test/conformance.mjs --update`,
   `node test/conformance.mjs` and `node test/cyclonedx.mjs`. Both engines must agree.
   `node tools/ontology.mjs --check`.
5. Open `dist/keyoza.html` from disk and look at every view.
6. Commit and push. **That commit is the release.** Note its full hash. Do not tag it.
7. In a second commit, record it: add the version to the top of `docs/releases.json` with the full
   hash, add it to the table and the notes in `RELEASES.md`. Commit and push.
   `docs/examples/cdn.html` and the project page read `releases.json` when they open, so they follow
   by themselves.
8. Check `https://cdn.jsdelivr.net/gh/cablepull/keyoza@<commit>/dist/keyoza.js` loads, and open
   `examples/cdn.html` on the site.

The record always trails the release by one commit, because a commit cannot contain its own hash.

## The project site

GitHub Pages serves `docs/` on `main`. `docs/.nojekyll` makes Pages serve files as they are.

| Page | What it is |
|---|---|
| `index.html` | The project page |
| `app/` | The single-file app, with the examples, profiles and registry inside |
| `examples/modular.html` | The library as Pages serves it, with modules loaded on demand |
| `examples/cdn.html` | The examples from the CDN: library, modules and data from the newest release in `releases.json`. `?v=<version>` shows that release. The project page's examples link here |
