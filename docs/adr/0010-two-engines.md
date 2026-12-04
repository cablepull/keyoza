# 10. Two engines, one interface

- Status: accepted
- Date: 2026-12-03

## Context

The family runs a JavaScript reference engine and a Rust engine compiled to WebAssembly that must give the same answers.

## Decision

`src/engine.js` is the reference. `wasm/src/lib.rs` mirrors it, with its own JSON reader so the crate has no dependencies. Both answer one call, `run({ op, dataset, subject })`, with `none`, `validate`, `analyze` and `provenance`. `test/conformance.mjs` runs every operation against every subject of every example and fixture on both, and against answers on record. The page uses WebAssembly when it loads and JavaScript otherwise, and the header always names the engine in use; clicking it switches.

## Alternatives rejected

- **WebAssembly only.** A strict content security policy or an old browser would leave nothing.
- **Sharing code between the engines by transpiling.** Two independent implementations catch each other's mistakes; that is the point.

## Consequences

- Every engine change is made twice.
- The Rust JSON reader lists object keys in the order a JavaScript engine does, so problems come out in the same order.
