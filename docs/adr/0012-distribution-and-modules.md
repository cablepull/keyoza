# 12. Distribution: a commit is a release, modules load on demand

- Status: accepted
- Date: 2026-12-03

## Context

Decided by the author on 2026-12-03: no npm, no tags, a SHA-256 repository, and GitHub Pages from `main` `/docs`.

## Decision

A release is a commit, identified by its full 64-character SHA-256 hash, recorded in RELEASES.md and docs/releases.json. No tags and no GitHub releases are created. The CDN is jsDelivr pinned to that hash. Built files and the WebAssembly binary are committed so the CDN can serve them. `dist/keyoza.js` holds both engines and the shell; beside it, fetched when first needed, are `keyoza-3d.js`, `profiles/<id>.json` and `registry/algorithms.json`. `dist/keyoza.html` has all of it inside and runs from disk with no network.

## Alternatives rejected

- **npm.** Ruled out by the author.
- **Tags.** Ruled out by the author; a tag can move, a hash cannot.

## Consequences

- The record of a release trails it by one commit, because a commit cannot contain its own hash.
- jsDelivr must accept a 64-character hash for this repository; this is checked when the first release is cut and recorded in docs/VERIFICATION.md.
