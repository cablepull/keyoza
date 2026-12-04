# 6. Every verdict comes from a named, dated profile

- Status: accepted
- Date: 2026-12-03

## Context

Whether an algorithm is weak, deprecated or quantum-vulnerable depends on who is asked and when. The answers changed during this build: NIST published the final IR 8547 on 2026-10-27. A library with opinions built in would have been wrong on the day it shipped.

## Decision

Keyoza holds no opinion on any algorithm. A **profile** is data: a published document restated as rules, with its version, publication date, the date and source it was checked against, and for each rule the document's own term and where it says so. A rule matches assets by type, family, primitive, protocol, version, parameter set, mode and bit length, gives one of four statuses (`acceptable`, `deprecated`, `legacy`, `disallowed`), and may hold only `from` or `until` a date. The engine evaluates profiles as of the dataset date and again at the end of each use's protection period. No rule means `unlisted`, which is not approval. Profiles are modules loaded on demand; a dataset names the ones it wants in `meta.profiles`. Where profiles disagree the asset is marked.

## Alternatives rejected

- **A built-in list of weak algorithms.** It would be Keyoza's opinion, undated and unsourced.
- **Compliance reports against a framework.** Out of scope. A profile's verdicts are shown; a compliance report is not produced.

## Consequences

- With no profile loaded nothing is judged, and the page says so.
- A profile is only as good as its check. Each says how it was checked; the BSI profile says it was not checked against the guideline itself.
- The four statuses are Keyoza's; the profile's own word is always shown beside them.
- "Must hold past its retirement" (`outlived`) falls out of evaluating twice.
