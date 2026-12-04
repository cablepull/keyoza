# 3. Declared, present, enabled and observed are four different facts

- Status: accepted
- Date: 2026-12-03

## Context

A library that can do 3DES is not a service that negotiates it. Inventories routinely merge "the vendor lists it", "it is in the binary", "configuration turns it on" and "it was seen on the wire" into one tick.

## Decision

Every use carries four states, each resolved separately from claims: `declared`, `present`, `enabled`, `observed`. Each is `yes`, `no`, `unknown` or `disputed`. Keys and certificates carry three more about how they are kept: `managed`, `owner`, `lifecycle`. The gap kinds come from the combination: in use and not declared is `undeclared`; declared and never confirmed is `unconfirmed`.

## Alternatives rejected

- **One "exists" flag.** It cannot express the two most useful findings.
- **A confidence score.** A number hides which fact is missing.

## Consequences

- Four vantage points map onto the states: declared feeds speak for declared, found for present and enabled, held for managed, owner and lifecycle, observed for observed. A look can narrow that.
- A use with nothing but a declaration is a finding, not a pass.
