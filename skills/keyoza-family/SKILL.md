---
name: keyoza-family
description: Use Keyoza (cryptography bill of materials) together with Topoyaki (system maps), Whoamami (access and identity), Koveraage (exposure and detection coverage) and Tempora (forensic timelines) through shared ids and links. Use when a cryptography question needs the system map, access routes, exposure or a case timeline, or when one of those needs to know what cryptography a thing depends on.
---

# Keyoza with the rest of the family

Five tools, five questions, no shared code. They join on ids.

| Tool | Question | What Keyoza takes from it | What Keyoza gives back |
|---|---|---|---|
| Topoyaki | What is there, and how is it bounded? | entity ids as place ids, boundary ids | what cryptography each entity depends on, and which entities nobody has looked at |
| Koveraage | Would we see it? | exposure rings (id, name, rank), asset ids | which exposed assets run undeclared or disallowed cryptography |
| Whoamami | Who can reach what? | credential ids, as a key asset's `ref` | whether a credential's key is managed, owned and tracked |
| Tempora | What happened, in what order? | nothing | evidence gaps: places and vantage points where no cryptographic record exists |

Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial License 1.0.0.

## The joins

- **Place.** Use the Topoyaki entity id as the Keyoza place `id` and set `ref` to the same id. It is
  also the Koveraage asset id. Reuse Topoyaki boundary ids so a look's scope means the same thing.
- **Ring.** Copy Koveraage's rings into `rings` as `{ id, name, rank }` and name one in
  `place.ring`. Keyoza defines no rings. Use the network axis: `internet` 0, `partner` 1,
  `foothold` 2, `internal` 3, `isolated` 4.
- **Credential.** A key, token or certificate that is also a credential in Whoamami: put the
  Whoamami id in the asset's `ref`.
- **Evidence gap.** Keyoza's Sources view exports gaps in the shape of Tempora's `gaps` records:
  `source` (`keyoza:<vantage>`), `entity` (the place's `ref`), `reason`, `cause` (`not-collected` or
  `incomplete`), and empty `t0` and `t1` to set to the case window.

## Links between pages

Put templates in `meta.pivots`:

```json
"pivots": [
  { "family": "topoyaki", "on": "place", "label": "Open in Topoyaki", "template": "https://cablepull.github.io/topoyaki/app/#example=<id>&select={ref}" },
  { "family": "koveraage", "on": "place", "label": "Open in Koveraage", "template": "https://cablepull.github.io/koveraage/app/#example=<id>&view=rings&select={ref}" },
  { "family": "whoamami", "on": "asset", "label": "Open in Whoamami", "template": "https://cablepull.github.io/whoamami/app/#example=<id>&select={ref}" }
]
```

To link into Keyoza from another tool:
`https://cablepull.github.io/keyoza/app/#example=<dataset id>&view=coverage&select=<place id>`.

## Working order

1. **Map first.** Topoyaki's entities and boundaries are the nouns. They become places.
2. **Exposure second.** Koveraage's rings say how exposed each place is. Copy them.
3. **Cryptography third.** In Keyoza, add feeds for the four vantage points and the uses they
   report. Read coverage before findings: an empty column is a finding.
4. **Cross-check with Koveraage.** A place Koveraage calls exposed and silent, where Keyoza shows
   undeclared or disallowed cryptography, is two gaps on one asset. Report them together.
5. **Access.** For an unmanaged key that is also a credential, open it in Whoamami to see what it
   can reach. That is the blast radius by access; Keyoza's `falls` is the blast radius by dependence.
6. **During a case.** When Tempora's timeline has a hole around a key or certificate (when was it
   issued, rotated, used), look the place up in Keyoza. If the held and observed columns are
   `none`, the record never existed, and the export gives the gap records. If they are `full`, the
   record should exist: go and find it.

## Things to keep straight

- Each tool validates its own dataset. A shared id is a convention; nothing enforces it. In the
  Keyoza repository `tools/check-family.py` checks the examples against Koveraage's.
- Koveraage asks whether an attack step would be seen. Keyoza asks what cryptography is there.
  Koveraage's "silent" (no telemetry) and Keyoza's "uncovered" (no vantage point looked) are
  different absences. Do not merge them.
- Keyoza gives Tempora gap records, not links. Keyoza has no events.
- The four example companies (Dashi Labs, Miso Mutual, Umami Assist, Tamago Water) share ids
  across the family. All are contrived.
