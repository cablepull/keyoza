# 1. A front end over one dataset

- Status: accepted
- Date: 2026-12-03

## Context

Keyoza is the fifth library in a family whose members each read one JSON document and draw it. The question here is "what cryptography do we depend on, where is it, and how do we know?" Answering it needs CBOMs, code and binary analysis, key services, certificate authorities and network observation. Each of those is somebody else's tool.

## Decision

Keyoza collects, stores and queries nothing. It does not scan, hold keys or test cryptography. It reads one dataset in a versioned input contract (`keyoza: "1"`), described by a JSON schema generated from the engine's vocabulary, and checked by a validator in both engines that reports every problem at once with a path to each. Nothing is drawn from a dataset that does not validate. Sources are handled by class (`feedClasses`), never by vendor: a new tool is a new export.

## Alternatives rejected

- **Scanning or connecting to key services directly.** It would make Keyoza a collector with credentials, which is the opposite of a page that can be opened from a file.
- **Vendor adapters in the library.** They age with every vendor release and make the library an integration project.

## Consequences

- Whoever exports the data owns its quality; Keyoza shows who said what and where sources disagree.
- The contract is the product boundary. A change to it is a version change.
- The page runs from disk with no network.
