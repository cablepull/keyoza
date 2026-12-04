# 4. Absence needs proof, and completeness is CycloneDX's word

- Status: accepted
- Date: 2026-12-03

## Context

"The discovery tool looked at this host and found no keys" is a finding. "No feed covered this host" is a gap in the dataset. Drawing the second as the first is the most dangerous thing an inventory can do. CycloneDX already has a vocabulary for how complete a BOM claims to be: the `aggregate` value of a composition.

## Decision

A feed declares its **looks**: where it looked (`scope`), when (`at`), and how completely, as a CycloneDX `aggregate` value carried verbatim. Only a look whose aggregate is `complete` turns silence into a `no`, and only for the states and asset types the look would have listed. Everything else is `unknown`, with the proof `noFeed`. Every place gets four coverage cells, one per vantage point: `full`, `partial` or `none`. A place with no look and no claim is `uncovered`; a place a complete look found nothing in is `empty`. Both are drawn, differently.

## Alternatives rejected

- **Treating a missing claim as "no".** That is the error this record exists to prevent.
- **A Keyoza scale of depth such as shallow, deep, full.** It would be a second vocabulary beside the one CBOMs already carry.

## Consequences

- Coverage is a view of its own, and it is the first view.
- A feed that will not say its look was complete proves no absence. That is correct and will look harsh.
- An uncovered place scores nothing, because nothing is known, and is listed among the findings all the same.
