# Interactions

UML in Mermaid, kept with the code. Update a diagram in the commit that changes what it shows.

## 1. Parts

```mermaid
flowchart LR
  subgraph Sources["Other people's tools (not Keyoza)"]
    D[CBOMs, SBOMs, records]:::src
    F[Code, binary, disk and config analysis]:::src
    H[Key services, HSMs, CAs, secret stores]:::src
    O[Network and run-time observation]:::src
  end
  X[An export step you own] --> DS[(One dataset, contract 1)]
  D --> X
  F --> X
  H --> X
  O --> X
  CDX[CycloneDX CBOM] -->|cyclonedx.read| DS
  PM[Profile modules] -->|profiles.attach| DS
  DS --> ENG{Engine: WebAssembly, or JavaScript}
  ENG --> AN[Analysis]
  AN --> SH[Shell: eight views and a side panel]
  REG[Registry module] -.names.-> SH
  T3[3D module] -.on demand.-> SH
  SH -->|cyclonedx.write| OUT[Merged CBOM + sidecar]
  SH --> CSV[CSV, provenance, Tempora gaps]
  classDef src fill:#1b1815,stroke:#37322b,color:#a39a8d
```

## 2. The dataset

```mermaid
classDiagram
  class Place {
    id
    name
    type
    boundary
    ring
    ref
  }
  class Feed {
    id
    class
    vantage
  }
  class Look {
    scope
    at
    aggregate
    states
    types
  }
  class Asset {
    id
    type
    name
    cdx
  }
  class Algorithm {
    family
    primitive
    parameterSet
    bits
    mode
    curve
  }
  class Protocol {
    protocol
    version
    suites
    algorithms
  }
  class Certificate {
    notBefore
    notAfter
    signatureAlgorithm
    subjectKey
    issuerCert
    selfSigned
  }
  class Key {
    material
    bits
    algorithm
    securedBy
    expiresAt
  }
  class Use {
    id
    purpose
    protects
    protectYears
  }
  class Claim {
    attribute
    value
    observedAt
    evidence
  }
  class Adjudication {
    attribute
    value
    author
    decidedAt
  }
  class Profile {
    id
    version
    published
    checkedAt
  }
  class Rule {
    status
    term
    source
    from
    until
    match
  }
  Asset <|-- Algorithm
  Asset <|-- Protocol
  Asset <|-- Certificate
  Asset <|-- Key
  Use --> Place : in
  Use --> Asset : of
  Use --> "0..*" Asset : with
  Protocol --> "0..*" Algorithm
  Certificate --> Algorithm : signed with
  Certificate --> Key : certifies
  Certificate --> Certificate : issued by
  Key --> Algorithm
  Feed "1" *-- "0..*" Look
  Claim --> Feed : said by
  Claim --> Use : about
  Claim --> Asset : about a key or certificate
  Adjudication --> Use
  Adjudication --> Asset
  Profile "1" *-- "1..*" Rule
  Rule ..> Algorithm : matches
  Rule ..> Protocol : matches
```

## 3. Starting, and which engine

```mermaid
sequenceDiagram
  participant Page
  participant Keyoza as Keyoza.start
  participant W as WebAssembly engine
  participant J as JavaScript engine
  Page->>Keyoza: element, datasets, deep-link options
  Keyoza->>W: instantiate embedded module
  alt it loads and answers { op: none }
    W-->>Keyoza: version, contract
    Note over Keyoza: header shows "engine: WebAssembly"
  else blocked or absent
    Keyoza-->>J: use the reference engine
    Note over Keyoza: header shows "engine: JavaScript", and why
  end
  Keyoza->>Keyoza: profiles.attach(dataset, loaded modules)
  opt a named profile is not loaded
    Keyoza->>Page: fetch profiles/<id>.json from beside the library
    Page-->>Keyoza: profile, then analyse again
  end
  Keyoza->>W: run({ op: analyze, dataset })
  W-->>Keyoza: analysis, or every problem with its path
  Keyoza->>Page: draw the view, write the deep link
```

## 4. One answer about one subject

```mermaid
flowchart TD
  Q[Subject + attribute] --> E{For each feed}
  E -->|has claims| N[Its newest claim votes yes or no]
  E -->|no claim| L{A look by this feed that is complete, covers the place, and would list this attribute and asset type?}
  L -->|yes| V[It votes no: looked, did not list it]
  L -->|no| S[It does not vote]
  N --> T{All votes}
  V --> T
  S --> T
  T -->|none| U[unknown, proof: noFeed]
  T -->|all yes| Y[yes, proof: reported]
  T -->|all no| X[no, proof: reported or looked]
  T -->|mixed| DISP[disputed]
  DISP --> A{An adjudication?}
  Y --> A
  X --> A
  U --> A
  A -->|yes| R[The ruling is the answer, proof: adjudicated; the disagreement stays on record]
  A -->|no| K[The answer stands]
```

## 5. The kind of a use

```mermaid
flowchart TD
  U[A use: four states, a chain] --> A{Present, enabled or observed, and not declared?}
  A -->|yes| K1[undeclared]
  A -->|no| B{One of its own keys or certificates is outside a store, or has no owner, or no lifecycle record?}
  B -->|yes| K2[unmanaged]
  B -->|no| C{A link of the chain is unknown?}
  C -->|yes| K3[unknownLink]
  C -->|no| D{Neither present, enabled nor observed?}
  D -->|yes| K4[unconfirmed]
  D -->|no| E{Any state disputed?}
  E -->|yes| K5[disputed]
  E -->|no| K6[inventoried]
```

## 6. A verdict, now and at the end of protection

```mermaid
sequenceDiagram
  participant Use
  participant Engine
  participant Profile
  Engine->>Use: everything it rests on (algorithms and protocols)
  loop each profile, each asset
    Engine->>Profile: rules that match, in force at asOf
    Profile-->>Engine: worst status, the rule, its term and source
    Engine->>Profile: rules that match, in force at asOf + protectYears
    Profile-->>Engine: worst status then
    Engine->>Profile: the next date a worse rule begins
  end
  Engine-->>Use: verdict.status, verdict.atEnd, outlived, next
  Note over Engine: no matching rule in any loaded profile is "unlisted", not approval
```

## 7. CycloneDX in and out

```mermaid
sequenceDiagram
  participant User
  participant Shell
  participant CDX as cyclonedx.js
  participant Engine
  User->>Shell: open a file
  Shell->>CDX: read([{ bom }])
  CDX->>CDX: crypto components become assets, kept whole in cdx
  CDX->>CDX: drop the value of secret material, record its pointer
  CDX->>CDX: everything else goes to carried
  CDX-->>Shell: dataset, report (stripped, notes)
  Shell->>Engine: analyze
  Shell-->>User: the views, and what was dropped
  User->>Shell: export merged CBOM
  Shell->>CDX: write(dataset, analysis)
  CDX-->>Shell: bom (components, dependencies, compositions, properties, citations), sidecar
```

## 8. Selection

```mermaid
stateDiagram-v2
  [*] --> Overview
  Overview --> UseSelected: click a use
  Overview --> AssetSelected: click an asset
  Overview --> PlaceSelected: click a place
  UseSelected --> AssetSelected: follow a link in the chain
  AssetSelected --> UseSelected: follow "falls with it"
  PlaceSelected --> UseSelected: pick a use recorded there
  AssetSelected --> Dependence: Show in Dependence
  UseSelected --> Overview: click empty canvas
  AssetSelected --> Overview: click empty canvas
  PlaceSelected --> Overview: click empty canvas
  note right of AssetSelected: side panel calls provenance(subject)
```
