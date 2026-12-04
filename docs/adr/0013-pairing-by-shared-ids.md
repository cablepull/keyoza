# 13. Pairing with the family by shared ids

- Status: accepted
- Date: 2026-12-03

## Context

Keyoza pairs with Topoyaki, Whoamami, Koveraage and Tempora. The family shares ids and links, not code.

## Decision

A place's `id` and `ref` are the Topoyaki entity id, which is also the Koveraage asset id. Boundaries reuse Topoyaki's ids. Rings are Koveraage's. A key or credential asset can carry `ref` to the same credential in Whoamami. `meta.pivots` holds link templates per family member. The Sources view exports uncovered and partly covered vantage points in the shape of Tempora's `gaps` records. The examples reuse the family's four companies; `tools/check-family.py` checks the shared ids against Koveraage's examples.

## Alternatives rejected

- **A shared library or shared schema.** Each member stays independent and can be used alone.

## Consequences

- A shared id is a convention; nothing enforces it at run time.
- Tempora deep links are not generated: Keyoza gives Tempora gap records, not links.
