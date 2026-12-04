# 11. Own renderer; 3D with one meaning

- Status: accepted
- Date: 2026-12-03

## Context

The family draws with its own code on Canvas 2D, with no runtime dependencies, and uses 3D only where it says something.

## Decision

Eight views. Canvas: Coverage (places by vantage point), Rings (exposure, 2D and 3D), Dependence (what rests on what and what falls), Lifecycle (what expires or is retired next). Documents: Findings, Chains, Profiles, Sources. One rule for every cell: presence is solid, absence is drawn (a crossed box), unknown is hatched; nothing is left blank. The 3D form of Rings is an optional module with one meaning: the ring is exposure, height is how much cryptography is known at a place. A place nobody looked at is a wire frame as tall as the tallest tower, so it cannot be read as a low one. Every 3D view has a 2D form.

## Alternatives rejected

- **A graph or 3D library.** Licence and size, and the family builds its own.
- **3D for the dependence graph.** Depth would carry no meaning there.

## Consequences

- The renderer is small and plain.
- Deep links carry dataset, view, selection, mode, profiles and engine.
