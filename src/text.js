/*! keyoza words: what every state, kind and reason means, in one place. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* The shell and the documents read their wording from here, and docs/ontology.json is generated from it, so a person and a model read the same sentences. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KeyozaText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var VANTAGE = {
    declared: ['Declared', 'What vendors and build pipelines say is there: CBOMs, SBOMs, records.'],
    found: ['Found', 'What analysis of source, binaries, file systems, keystores and configuration turned up.'],
    held: ['Held', 'What key services, signing modules, certificate authorities and secret stores keep.'],
    observed: ['Observed', 'What was seen in use: handshakes on the wire, calls at run time.']
  };
  var USE_STATE = {
    declared: ['Declared', 'A declaration lists this use.'], present: ['Present', 'The cryptography is there: in the code, the binary or on disk.'],
    enabled: ['Enabled', 'Configuration turns it on.'], observed: ['Observed in use', 'It was seen being used.']
  };
  var ASSET_ATTR = { managed: ['In a managed store', 'A key service, signing module or certificate authority keeps it.'], owner: ['Owner', 'Someone is named as answerable for it.'], lifecycle: ['Lifecycle record', 'Its rotation, expiry and revocation are tracked.'] };
  var RESOLVED = { yes: 'Yes', no: 'No', unknown: 'No feed could tell us', disputed: 'Sources disagree' };
  var PROOF = { reported: 'a source says so', looked: 'a look that claims to be complete did not list it', noFeed: 'no feed covers this, so nothing is known', adjudicated: 'a person ruled on it', '': 'sources disagree' };
  var COVERAGE = { full: ['Looked, completely', 'At least one feed from this vantage point looked here and says its look was complete. Only then does silence mean absence.'],
    partial: ['Looked, not completely', 'A feed from this vantage point looked here and does not claim to have seen everything.'], none: ['Nobody looked', 'No feed from this vantage point covers this place. Nothing is known, and that is not the same as nothing being there.'] };
  var PLACE_STATE = { inventoried: ['Inventoried', 'Cryptography is recorded here.'], empty: ['Looked, nothing found', 'A complete look found no cryptography here. That is a finding.'],
    partial: ['Partly looked at', 'Someone looked, not completely, and recorded nothing.'], uncovered: ['Uncovered', 'No vantage point looked here at all. This is a gap in the dataset, not a clean result.'] };
  var KIND = {
    undeclared: ['Undeclared', 'Present or in use, and no declaration lists it.'], unmanaged: ['Unmanaged', 'Key material or a certificate outside any managed store, or with no owner or no lifecycle record.'],
    unknownLink: ['Unknown link', 'A link in the chain of dependence that nobody reports.'], unconfirmed: ['Unconfirmed', 'Declared, and never found or observed.'],
    disputed: ['Disputed', 'Sources disagree about it and nobody has ruled.'], inventoried: ['Inventoried', 'Declared, confirmed, and every link of its chain is known.'], uncovered: ['Uncovered place', 'No vantage point looked here.']
  };
  var REASON = {
    '': '', inUseNotDeclared: 'It is enabled or was observed in use, and no declaration lists it.', presentNotDeclared: 'It is present, and no declaration lists it.',
    outsideStore: 'A key store that looked completely does not hold this key.', noOwner: 'A source that would name an owner names none.', noLifecycle: 'No rotation, expiry or revocation record is kept for it.',
    suitesUnknown: 'The protocol is known and nobody reports which cipher suites or algorithms it uses.', algorithmUnknown: 'Nobody reports the algorithm of a key or the signature algorithm of a certificate.',
    keyUnknown: 'Nobody reports the key a certificate certifies.', validityUnknown: 'Nobody reports when a certificate expires.', issuerUnknown: 'Nobody reports who issued a certificate, and it is not marked self-signed.',
    keyLocationUnknown: 'No feed could say where the key is kept.', storeDisputed: 'Sources disagree about whether the key is in a managed store.', expired: 'It has expired.',
    declaredNotFound: 'It is declared, and a source that looked for it did not find it.', nothingCouldConfirm: 'It is declared, and no feed is placed to confirm it.', noClaims: 'Nothing has been said about it at all.',
    sourcesDisagree: 'Sources disagree and nobody has ruled.', deprecated: 'A profile calls it deprecated.', legacy: 'A profile allows it for legacy use only.', disallowed: 'A profile disallows it.'
  };
  var LINK = { protocol: ['Protocol', 'The protocol and its version.'], suite: ['Cipher suite', 'The suites or algorithms the protocol is set to use.'], algorithm: ['Algorithms', 'Every algorithm the use rests on.'],
    key: ['Keys', 'The keys involved.'], certificate: ['Certificate', 'The certificates presented.'], issuer: ['Issuer', 'Who issued each certificate.'], store: ['Key location', 'Where each secret key is kept.'] };
  var CELL = { yes: 'known and sound', weak: 'known and weak', unknown: 'nobody reports it', na: 'does not apply' };
  var STATUS = { acceptable: ['Acceptable', 'A loaded profile approves it.'], deprecated: ['Deprecated', 'A loaded profile says it may be used with accepted risk, or no longer recommends it.'],
    legacy: ['Legacy use', 'A loaded profile allows it only to process what is already protected.'], disallowed: ['Disallowed', 'A loaded profile no longer allows it.'], unlisted: ['Unlisted', 'No loaded profile speaks about it. That is not approval.'] };
  var WHAT = { certificateExpires: 'certificate expires', keyExpires: 'key expires', retires: 'profile verdict changes' };
  function stateSentence(r) { return RESOLVED[r.state] + (r.adjudicated ? ': a person ruled on it' : r.state === 'unknown' || r.state === 'disputed' ? '' : ': ' + PROOF[r.proof]) + (r.stale ? ' (stale)' : ''); }
  function cellSentence(c) { return LINK[c.link][0] + ': ' + CELL[c.state] + (c.reason && REASON[c.reason] ? '. ' + REASON[c.reason] : ''); }
  function days(n) { return n < 0 ? (-n) + ' days ago' : n === 0 ? 'today' : 'in ' + n + ' days'; }
  return { VANTAGE: VANTAGE, USE_STATE: USE_STATE, ASSET_ATTR: ASSET_ATTR, RESOLVED: RESOLVED, PROOF: PROOF, COVERAGE: COVERAGE, PLACE_STATE: PLACE_STATE, KIND: KIND, REASON: REASON, LINK: LINK, CELL: CELL, STATUS: STATUS, WHAT: WHAT,
    stateSentence: stateSentence, cellSentence: cellSentence, days: days };
});
