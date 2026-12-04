# Third-party notices

Keyoza's code has no third-party dependencies: none at run time, and none compiled into the
WebAssembly engine. The renderer, both engines, the CycloneDX reader and writer and the JSON reader
in the Rust engine are original to this project. The project icon was supplied by the author.

## Names and data copied from published references

**OWASP CycloneDX specification** (Apache License, Version 2.0,
<https://www.apache.org/licenses/LICENSE-2.0>; <https://github.com/CycloneDX/specification>).

- `registry/algorithms.json` (and its copies under `dist/` and `docs/`) is built by
  `tools/registry.mjs` from `schema/cryptography-defs.json`: algorithm family names, variant
  patterns, primitives and curve names. Names only; the file says so.
- The lists of asset types, related crypto material types, protocol types and aggregate values in
  `src/engine.js`, `wasm/src/lib.rs` and `tools/cipher-suites.json` are copied from
  `schema/bom-1.7.schema.json`.
- No CycloneDX schema or example file is included in this repository. The tests that use them take
  a path to a local copy.

CycloneDX is a project of the OWASP Foundation. Keyoza is not affiliated with or endorsed by OWASP
or CycloneDX.

**IANA TLS Cipher Suites registry** (<https://www.iana.org/assignments/tls-parameters/>).
`tools/cipher-suites.json` and the example datasets carry seven cipher suite names and values.

**Policy profiles.** The files in `profiles/` restate rules from documents published by NIST, the
NSA and the BSI. Each file names its document, version and source, and the rule's own term. The
documents belong to their publishers. A profile is Keyoza's reading of a document, not the document,
and carries no authority. Keyoza is not affiliated with or endorsed by NIST, the NSA or the BSI.

**Koveraage** (same author). The example datasets copy Koveraage's core exposure rings by id, name
and rank.

What was checked, against which source, and how, is in [docs/VERIFICATION.md](docs/VERIFICATION.md).
