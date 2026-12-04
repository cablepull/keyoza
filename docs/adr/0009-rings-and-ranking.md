# 9. Exposure rings are Koveraage's, and ranking is explicit

- Status: accepted
- Date: 2026-12-03

## Context

How much a finding matters depends on where the chain is weakest, what it protects, for how long, and how exposed the place is. Koveraage already defines exposure rings.

## Decision

Keyoza defines no rings. A dataset carries `rings` copied from Koveraage by id, name and rank, and a place names one. The score of a use is `(kind weight + verdict weight + 2 if in use) × ring weight + longevity`, and 0 when there is neither a gap nor a verdict. Kind weights: undeclared 10, unmanaged 8, unknownLink 7, unconfirmed 4, disputed 2. Verdict weight is the larger of the weight now and the weight at the end of protection minus 2 (disallowed 6, legacy 4, deprecated 3). Ring weights by rank 0 to 4: 5, 4, 3, 2, 1; no ring is 3. Longevity is 3, 2 or 1 for at least 10, 5 or 1 years. All of it is in the engine's vocabulary and in docs/ontology.json.

## Alternatives rejected

- **Hard-coding Koveraage's rings in the engine.** That would be redefining them.
- **A risk score with hidden weights.** A ranking nobody can check is not worth showing.

## Consequences

- The numbers are judgments, written down so they can be argued with.
- A place with no ring is "exposure unknown" and is drawn in its own band.
