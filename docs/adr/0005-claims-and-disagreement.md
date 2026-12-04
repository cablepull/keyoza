# 5. Who said what, when, and where they disagree

- Status: accepted
- Date: 2026-12-03

## Context

No source is presumed perfect. A key service and a pipeline secret store can name different owners for the same key; a configuration audit can say a protocol is off while a scanner negotiates it.

## Decision

Facts arrive as **claims**: subject, attribute, value, feed, observedAt, and optional evidence carried through untouched. For each question each feed votes once, by its newest claim, or by a complete look that did not list the subject. Unanimous votes give yes or no; mixed votes give `disputed`. A person can rule with an **adjudication**, which sets the answer and leaves the disagreement on record. Claims older than `meta.staleDays` mark the answer stale. The `provenance` operation returns every claim, look, adjudication and profile rule that bears on a subject, and the page exports it.

## Alternatives rejected

- **Last writer wins.** It hides exactly the disagreements worth chasing.
- **Trust weights per feed.** They need tuning nobody will maintain, and they turn a disagreement into a quiet answer.

## Consequences

- A complete look that omits something another feed reports is a disagreement. Feeds should narrow `types` and `states` to what they really list.
- Disputed is a state on screen, with its own mark.
