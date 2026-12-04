# Releases

Every feature Keyoza has released, by version, each version keyed to the commit that is that
release. A commit hash is the release: there are no tags and no GitHub releases, and the CDN serves
any commit. This repository uses SHA-256 object names, so a full hash is 64 characters.

```
https://cdn.jsdelivr.net/gh/cablepull/keyoza@<commit>/dist/keyoza.js
```

To see any release running, open `https://cablepull.github.io/keyoza/examples/cdn.html?v=<version>`.
The machine-readable list is [`docs/releases.json`](docs/releases.json). Decisions behind the
features are in [`docs/adr/`](docs/adr/README.md). How to cut a release is in
[`docs/RELEASING.md`](docs/RELEASING.md).

| Version | Date | Commit | Licence | In one line |
|---|---|---|---|---|
| [0.1](#01-what-do-we-depend-on-and-how-do-we-know) | 2026-12-04 | [`97c49fc`](https://github.com/cablepull/keyoza/commit/97c49fc5f71e28815bdfb082f8b7394f014b0431fd6f0140db2dacf86934a826) (0.1.2) | PolyForm Noncommercial 1.0.0 | A use and its seven-link chain, four states kept apart, coverage with proof of absence, verdicts from dated profiles, CycloneDX 1.7 in and out, two engines, 2D and 3D |

---

## 0.1: what do we depend on, and how do we know

**0.1.2** (2026-12-04), commit `97c49fc5f71e28815bdfb082f8b7394f014b0431fd6f0140db2dacf86934a826`. The 2D label change in 0.1.1 was not enough: on the live site three places that sit close together still had their labels on top of each other. A label that would land on one already drawn now moves along until it is clear. No change to the contract or to the engines' answers; the engines report 0.1.2.

**0.1.1** (2026-12-03), commit `45264a9f6e8145ae0a4ad5b722a8788df98eb4d02fb60df67b7f91d61837bcc8`. Found on the live site: on the modular and CDN pages the 3D form of the Rings view could settle for 2D without saying so, because a profile module arriving while the 3D module was still loading redrew the view. A redraw now waits for the module. In the 2D form, labels run outwards from the centre so neighbouring rings' labels do not collide. No change to the contract or to the engines' answers; the engines report 0.1.1.

**0.1.0** (2026-12-03), commit `4cf8682a0eb671337181c42c67d4413c5ce4bbaaed00752df9f2cb333934ba9d`. The first build.

**Contract and validation**
- Input contract `keyoza: "1"`: rings, boundaries, places, feeds with looks, assets, uses, claims,
  adjudications, profiles.
- A JSON schema generated from the engine's vocabulary.
- A validator in both engines that reports every problem at once, each with a path. Nothing is
  analysed until there are none.
- No secrets: a key of secret material with a value, a PEM private key marker in any string, or a
  field named like a secret holding a string, is rejected with its path.

**The analysis**
- The unit is a use: an asset in a place for a purpose, optionally with other assets.
- Four asset types, following CycloneDX: algorithm, certificate, protocol, key (related crypto
  material).
- Four states per use, resolved separately: declared, present, enabled, observed. Three more per
  key or certificate: managed, owner, lifecycle.
- Seven links per use, in order: protocol, suite, algorithm, key, certificate, issuer, store. Each
  is yes, weak, unknown or does not apply. The first weak or unknown link is named.
- Six kinds of use, most serious first: undeclared, unmanaged, unknownLink, unconfirmed, disputed,
  inventoried. Twenty reasons, each with a sentence.
- Absence with proof: a feed's silence counts only where it has a look whose CycloneDX aggregate is
  `complete`, over that place, for that state and asset type. Otherwise the answer is unknown.
- Coverage: four cells per place, one per vantage point (declared, found, held, observed): full,
  partial or none, with the date and whether it is stale. Four place states: inventoried, empty,
  partial, uncovered.
- Claims with feed and time; one vote per feed; disputed when they differ; adjudications that set
  the answer and keep the disagreement on record.
- Ranking by kind, verdict now and at the end of the protection period, whether in use, exposure
  ring and how long it must hold. The weights are in the vocabulary.
- What falls if an asset falls: other assets, uses and places.
- A timeline: certificate and key expiry, and the dates profiles change their verdicts.
- Provenance for any use, asset or place: claims, looks, adjudications, profile rules.

**Profiles**
- A verdict is a rule in a named, dated profile loaded as data: acceptable, deprecated, legacy,
  disallowed, with the profile's own term and where it says so. No rule is `unlisted`.
- Rules match by type, family, primitive, protocol, version, parameter set, mode and bit length,
  and can hold from or until a date. Profiles are evaluated on the dataset date and at the end of
  each use's protection period.
- Four profile modules: NIST SP 800-131A Rev. 2, NIST IR 8547 (final, October 2026), NSA CNSA 2.0
  (FAQ version 2.1), BSI TR-02102-1 (2026-01; not checked against the guideline, and marked so).
- Profiles can be switched on and off in the page. Assets on which loaded profiles disagree are
  marked.

**CycloneDX**
- Reads CycloneDX JSON CBOMs: one BOM is one feed looking at one place. Checked against the 1.7
  schema.
- Writes one merged CBOM in CycloneDX 1.7 and a sidecar. Looks become compositions, claims become
  citations attributed to feeds, and states, coverage and verdicts become `keyoza:*` properties.
- Everything a BOM carried is written back. The value of secret key material is dropped on reading
  and reported with its JSON pointer.

**Engines**
- A JavaScript reference engine and a Rust engine compiled to WebAssembly, with one interface:
  `run({ op, dataset, subject })` for `none`, `validate`, `analyze`, `provenance`.
- One conformance suite for both. Automatic fallback to JavaScript. The engine in use is shown in
  the header and can be switched.

**The page**
- Eight views: Coverage, Findings, Chains, Dependence, Lifecycle, Profiles, Rings (2D and 3D),
  Sources. A side panel with everything said about the selection.
- The 3D form of Rings is an optional module with one meaning; a place nobody looked at is a wire
  frame. Every 3D view has a 2D form.
- Open a Keyoza dataset or a CycloneDX CBOM from a file.
- Exports: merged CBOM, sidecar, provenance CSV, a CSV of any view, evidence gaps for Tempora.
- Deep links to dataset, view, selection, mode, profiles and engine.
- Links out to Topoyaki, Koveraage and Whoamami from `meta.pivots`.

**Distribution**
- `dist/keyoza.js` (both engines inside), with modules beside it fetched on demand:
  `keyoza-3d.js`, `profiles/<id>.json`, `registry/algorithms.json`.
- `dist/keyoza.html`: everything in one page, runs from disk with no network.
- No npm package, no tags. jsDelivr pinned to the full commit hash.

**Examples and documents**
- Four simulated environments, sharing ids with the family: Dashi Labs, Miso Mutual, Umami Assist,
  Tamago Water.
- Architecture decision records, UML in Mermaid, ontology with a machine-readable copy, input
  contract and schema, CycloneDX mapping, a guide for language models, `llms.txt`, and two skills:
  `keyoza` and `keyoza-family`.
