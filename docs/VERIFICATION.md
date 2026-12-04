# Verification

What was checked, against what, how, and what was not. Written for 0.1.0 on 2026-12-03; the engine and page checks were run again for 0.1.1 and 0.1.2 with the same counts. Every
number here was produced by the command beside it on that day; none was typed from memory.

"Model-written extract" below means: the source was fetched and read by a language model that was
asked specific questions about it, and the answers were used. No person compared the result with
the source line by line. Treat those rows as checked once, by a machine.

## References

| What | Checked against | How | Result |
|---|---|---|---|
| CycloneDX asset types, crypto property fields, related crypto material types, protocol types, aggregate values, `citations`, `properties`, `compositions`, `dependencies.provides` | `schema/bom-1.7.schema.json` in CycloneDX/specification at commit `268705713f7096049b94bff0ad7a069ed693c350` (cloned 2026-12-03) | Read from the schema file by script | The lists in `src/engine.js` are copies. 1.7 is the newest schema file in that repository on that day |
| Algorithm families, primitives, curves | `schema/cryptography-defs.json`, same commit, `lastUpdated` 2026-02-24 | `node tools/registry.mjs`, then `node tools/check-names.mjs` | 104 families, 246 curves in `registry/algorithms.json`. 274 names in the examples and profiles checked, 0 not found |
| Cipher suite names and values | IANA TLS Cipher Suites registry, page last updated 2026-11-05 | Model-written extract of the registry page; the seven are in `tools/cipher-suites.json` | All seven found, with the values recorded there |
| Exposure rings | Koveraage `src/engine.js` `CORE_RINGS`, commit `cc61fb9f08def3b6973c2c9945e10fdd88bf2594b15fdba42c393b5065d8dca6` | `python3 tools/check-family.py <koveraage/examples/data>` | 20 rings checked against Koveraage's ids and ranks, 0 problems |
| Shared ids with the family | Koveraage's four example datasets, same commit | Same command | 41 places share an id with Koveraage, 1 is Keyoza's own (`hsm:root`), 33 boundaries shared, disclaimers identical |

A difference worth knowing: five families in the registry file (`RSA-X931`, `ANSI-KDF`, `SSH-KDF`,
`TLS-PRF`, `SP800-56C`) are not in the 1.7 schema's `algorithmFamily` enumeration. A CBOM written
with one of them as `algorithmFamily` would not validate against 1.7. None of the examples uses one.
The `nist-sp800-131a-r2` and `nist-ir-8547` profiles name `RSA-X931` in rules.

## Policy profiles

| Profile | Source | How | What that leaves |
|---|---|---|---|
| `nist-sp800-131a-r2` | `NIST.SP.800-131Ar2.pdf` on nvlpubs.nist.gov; status from the CSRC page for Rev. 2 | Model-written extract, asked for statuses, key-size conditions, dates, table and section numbers | Not compared by a person. The CSRC page showed Rev. 3 only as an October 2024 draft. Two-key and three-key TDEA are not told apart. SHA-1 is carried as `legacy` although the document treats three uses differently |
| `nist-ir-8547` | `NIST.IR.8547.pdf` (2026) on nvlpubs.nist.gov | Model-written extract, asked for Tables 2 to 8, definitions and dates | Not compared by a person. The extract noted one garbled row label (RSA key establishment), placed from context. The publication date 2026-10-27 is from press coverage |
| `nsa-cnsa-2.0` | CNSA 2.0 FAQ version 2.1 (December 2024) on media.defense.gov | Two model-written extracts: the suite table, then verbatim sentences for each date | Not compared by a person. Two rules are marked `inferred`: the FAQ does not list classical public-key families or shorter AES keys one by one |
| `bsi-tr-02102-1` | The publisher's download page (version 2026-01, dated 2026-01-23, Classic McEliece notice); one secondary report, postquantum.com, 2026-02-11 | The PDF body could not be fetched; three attempts returned the download page | **Not checked against the guideline.** Three of four rules rest on the secondary report and have no section number. Key lengths, curves, hashes and parameter sets are absent |

## The engines

| Check | Command | Result |
|---|---|---|
| Both engines give the same answers, and the answers on record | `node test/conformance.mjs` | 14 fixtures, 558 requests, 1116 checks, 0 failures; engines: JavaScript 0.1.2, WebAssembly 0.1.2 |
| The schema accepts the examples | Python `jsonschema`, Draft 2020-12, on `examples/data/*.json` | 0 errors in the four examples |
| Documented datasets validate | `node tools/check-docs.mjs` | 2 datasets in the documents, 0 that do not validate |
| The ontology page has every word in the code | `node tools/ontology.mjs --check` | 124 words and 57 sentences checked, 0 missing |

The 14 fixtures are the four examples with their profiles attached, the same four with none, and
six files in `test/fixtures/`: empty, not a dataset, wrong version, minimal, malformed (80
problems, including every secret check) and semantics (the branches the examples do not reach).
The WebAssembly binary is 227,379 bytes.

Not reached by any fixture: the reason `storeDisputed` as the reported reason of a use (the state
occurs in the semantics fixture, and a more serious reason takes precedence there).

## CycloneDX

| Check | Command | Result |
|---|---|---|
| Round trip: read, validate, write, compare | `node test/cyclonedx.mjs <spec>/tools/src/test/resources/1.7/valid-cryptography-*-1.7.json` | 7 BOMs (the repository's own sample and the specification's six 1.7 cryptography examples), 109 checks, 0 failures |
| What is written is valid CycloneDX 1.7 | `python3 tools/validate-cyclonedx.py <spec>/schema …` on the 7 round-trip outputs and on the merged CBOMs written from the four examples | 11 of 11 valid |
| A written CBOM reads back | `KeyozaCycloneDX.read` on each of the four merged example CBOMs | 32, 33, 23 and 22 assets read back; 0 validation problems in each |

Secret values dropped and reported: 1 in the repository's sample, 1 in the specification's
`valid-cryptography-full-deprecated-1.7.json`.

The first run of the schema check on the example CBOMs failed, usefully: the examples used curve
names without their group (`P-256`), and the writer emitted duplicate compositions. The examples now
use the identifiers the schema accepts (`nist/P-256`, `other/Curve25519`, `other/Ed25519`) and the
writer no longer repeats a composition.

Not checked: XML and Protocol Buffers BOMs (not read at all); BOMs older than 1.6 (the reader does
not look at `specVersion`); a merged CBOM opened in any other CycloneDX tool.

## The page

| Check | Command | Result |
|---|---|---|
| The single-file page, opened from disk with `file://` | `python3 tools/shots.py file://…/dist/keyoza.html <dir>` (headless Chrome) | 41 page states, 0 that did not draw, 0 console errors, engines seen: JavaScript, WebAssembly |
| Every view looked at | The screenshots from that run, read one by one | All eight views, Rings in 2D and 3D, and a selection in Dependence, for the examples. Three defects found and fixed: the 3D blocks were drawn near-to-far, ring labels overlapped, and Lifecycle labels ran off the canvas |

The 41 states are the four examples × eight views, plus Rings in 2D and a selected asset in
Dependence for each, plus one run forced to the JavaScript engine.

Not checked: any browser other than Chrome; a phone-sized screen; a screen reader; a strict
content security policy; dragging the 3D view (the code path is the same draw call).

## What a fresh model could do with the skill

The done-check: give the skill and `llms.txt`, and nothing else, to a model that has never seen
Keyoza; have it build a dataset for a described environment and explain the result; then run its
dataset through the validator. The model was told to read one file holding the two documents, to
open nothing else, to run nothing and to fetch nothing. It was run twice, on 2026-12-03.

| Round | Skill | Its dataset | Its reading |
|---|---|---|---|
| 1 | As first written: rules and vocabulary, with the field shapes left to the linked contract | **18 validation problems.** It had to guess the contract version field, the shape of a look's scope, feed classes, material types and the shape of `with` | The kinds it expected were right in outline. It listed 31 points where the documents left it guessing |
| 2 | Rewritten to stand alone: a complete worked dataset, every shape and enumeration, the order of kinds, place states | **0 validation problems, first attempt.** | It predicted the kind of all three uses correctly (`undeclared`, `unmanaged`, `unknownLink`) and the place state of the unlooked-at server (`empty`, with three coverage cells at `none`), and phrased the absence correctly: "I cannot say db01 has no encryption at rest; no feed could tell us." It guessed the reason of the unknown link as `issuerUnknown`; the engine reports `algorithmUnknown`, the first unknown link in chain order, and it said it could not tell which |

Round 2 still listed 26 points of doubt. The ones that could change an answer were added to the
skill after the round and have **not** been re-tested: the reason codes and which unknown link is
reported, the score formula, the primitive names, and what a look with no `types` means. The rest
are modelling questions the skill does not settle (one use per protocol version or per suite; which
RSA family when a source only says "RSA"; how to record an unsourced belief) and are in
[NEXT.md](NEXT.md).

What this shows and does not: one model, one scenario, two runs. The links in `llms.txt` were not
live, so the test was of the skill alone. `llms.txt` is an index and teaches nothing by itself.

## Not verified, and what needs the author

- **The live site: checked on 2026-12-03 after Pages was turned on, with 0.1.0.** In headless
  Chrome against `cablepull.github.io/keyoza`: the project page loaded with 14 images, none broken,
  no console errors and no failed requests, and showed the release hash from `releases.json`; its
  17 same-site links all returned 200. `app/`, `examples/modular.html` and `examples/cdn.html`
  each drew all 41 page states with 0 console errors on both engines. The CDN page loaded
  `dist/keyoza.js`, the 3D module, the four profiles, the registry and the four example datasets
  from jsDelivr at the full 64-character hash, so jsDelivr accepts this repository's SHA-256
  hashes. Looking at the CDN page found the defect fixed in 0.1.1: the Rings view had opened in
  2D. 0.1.1 was then opened on the live site from the CDN at its own hash: the Rings view opened in
  3D on both the CDN and the modular page, with no console errors. That look found two 2D labels
  still overlapping, fixed in 0.1.2. 0.1.2 was checked from disk (41 states, 0 errors, and the 2D
  rings screenshot read). Whether 0.1.2 was also opened on the live site is in the release notes
  of whatever follows it; at the time of this commit it had not been.
- **The Mermaid diagrams** in `INTERACTIONS.md` were not rendered. An attempt to parse them with the
  Mermaid library in a headless browser was not permitted in the build environment.
- **Trademarks** for the name Keyoza were not checked. npm: `keyoza` was not in the registry on
  2026-12-03. GitHub: a repository search found no other repository of that name. One web search
  found no security company of that name.
- **The profiles**, as the table above says. The BSI profile most of all.
- **Licence review.** The licence text is PolyForm Noncommercial 1.0.0, copied from Koveraage with
  the notice line changed. No lawyer has looked at this repository.
