// Keyoza engine, WebAssembly build. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
// A line-for-line counterpart of src/engine.js. The conformance suite holds the two to the same answers.
mod json;
use json::J;

const ENGINE_VERSION: &str = "0.1.1";
const CONTRACT: &str = "1";
const TYPES: [&str; 4] = ["algorithm", "certificate", "protocol", "key"];
const VANTAGES: [&str; 4] = ["declared", "found", "held", "observed"];
const USE_STATES: [&str; 4] = ["declared", "present", "enabled", "observed"];
const ASSET_ATTRS: [&str; 3] = ["managed", "owner", "lifecycle"];
const VANTAGE_STATES: [&[&str]; 4] = [&["declared"], &["present", "enabled"], &["managed", "owner", "lifecycle"], &["observed"]];
const AGGREGATES: [&str; 10] = [
    "complete", "incomplete", "incomplete_first_party_only", "incomplete_first_party_proprietary_only", "incomplete_first_party_opensource_only",
    "incomplete_third_party_only", "incomplete_third_party_proprietary_only", "incomplete_third_party_opensource_only", "unknown", "not_specified",
];
const CLASSES: [&str; 15] = [
    "vendorCbom", "buildCbom", "sbom", "sourceAnalysis", "binaryAnalysis", "filesystemDiscovery", "configurationAudit", "keyManagement", "hsm",
    "certificateAuthority", "certificateInventory", "secretStore", "networkObservation", "runtimeInstrumentation", "declaredRecord",
];
const MATERIAL: [&str; 19] = [
    "private-key", "public-key", "secret-key", "key", "ciphertext", "signature", "digest", "initialization-vector", "nonce", "seed", "salt",
    "shared-secret", "tag", "additional-data", "password", "credential", "token", "other", "unknown",
];
const PUBLIC_MATERIAL: [&str; 9] = ["public-key", "ciphertext", "signature", "digest", "initialization-vector", "nonce", "salt", "tag", "additional-data"];
const SECRET_KEYS: [&str; 9] = ["password", "passphrase", "secret", "privatekey", "private_key", "token", "apikey", "api_key", "secretvalue"];
const KINDS: [(&str, i64); 6] = [("undeclared", 10), ("unmanaged", 8), ("unknownLink", 7), ("unconfirmed", 4), ("disputed", 2), ("inventoried", 0)];
const PLACE_STATES: [&str; 4] = ["uncovered", "partial", "empty", "inventoried"];
const STATUSES: [(&str, i64); 4] = [("acceptable", 0), ("deprecated", 3), ("legacy", 4), ("disallowed", 6)];
const RING_WEIGHT: [i64; 5] = [5, 4, 3, 2, 1];
const MATCH_LISTS: [&str; 6] = ["families", "primitives", "protocols", "versions", "parameterSets", "modes"];
const MATCH_FIELDS: [&str; 6] = ["family", "primitive", "protocol", "version", "parameterSet", "mode"];
const TIME_MSG: &str = "must be a UTC timestamp like 2026-12-01T12:00:00Z";

macro_rules! obj {
    ($($k:expr => $v:expr),* $(,)?) => { J::Obj(vec![$(($k.to_string(), $v)),*]) };
}

/* ---- small helpers, mirroring the JavaScript ones ---- */
fn is_str(v: Option<&J>) -> bool {
    matches!(v, Some(J::Str(s)) if !s.is_empty())
}
fn int_of(v: Option<&J>) -> Option<i64> {
    match v {
        Some(J::Num(n)) if n.is_finite() && n.floor() == *n && *n >= 0.0 && *n < 1e9 => Some(*n as i64),
        _ => None,
    }
}
fn is_int(v: Option<&J>) -> bool {
    int_of(v).is_some()
}
fn arr(v: Option<&J>) -> &[J] {
    match v {
        Some(J::Arr(a)) => a,
        _ => &[],
    }
}
fn has_j(list: &[J], x: &str) -> bool {
    list.iter().any(|e| matches!(e, J::Str(s) if s == x))
}
fn has_w(list: &[&str], x: Option<&J>) -> bool {
    matches!(x, Some(J::Str(s)) if list.contains(&s.as_str()))
}
fn has_s(list: &[String], x: &str) -> bool {
    list.iter().any(|e| e == x)
}
fn has_opt(list: &[String], x: Option<&J>) -> bool {
    matches!(x, Some(J::Str(s)) if has_s(list, s))
}
fn push(list: &mut Vec<String>, x: &str) {
    if !has_s(list, x) {
        list.push(x.to_string());
    }
}
fn show(v: Option<&J>) -> String {
    match v {
        Some(J::Str(s)) => s.clone(),
        None => "(missing)".to_string(),
        _ => "(not a string)".to_string(),
    }
}
fn text(v: Option<&J>) -> &str {
    match v {
        Some(J::Str(s)) => s,
        _ => "",
    }
}
fn lower(s: &str) -> String {
    s.chars().map(|c| if c.is_ascii_uppercase() { c.to_ascii_lowercase() } else { c }).collect()
}
fn sev(status: &str) -> i64 {
    for (i, s) in STATUSES.iter().enumerate() {
        if s.0 == status {
            return i as i64;
        }
    }
    -1
}
fn status_weight(status: &str) -> i64 {
    let i = sev(status);
    if i < 0 {
        0
    } else {
        STATUSES[i as usize].1
    }
}
fn kind_weight(kind: &str) -> i64 {
    for k in KINDS.iter() {
        if k.0 == kind {
            return k.1;
        }
    }
    0
}
/* Timestamps are exactly YYYY-MM-DDTHH:MM:SSZ. Returns seconds since 1970, or -1. */
fn stamp(v: Option<&J>) -> i64 {
    let t = match v {
        Some(J::Str(s)) => s.as_bytes(),
        _ => return -1,
    };
    if t.len() != 20 {
        return -1;
    }
    let pat = b"dddd-dd-ddTdd:dd:ddZ";
    for i in 0..20 {
        if pat[i] == b'd' {
            if !t[i].is_ascii_digit() {
                return -1;
            }
        } else if t[i] != pat[i] {
            return -1;
        }
    }
    let num = |a: usize, b: usize| -> i64 { t[a..b].iter().fold(0i64, |n, c| n * 10 + (*c - b'0') as i64) };
    let (y, m, d, hh, mm, ss) = (num(0, 4), num(5, 7), num(8, 10), num(11, 13), num(14, 16), num(17, 19));
    if !(1..=12).contains(&m) || !(1..=31).contains(&d) || hh > 23 || mm > 59 || ss > 59 {
        return -1;
    }
    let yy = if m <= 2 { y - 1 } else { y };
    let era = yy.div_euclid(400);
    let yoe = yy - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    (era * 146097 + doe - 719468) * 86400 + hh * 3600 + mm * 60 + ss
}

/* ---- validation: every problem, each with a path ---- */
struct V {
    p: Vec<J>,
}
impl V {
    fn bad(&mut self, path: &str, message: &str) {
        self.p.push(obj! { "path" => J::s(path), "message" => J::s(message) });
    }
}
struct Ids {
    rings: Vec<String>,
    boundaries: Vec<String>,
    places: Vec<String>,
    feeds: Vec<String>,
    assets: Vec<String>,
    uses: Vec<String>,
    profiles: Vec<String>,
    types: Vec<(String, String)>,
}
impl Ids {
    fn of(&mut self, name: &str) -> &mut Vec<String> {
        match name {
            "rings" => &mut self.rings,
            "boundaries" => &mut self.boundaries,
            "places" => &mut self.places,
            "feeds" => &mut self.feeds,
            "assets" => &mut self.assets,
            "uses" => &mut self.uses,
            _ => &mut self.profiles,
        }
    }
    fn type_of(&self, id: &str) -> Option<&str> {
        self.types.iter().find(|x| x.0 == id).map(|x| x.1.as_str())
    }
}
fn refs(v: &mut V, x: Option<&J>, known: &[String], p: &str, what: &str, required: bool) {
    match x {
        None => {
            if required {
                v.bad(p, "is required and must be an array");
            }
        }
        Some(J::Arr(a)) => {
            for (i, e) in a.iter().enumerate() {
                if !has_opt(known, Some(e)) {
                    v.bad(&format!("{}[{}]", p, i), &format!("is not a known {}: {}", what, show(Some(e))));
                }
            }
        }
        Some(_) => v.bad(p, "must be an array"),
    }
}
fn words(v: &mut V, x: Option<&J>, allowed: &[&str], p: &str) {
    match x {
        None => {}
        Some(J::Arr(a)) => {
            for (i, e) in a.iter().enumerate() {
                if !has_w(allowed, Some(e)) {
                    v.bad(&format!("{}[{}]", p, i), &format!("must be one of {}", allowed.join(", ")));
                }
            }
        }
        Some(_) => v.bad(p, "must be an array"),
    }
}
fn asset_ref(v: &mut V, ids: &Ids, x: Option<&J>, typ: &str, p: &str, what: &str) {
    let x = match x {
        None => return,
        Some(x) => x,
    };
    if !has_opt(&ids.assets, Some(x)) {
        v.bad(p, &format!("is not a known asset: {}", show(Some(x))));
        return;
    }
    let id = text(Some(x));
    if !typ.is_empty() && ids.type_of(id) != Some(typ) {
        v.bad(p, &format!("must be {}: {} is not", what, id));
    }
}
fn time(v: &mut V, x: Option<&J>, p: &str) {
    if x.is_some() && stamp(x) < 0 {
        v.bad(p, TIME_MSG);
    }
}
fn scope(v: &mut V, ids: &Ids, s: Option<&J>, p: &str) {
    let s = match s {
        Some(s) if s.is_obj() => s,
        _ => {
            v.bad(p, "must be an object: {\"all\": true}, {\"boundaries\": [...]} or {\"places\": [...]}");
            return;
        }
    };
    if let Some(a) = s.get("all") {
        if *a != J::Bool(true) {
            v.bad(&format!("{}.all", p), "must be true when present");
        }
    }
    if s.get("boundaries").is_some() {
        refs(v, s.get("boundaries"), &ids.boundaries, &format!("{}.boundaries", p), "boundary", false);
    }
    if s.get("places").is_some() {
        refs(v, s.get("places"), &ids.places, &format!("{}.places", p), "place", false);
    }
    if s.get("all").is_none() && s.get("boundaries").is_none() && s.get("places").is_none() {
        v.bad(p, "names nothing: give all, boundaries or places");
    }
}
fn each<'a>(ds: &'a J, name: &str) -> Vec<(&'a J, String)> {
    arr(ds.get(name)).iter().enumerate().filter(|(_, x)| x.is_obj()).map(|(i, x)| (x, format!("{}[{}]", name, i))).collect()
}
fn claim_shape(v: &mut V, ids: &Ids, x: &J, p: &str, time_key: &str) {
    let subject = x.get("subject");
    let kind = if has_opt(&ids.uses, subject) {
        "use"
    } else if has_opt(&ids.assets, subject) {
        "asset"
    } else {
        ""
    };
    if kind.is_empty() {
        v.bad(&format!("{}.subject", p), &format!("is not a known use or asset: {}", show(subject)));
        return;
    }
    if stamp(x.get(time_key)) < 0 {
        v.bad(&format!("{}.{}", p, time_key), TIME_MSG);
    }
    let is_bool = matches!(x.get("value"), Some(J::Bool(_)));
    if kind == "use" {
        if !has_w(&USE_STATES, x.get("attribute")) {
            v.bad(&format!("{}.attribute", p), &format!("for a use must be one of {}", USE_STATES.join(", ")));
        } else if !is_bool {
            v.bad(&format!("{}.value", p), "must be true or false");
        }
        return;
    }
    let sid = text(subject);
    let t = ids.type_of(sid).unwrap_or("");
    if t != "key" && t != "certificate" {
        v.bad(&format!("{}.subject", p), &format!("claims about an asset are for keys and certificates: {} is neither", sid));
        return;
    }
    if !has_w(&ASSET_ATTRS, x.get("attribute")) {
        v.bad(&format!("{}.attribute", p), &format!("for a key or certificate must be one of {}", ASSET_ATTRS.join(", ")));
    } else if text(x.get("attribute")) == "owner" {
        if !is_str(x.get("value")) {
            v.bad(&format!("{}.value", p), "must be a non-empty string naming the owner");
        }
    } else if !is_bool {
        v.bad(&format!("{}.value", p), "must be true or false");
    }
}
fn secrets(x: &J, path: &str, v: &mut V) {
    match x {
        J::Str(s) => {
            if s.contains("PRIVATE KEY-----") {
                v.bad(path, "appears to contain a private key; Keyoza never carries key material");
            }
        }
        J::Arr(a) => {
            for (i, e) in a.iter().enumerate() {
                secrets(e, &format!("{}[{}]", path, i), v);
            }
        }
        J::Obj(m) => {
            for (k, e) in m {
                let q = if path.is_empty() { k.clone() } else { format!("{}.{}", path, k) };
                if SECRET_KEYS.contains(&lower(k).as_str()) && is_str(Some(e)) {
                    v.bad(&q, &format!("appears to contain a secret ({}); Keyoza never carries passwords, tokens or key material", k));
                }
                secrets(e, &q, v);
            }
        }
        _ => {}
    }
}
fn validate(ds: Option<&J>) -> Vec<J> {
    let mut v = V { p: Vec::new() };
    let ds = match ds {
        Some(d) if d.is_obj() => d,
        _ => {
            v.bad("", "the dataset must be a JSON object");
            return v.p;
        }
    };
    if ds.get("keyoza") != Some(&J::s(CONTRACT)) {
        v.bad("keyoza", &format!("must be the string \"{}\", the input contract version", CONTRACT));
    }
    match ds.get("meta") {
        Some(meta) if meta.is_obj() => {
            if !is_str(meta.get("id")) {
                v.bad("meta.id", "must be a non-empty string");
            }
            if stamp(meta.get("asOf")) < 0 {
                v.bad("meta.asOf", TIME_MSG);
            }
            for k in ["staleDays", "horizonDays"] {
                if meta.get(k).is_some() && !is_int(meta.get(k)) {
                    v.bad(&format!("meta.{}", k), "must be a whole number of days");
                }
            }
        }
        _ => v.bad("meta", "must be an object"),
    }
    let names = ["rings", "boundaries", "places", "feeds", "assets", "uses", "profiles", "claims", "adjudications"];
    let mut ids = Ids { rings: vec![], boundaries: vec![], places: vec![], feeds: vec![], assets: vec![], uses: vec![], profiles: vec![], types: vec![] };
    for name in names {
        let list = match ds.get(name) {
            None => {
                if name == "places" || name == "feeds" || name == "assets" {
                    v.bad(name, "is required and must be an array");
                }
                continue;
            }
            Some(J::Arr(a)) => a,
            Some(_) => {
                v.bad(name, "must be an array");
                continue;
            }
        };
        if name == "claims" || name == "adjudications" {
            continue;
        }
        for (i, x) in list.iter().enumerate() {
            let p = format!("{}[{}]", name, i);
            if !x.is_obj() {
                v.bad(&p, "must be an object");
                continue;
            }
            if !is_str(x.get("id")) {
                v.bad(&format!("{}.id", p), "must be a non-empty string");
                continue;
            }
            let id = text(x.get("id"));
            if has_s(ids.of(name), id) {
                v.bad(&format!("{}.id", p), &format!("is used twice: {}", id));
            } else {
                ids.of(name).push(id.to_string());
            }
        }
    }
    for id in ids.places.clone() {
        if has_s(&ids.assets, &id) || has_s(&ids.uses, &id) {
            v.bad("places", &format!("the id {} is also an asset or a use; claims could not tell them apart", id));
        }
    }
    for id in ids.assets.clone() {
        if has_s(&ids.uses, &id) {
            v.bad("assets", &format!("the id {} is also a use; claims could not tell them apart", id));
        }
    }
    for x in arr(ds.get("assets")) {
        if x.is_obj() && is_str(x.get("id")) {
            let id = text(x.get("id"));
            if ids.type_of(id).is_none() {
                ids.types.push((id.to_string(), text(x.get("type")).to_string()));
            }
        }
    }
    for (x, p) in each(ds, "rings") {
        if !is_int(x.get("rank")) {
            v.bad(&format!("{}.rank", p), "must be a whole number, 0 for the most exposed ring");
        }
    }
    for (x, p) in each(ds, "boundaries") {
        if x.get("parent").is_some() && !has_opt(&ids.boundaries, x.get("parent")) {
            v.bad(&format!("{}.parent", p), &format!("is not a known boundary: {}", show(x.get("parent"))));
        }
    }
    for (x, p) in each(ds, "places") {
        if x.get("boundary").is_some() && !has_opt(&ids.boundaries, x.get("boundary")) {
            v.bad(&format!("{}.boundary", p), &format!("is not a known boundary: {}", show(x.get("boundary"))));
        }
        if x.get("ring").is_some() && !has_opt(&ids.rings, x.get("ring")) {
            v.bad(&format!("{}.ring", p), &format!("is not a known ring: {}", show(x.get("ring"))));
        }
    }
    let all_states: Vec<&str> = USE_STATES.iter().chain(ASSET_ATTRS.iter()).copied().collect();
    for (x, p) in each(ds, "feeds") {
        if !has_w(&CLASSES, x.get("class")) {
            v.bad(&format!("{}.class", p), &format!("must be one of {}", CLASSES.join(", ")));
        }
        if !has_w(&VANTAGES, x.get("vantage")) {
            v.bad(&format!("{}.vantage", p), &format!("must be one of {}", VANTAGES.join(", ")));
        }
        if x.get("looks").is_some() && x.get("looks").unwrap().as_arr().is_none() {
            v.bad(&format!("{}.looks", p), "must be an array");
        }
        for (i, l) in arr(x.get("looks")).iter().enumerate() {
            let q = format!("{}.looks[{}]", p, i);
            if !l.is_obj() {
                v.bad(&q, "must be an object");
                continue;
            }
            scope(&mut v, &ids, l.get("scope"), &format!("{}.scope", q));
            if stamp(l.get("at")) < 0 {
                v.bad(&format!("{}.at", q), TIME_MSG);
            }
            if !has_w(&AGGREGATES, l.get("aggregate")) {
                v.bad(&format!("{}.aggregate", q), &format!("must be a CycloneDX aggregate value: {}", AGGREGATES.join(", ")));
            }
            words(&mut v, l.get("states"), &all_states, &format!("{}.states", q));
            words(&mut v, l.get("types"), &TYPES, &format!("{}.types", q));
        }
    }
    for (x, p) in each(ds, "assets") {
        if !has_w(&TYPES, x.get("type")) {
            v.bad(&format!("{}.type", p), &format!("must be one of {}", TYPES.join(", ")));
            continue;
        }
        let t = text(x.get("type"));
        if x.get("bits").is_some() && !is_int(x.get("bits")) {
            v.bad(&format!("{}.bits", p), "must be a whole number of bits");
        }
        if t == "algorithm" && !is_str(x.get("family")) {
            v.bad(&format!("{}.family", p), "must be a non-empty string: the algorithm family, by its published name");
        }
        if t == "protocol" {
            if !is_str(x.get("protocol")) {
                v.bad(&format!("{}.protocol", p), "must be a non-empty string: the protocol type, such as tls or ssh");
            }
            if x.get("suites").is_some() && x.get("suites").unwrap().as_arr().is_none() {
                v.bad(&format!("{}.suites", p), "must be an array");
            }
            for (i, s) in arr(x.get("suites")).iter().enumerate() {
                let q = format!("{}.suites[{}]", p, i);
                if !s.is_obj() {
                    v.bad(&q, "must be an object");
                    continue;
                }
                if !is_str(s.get("name")) {
                    v.bad(&format!("{}.name", q), "must be a non-empty string: the cipher suite, by its published name");
                }
                for (j, a) in arr(s.get("algorithms")).iter().enumerate() {
                    asset_ref(&mut v, &ids, Some(a), "algorithm", &format!("{}.algorithms[{}]", q, j), "an algorithm");
                }
                if s.get("algorithms").is_some() && s.get("algorithms").unwrap().as_arr().is_none() {
                    v.bad(&format!("{}.algorithms", q), "must be an array");
                }
            }
            if x.get("algorithms").is_some() && x.get("algorithms").unwrap().as_arr().is_none() {
                v.bad(&format!("{}.algorithms", p), "must be an array");
            }
            for (j, a) in arr(x.get("algorithms")).iter().enumerate() {
                asset_ref(&mut v, &ids, Some(a), "algorithm", &format!("{}.algorithms[{}]", p, j), "an algorithm");
            }
        }
        if t == "certificate" {
            time(&mut v, x.get("notBefore"), &format!("{}.notBefore", p));
            time(&mut v, x.get("notAfter"), &format!("{}.notAfter", p));
            asset_ref(&mut v, &ids, x.get("signatureAlgorithm"), "algorithm", &format!("{}.signatureAlgorithm", p), "an algorithm");
            asset_ref(&mut v, &ids, x.get("subjectKey"), "key", &format!("{}.subjectKey", p), "a key");
            asset_ref(&mut v, &ids, x.get("issuerCert"), "certificate", &format!("{}.issuerCert", p), "a certificate");
            if x.get("selfSigned").is_some() && !matches!(x.get("selfSigned"), Some(J::Bool(_))) {
                v.bad(&format!("{}.selfSigned", p), "must be true or false");
            }
        }
        if t == "key" {
            if !has_w(&MATERIAL, x.get("material")) {
                v.bad(&format!("{}.material", p), &format!("must be a CycloneDX related crypto material type: {}", MATERIAL.join(", ")));
            }
            asset_ref(&mut v, &ids, x.get("algorithm"), "algorithm", &format!("{}.algorithm", p), "an algorithm");
            asset_ref(&mut v, &ids, x.get("securedBy"), "", &format!("{}.securedBy", p), "an asset");
            time(&mut v, x.get("createdAt"), &format!("{}.createdAt", p));
            time(&mut v, x.get("activatedAt"), &format!("{}.activatedAt", p));
            time(&mut v, x.get("expiresAt"), &format!("{}.expiresAt", p));
            if x.get("value").is_some() && !has_w(&PUBLIC_MATERIAL, x.get("material")) {
                v.bad(&format!("{}.value", p), "must not be carried: Keyoza knows a key by fingerprint, identifier, type, size and location, never by its material");
            }
        }
    }
    for (x, p) in each(ds, "uses") {
        if !has_opt(&ids.places, x.get("place")) {
            v.bad(&format!("{}.place", p), &format!("is not a known place: {}", show(x.get("place"))));
        }
        if !has_opt(&ids.assets, x.get("asset")) {
            v.bad(&format!("{}.asset", p), &format!("is not a known asset: {}", show(x.get("asset"))));
        }
        if x.get("with").is_some() {
            refs(&mut v, x.get("with"), &ids.assets, &format!("{}.with", p), "asset", false);
        }
        if x.get("protectYears").is_some() && !is_int(x.get("protectYears")) {
            v.bad(&format!("{}.protectYears", p), "must be a whole number of years");
        }
    }
    for (x, p) in each(ds, "profiles") {
        let rules = match x.get("rules") {
            Some(J::Arr(a)) => a,
            _ => {
                v.bad(&format!("{}.rules", p), "is required and must be an array");
                continue;
            }
        };
        let mut seen: Vec<String> = Vec::new();
        for (i, r) in rules.iter().enumerate() {
            let q = format!("{}.rules[{}]", p, i);
            if !r.is_obj() {
                v.bad(&q, "must be an object");
                continue;
            }
            if !is_str(r.get("id")) {
                v.bad(&format!("{}.id", q), "must be a non-empty string");
            } else if has_s(&seen, text(r.get("id"))) {
                v.bad(&format!("{}.id", q), &format!("is used twice: {}", text(r.get("id"))));
            } else {
                seen.push(text(r.get("id")).to_string());
            }
            if !matches!(r.get("status"), Some(J::Str(s)) if sev(s) >= 0) {
                v.bad(&format!("{}.status", q), "must be one of acceptable, deprecated, legacy, disallowed");
            }
            time(&mut v, r.get("from"), &format!("{}.from", q));
            time(&mut v, r.get("until"), &format!("{}.until", q));
            let m = match r.get("match") {
                Some(m) if m.is_obj() => m,
                _ => {
                    v.bad(&format!("{}.match", q), "must be an object that says which assets the rule is about");
                    continue;
                }
            };
            let mut n = 0;
            if m.get("type").is_some() {
                n += 1;
                if !has_w(&TYPES, m.get("type")) {
                    v.bad(&format!("{}.match.type", q), &format!("must be one of {}", TYPES.join(", ")));
                }
            }
            for k in MATCH_LISTS {
                let list = match m.get(k) {
                    None => continue,
                    Some(l) => l,
                };
                n += 1;
                match list {
                    J::Arr(a) => {
                        for (j, s) in a.iter().enumerate() {
                            if !is_str(Some(s)) {
                                v.bad(&format!("{}.match.{}[{}]", q, k, j), "must be a non-empty string");
                            }
                        }
                    }
                    _ => v.bad(&format!("{}.match.{}", q, k), "must be an array of strings"),
                }
            }
            for k in ["bitsBelow", "bitsAtLeast"] {
                if m.get(k).is_some() {
                    n += 1;
                    if !is_int(m.get(k)) {
                        v.bad(&format!("{}.match.{}", q, k), "must be a whole number of bits");
                    }
                }
            }
            if n == 0 {
                v.bad(&format!("{}.match", q), &format!("names nothing: give at least one of type, {}, bitsBelow, bitsAtLeast", MATCH_LISTS.join(", ")));
            }
        }
    }
    for (i, x) in arr(ds.get("claims")).iter().enumerate() {
        let p = format!("claims[{}]", i);
        if !x.is_obj() {
            v.bad(&p, "must be an object");
            continue;
        }
        if !has_opt(&ids.feeds, x.get("feed")) {
            v.bad(&format!("{}.feed", p), &format!("is not a known feed: {}", show(x.get("feed"))));
        }
        claim_shape(&mut v, &ids, x, &p, "observedAt");
    }
    for (i, x) in arr(ds.get("adjudications")).iter().enumerate() {
        let p = format!("adjudications[{}]", i);
        if !x.is_obj() {
            v.bad(&p, "must be an object");
            continue;
        }
        if !is_str(x.get("author")) {
            v.bad(&format!("{}.author", p), "must be a non-empty string");
        }
        claim_shape(&mut v, &ids, x, &p, "decidedAt");
    }
    secrets(ds, "", &mut v);
    v.p
}

/* ---- the model shared by analysis and provenance ---- */
#[derive(Clone)]
struct Res {
    state: &'static str,
    proof: &'static str,
    stale: bool,
    yes: Vec<String>,
    no: Vec<String>,
    looked: Vec<String>,
    disputed: bool,
    adjudicated: bool,
    value: Option<String>,
}
impl Res {
    fn j(&self) -> J {
        let mut m = vec![
            ("state".to_string(), J::s(self.state)),
            ("proof".to_string(), J::s(self.proof)),
            ("stale".to_string(), J::Bool(self.stale)),
            ("yes".to_string(), J::strs(&self.yes)),
            ("no".to_string(), J::strs(&self.no)),
            ("looked".to_string(), J::strs(&self.looked)),
            ("disputed".to_string(), J::Bool(self.disputed)),
            ("adjudicated".to_string(), J::Bool(self.adjudicated)),
        ];
        if let Some(v) = &self.value {
            m.push(("value".to_string(), J::s(v)));
        }
        J::Obj(m)
    }
}
struct Verdict {
    status: String,
    profile: String,
    rule: String,
    asset: String,
}
struct M<'a> {
    as_of: i64,
    stale: i64,
    horizon: i64,
    places: &'a [J],
    feeds: &'a [J],
    assets: &'a [J],
    uses: &'a [J],
    claims: &'a [J],
    adjudications: &'a [J],
    profiles: &'a [J],
    boundaries: &'a [J],
    rings: &'a [J],
    reach: Vec<Vec<String>>,
    own: Vec<Vec<String>>,
}
impl<'a> M<'a> {
    fn new(ds: &'a J) -> M<'a> {
        let meta = ds.get("meta").unwrap();
        let mut m = M {
            as_of: stamp(meta.get("asOf")),
            stale: int_of(meta.get("staleDays")).unwrap_or(30) * 86400,
            horizon: int_of(meta.get("horizonDays")).unwrap_or(365),
            places: arr(ds.get("places")),
            feeds: arr(ds.get("feeds")),
            assets: arr(ds.get("assets")),
            uses: arr(ds.get("uses")),
            claims: arr(ds.get("claims")),
            adjudications: arr(ds.get("adjudications")),
            profiles: arr(ds.get("profiles")),
            boundaries: arr(ds.get("boundaries")),
            rings: arr(ds.get("rings")),
            reach: vec![],
            own: vec![],
        };
        m.reach = m.uses.iter().map(|u| m.closure(&m.roots(u), false)).collect();
        m.own = m.uses.iter().map(|u| m.closure(&m.roots(u), true)).collect();
        m
    }
    fn asset(&self, id: &str) -> Option<&'a J> {
        self.assets.iter().find(|a| text(a.get("id")) == id && is_str(a.get("id")))
    }
    fn place(&self, id: &str) -> Option<&'a J> {
        self.places.iter().find(|a| text(a.get("id")) == id && is_str(a.get("id")))
    }
    fn typ(&self, id: &str) -> &'a str {
        self.asset(id).map(|a| text(a.get("type"))).unwrap_or("")
    }
    fn deps(&self, a: &J, own: bool) -> Vec<String> {
        let mut out = Vec::new();
        let t = text(a.get("type"));
        if t == "protocol" {
            for s in arr(a.get("suites")) {
                for x in arr(s.get("algorithms")) {
                    push(&mut out, text(Some(x)));
                }
            }
            for x in arr(a.get("algorithms")) {
                push(&mut out, text(Some(x)));
            }
        }
        if t == "certificate" {
            for k in ["signatureAlgorithm", "subjectKey", "issuerCert"] {
                if own && k == "issuerCert" {
                    continue;
                }
                if let Some(x) = a.get(k) {
                    push(&mut out, text(Some(x)));
                }
            }
        }
        if t == "key" {
            for k in ["algorithm", "securedBy"] {
                if let Some(x) = a.get(k) {
                    push(&mut out, text(Some(x)));
                }
            }
        }
        out
    }
    fn walk(&self, id: &str, own: bool, out: &mut Vec<String>) {
        if has_s(out, id) {
            return;
        }
        out.push(id.to_string());
        if let Some(a) = self.asset(id) {
            for d in self.deps(a, own) {
                self.walk(&d, own, out);
            }
        }
    }
    fn closure(&self, roots: &[String], own: bool) -> Vec<String> {
        let mut out = Vec::new();
        for r in roots {
            self.walk(r, own, &mut out);
        }
        out
    }
    fn roots(&self, u: &J) -> Vec<String> {
        let mut r = vec![text(u.get("asset")).to_string()];
        for x in arr(u.get("with")) {
            push(&mut r, text(Some(x)));
        }
        r
    }
    fn places_of(&self, id: &str) -> Vec<String> {
        let mut out = Vec::new();
        for (i, u) in self.uses.iter().enumerate() {
            if has_s(&self.reach[i], id) {
                push(&mut out, text(u.get("place")));
            }
        }
        out
    }
    fn in_scope(&self, s: Option<&J>, place_id: &str) -> bool {
        let s = match s {
            Some(s) => s,
            None => return false,
        };
        if s.get("all") == Some(&J::Bool(true)) {
            return true;
        }
        if has_j(arr(s.get("places")), place_id) {
            return true;
        }
        let mut b: Option<String> = self.place(place_id).and_then(|p| p.get("boundary")).and_then(|x| x.as_str()).map(|x| x.to_string());
        let mut guard = 0;
        while let Some(cur) = b.clone() {
            if guard >= 64 {
                break;
            }
            guard += 1;
            if has_j(arr(s.get("boundaries")), &cur) {
                return true;
            }
            let mut next: Option<String> = None;
            for x in self.boundaries {
                if text(x.get("id")) == cur && is_str(x.get("id")) {
                    next = x.get("parent").and_then(|p| p.as_str()).map(|p| p.to_string());
                }
            }
            b = next;
        }
        false
    }
    fn speaks(&self, feed: &J, look: &J, attr: &str) -> bool {
        if look.get("states").is_some() {
            return has_j(arr(look.get("states")), attr);
        }
        match VANTAGES.iter().position(|v| *v == text(feed.get("vantage"))) {
            Some(i) => VANTAGE_STATES[i].contains(&attr),
            None => false,
        }
    }
    fn looked_at(&self, feed: &J, attr: &str, place_ids: &[String], typ: &str) -> i64 {
        let mut best = -1;
        for l in arr(feed.get("looks")) {
            if text(l.get("aggregate")) != "complete" || !self.speaks(feed, l, attr) {
                continue;
            }
            if l.get("types").is_some() && !has_j(arr(l.get("types")), typ) {
                continue;
            }
            if place_ids.iter().any(|p| self.in_scope(l.get("scope"), p)) {
                let t = stamp(l.get("at"));
                if t > best {
                    best = t;
                }
            }
        }
        best
    }
    fn resolve(&self, subject: &str, attr: &str, place_ids: &[String], typ: &str) -> Res {
        let (mut yes, mut no, mut looked, mut texts) = (Vec::new(), Vec::new(), Vec::new(), Vec::new());
        let (mut n, mut fresh, mut explicit_no) = (0, 0, false);
        for f in self.feeds {
            let fid = text(f.get("id"));
            let mut bt = -1;
            let mut bv: Option<&J> = None;
            for c in self.claims {
                if text(c.get("subject")) == subject && text(c.get("attribute")) == attr && c.get("feed") == Some(&J::s(fid)) {
                    let t = stamp(c.get("observedAt"));
                    if t >= bt {
                        bt = t;
                        bv = c.get("value");
                    }
                }
            }
            let t2;
            if bt >= 0 {
                t2 = bt;
                if attr == "owner" || bv == Some(&J::Bool(true)) {
                    yes.push(fid.to_string());
                    if attr == "owner" {
                        push(&mut texts, text(bv));
                    }
                } else {
                    no.push(fid.to_string());
                    explicit_no = true;
                }
            } else {
                t2 = self.looked_at(f, attr, place_ids, typ);
                if t2 < 0 {
                    continue;
                }
                no.push(fid.to_string());
                looked.push(fid.to_string());
            }
            n += 1;
            if self.as_of - t2 <= self.stale {
                fresh += 1;
            }
        }
        let mixed = (!yes.is_empty() && !no.is_empty()) || texts.len() > 1;
        let mut r = Res {
            state: if n == 0 { "unknown" } else if mixed { "disputed" } else if !yes.is_empty() { "yes" } else { "no" },
            proof: if n == 0 { "noFeed" } else if mixed { "" } else if !yes.is_empty() || explicit_no { "reported" } else { "looked" },
            stale: n > 0 && fresh == 0,
            yes,
            no,
            looked,
            disputed: mixed,
            adjudicated: false,
            value: None,
        };
        if attr == "owner" {
            r.value = Some(if texts.len() == 1 && !mixed { texts[0].clone() } else { String::new() });
        }
        let mut at = -1;
        let mut pick: Option<&J> = None;
        for j in self.adjudications {
            if text(j.get("subject")) == subject && text(j.get("attribute")) == attr {
                let t = stamp(j.get("decidedAt"));
                if t >= at {
                    at = t;
                    pick = Some(j);
                }
            }
        }
        if let Some(p) = pick {
            r.adjudicated = true;
            r.proof = "adjudicated";
            r.state = if p.get("value") == Some(&J::Bool(false)) { "no" } else { "yes" };
            if attr == "owner" {
                r.value = Some(text(p.get("value")).to_string());
            }
        }
        r
    }
    fn matches(&self, rule: &J, a: &J) -> bool {
        let m = match rule.get("match") {
            Some(m) => m,
            None => return false,
        };
        if m.get("type").is_some() && m.get("type") != a.get("type") {
            return false;
        }
        let mut ok = true;
        for (i, k) in MATCH_LISTS.iter().enumerate() {
            if m.get(k).is_some() {
                let good = match a.get(MATCH_FIELDS[i]) {
                    Some(J::Str(s)) => has_j(arr(m.get(k)), s),
                    _ => false,
                };
                if !good {
                    ok = false;
                }
            }
        }
        if let Some(b) = int_of(m.get("bitsBelow")) {
            if !matches!(int_of(a.get("bits")), Some(x) if x < b) {
                ok = false;
            }
        }
        if let Some(b) = int_of(m.get("bitsAtLeast")) {
            if !matches!(int_of(a.get("bits")), Some(x) if x >= b) {
                ok = false;
            }
        }
        ok
    }
    /* (status, rule, term, source) */
    fn status_at(&self, profile: &J, a: &J, t: i64) -> (String, String, String, String) {
        let mut best = ("unlisted".to_string(), String::new(), String::new(), String::new());
        for r in arr(profile.get("rules")) {
            if !self.matches(r, a) {
                continue;
            }
            if r.get("from").is_some() && stamp(r.get("from")) > t {
                continue;
            }
            if r.get("until").is_some() && t >= stamp(r.get("until")) {
                continue;
            }
            if sev(text(r.get("status"))) > sev(&best.0) {
                best = (text(r.get("status")).to_string(), text(r.get("id")).to_string(), text(r.get("term")).to_string(), text(r.get("source")).to_string());
            }
        }
        best
    }
    /* (status, on, rule) */
    fn next_change(&self, profile: &J, a: &J) -> Option<(String, String, String)> {
        let now = sev(&self.status_at(profile, a, self.as_of).0);
        let mut best: Option<(i64, String, String, String)> = None;
        for r in arr(profile.get("rules")) {
            if r.get("from").is_none() || !self.matches(r, a) {
                continue;
            }
            let t = stamp(r.get("from"));
            let s = text(r.get("status"));
            if t <= self.as_of || sev(s) <= now {
                continue;
            }
            if r.get("until").is_some() && stamp(r.get("until")) <= t {
                continue;
            }
            let better = match &best {
                None => true,
                Some(b) => t < b.0 || (t == b.0 && sev(s) > sev(&b.1)),
            };
            if better {
                best = Some((t, s.to_string(), text(r.get("from")).to_string(), text(r.get("id")).to_string()));
            }
        }
        best.map(|b| (b.1, b.2, b.3))
    }
    fn worst(&self, ids: &[String], t: i64) -> Verdict {
        let mut w = Verdict { status: "unlisted".to_string(), profile: String::new(), rule: String::new(), asset: String::new() };
        for id in ids {
            let a = match self.asset(id) {
                Some(a) => a,
                None => continue,
            };
            let ty = text(a.get("type"));
            if ty != "algorithm" && ty != "protocol" {
                continue;
            }
            for p in self.profiles {
                let s = self.status_at(p, a, t);
                if sev(&s.0) > sev(&w.status) {
                    w = Verdict { status: s.0, profile: text(p.get("id")).to_string(), rule: s.1, asset: id.clone() };
                }
            }
        }
        w
    }
    fn is_secret(&self, a: &J) -> bool {
        text(a.get("type")) == "key" && !has_w(&PUBLIC_MATERIAL, a.get("material"))
    }
    fn rank(&self, ring: Option<&J>) -> i64 {
        let mut rank = -1;
        if let Some(rid) = ring {
            for r in self.rings {
                if r.get("id") == Some(rid) {
                    if let Some(k) = int_of(r.get("rank")) {
                        rank = k;
                    }
                }
            }
        }
        rank
    }
}
fn next_j(n: &Option<(String, String, String)>) -> J {
    match n {
        Some(n) => obj! { "status" => J::s(&n.0), "on" => J::s(&n.1), "rule" => J::s(&n.2) },
        None => J::Null,
    }
}
fn cell(link: &str, state: &str, reason: &str, assets: &[String]) -> (String, String, Vec<String>, J) {
    (state.to_string(), reason.to_string(), assets.to_vec(), obj! { "link" => J::s(link), "state" => J::s(state), "reason" => J::s(reason), "assets" => J::strs(assets) })
}

/* ---- analysis ---- */
struct UseOut {
    j: J,
    id: String,
    place: String,
    kind: &'static str,
    reason: String,
    score: i64,
    status: String,
    outlived: bool,
    states: Vec<Res>,
}
struct Event {
    t: i64,
    on: String,
    days: i64,
    what: &'static str,
    subject: String,
    profile: String,
    status: String,
    rule: String,
}
fn analyze(ds: &J) -> J {
    let m = M::new(ds);
    let as_of = m.as_of;
    let days = |t: i64| -> i64 { (t - as_of).div_euclid(86400) };
    let mut held: Vec<(String, [Res; 3])> = Vec::new();
    for a in m.assets {
        let t = text(a.get("type"));
        if t != "key" && t != "certificate" {
            continue;
        }
        let id = text(a.get("id"));
        let pl = m.places_of(id);
        held.push((id.to_string(), [m.resolve(id, "managed", &pl, t), m.resolve(id, "owner", &pl, t), m.resolve(id, "lifecycle", &pl, t)]));
    }
    let held_of = |id: &str| -> &[Res; 3] { &held.iter().find(|h| h.0 == id).unwrap().1 };
    let mut uses: Vec<UseOut> = Vec::new();
    for (ui, u) in m.uses.iter().enumerate() {
        let r = &m.reach[ui];
        let own = &m.own[ui];
        let uid = text(u.get("id"));
        let place_id = text(u.get("place")).to_string();
        let typ = m.typ(text(u.get("asset")));
        let st: Vec<Res> = USE_STATES.iter().map(|s| m.resolve(uid, s, std::slice::from_ref(&place_id), typ)).collect();
        let of = |list: &Vec<String>, t: &str| -> Vec<String> { list.iter().filter(|id| m.asset(id).is_some() && m.typ(id) == t).cloned().collect() };
        let (protos, algs, certs) = (of(r, "protocol"), of(r, "algorithm"), of(r, "certificate"));
        let (keys, own_certs) = (of(own, "key"), of(own, "certificate"));
        let now = m.worst(r, as_of);
        let years = int_of(u.get("protectYears")).unwrap_or(0);
        let later = if years > 0 { m.worst(r, as_of + years * 365 * 86400) } else { Verdict { status: now.status.clone(), profile: now.profile.clone(), rule: now.rule.clone(), asset: now.asset.clone() } };
        let mut chain: Vec<(String, String, Vec<String>, J)> = Vec::new();
        /* protocol */
        if protos.is_empty() {
            chain.push(cell("protocol", "na", "", &[]));
        } else {
            let pw = m.worst(&protos, as_of);
            let weak = sev(&pw.status) > 0;
            chain.push(cell("protocol", if weak { "weak" } else { "yes" }, if weak { &pw.status } else { "" }, &protos));
        }
        /* cipher suite */
        if protos.is_empty() {
            chain.push(cell("suite", "na", "", &[]));
        } else {
            let bare: Vec<String> = protos.iter().filter(|id| { let a = m.asset(id).unwrap(); arr(a.get("suites")).is_empty() && arr(a.get("algorithms")).is_empty() }).cloned().collect();
            if bare.is_empty() { chain.push(cell("suite", "yes", "", &protos)); } else { chain.push(cell("suite", "unknown", "suitesUnknown", &bare)); }
        }
        /* algorithms */
        let mut blind: Vec<String> = keys.iter().filter(|id| m.asset(id).unwrap().get("algorithm").is_none()).cloned().collect();
        blind.extend(certs.iter().filter(|id| m.asset(id).unwrap().get("signatureAlgorithm").is_none()).cloned());
        if algs.is_empty() || !blind.is_empty() {
            chain.push(cell("algorithm", "unknown", "algorithmUnknown", &blind));
        } else {
            let aw = m.worst(&algs, as_of);
            let weak = sev(&aw.status) > 0;
            chain.push(cell("algorithm", if weak { "weak" } else { "yes" }, if weak { &aw.status } else { "" }, &algs));
        }
        /* keys */
        let keyless: Vec<String> = own_certs.iter().filter(|id| m.asset(id).unwrap().get("subjectKey").is_none()).cloned().collect();
        let spent: Vec<String> = keys.iter().filter(|id| { let t = stamp(m.asset(id).unwrap().get("expiresAt")); t >= 0 && t < as_of }).cloned().collect();
        if !keyless.is_empty() {
            chain.push(cell("key", "unknown", "keyUnknown", &keyless));
        } else if keys.is_empty() {
            chain.push(cell("key", "na", "", &[]));
        } else if !spent.is_empty() {
            chain.push(cell("key", "weak", "expired", &spent));
        } else {
            chain.push(cell("key", "yes", "", &keys));
        }
        /* certificate */
        let over: Vec<String> = certs.iter().filter(|id| { let t = stamp(m.asset(id).unwrap().get("notAfter")); t >= 0 && t < as_of }).cloned().collect();
        let undated: Vec<String> = certs.iter().filter(|id| stamp(m.asset(id).unwrap().get("notAfter")) < 0).cloned().collect();
        if certs.is_empty() {
            chain.push(cell("certificate", "na", "", &[]));
        } else if !over.is_empty() {
            chain.push(cell("certificate", "weak", "expired", &over));
        } else if !undated.is_empty() {
            chain.push(cell("certificate", "unknown", "validityUnknown", &undated));
        } else {
            chain.push(cell("certificate", "yes", "", &certs));
        }
        /* issuer */
        let orphan: Vec<String> = certs.iter().filter(|id| { let a = m.asset(id).unwrap(); a.get("issuerCert").is_none() && a.get("selfSigned") != Some(&J::Bool(true)) }).cloned().collect();
        if certs.is_empty() {
            chain.push(cell("issuer", "na", "", &[]));
        } else if !orphan.is_empty() {
            chain.push(cell("issuer", "unknown", "issuerUnknown", &orphan));
        } else {
            chain.push(cell("issuer", "yes", "", &certs));
        }
        /* where the key is kept */
        let secret: Vec<String> = keys.iter().filter(|id| m.is_secret(m.asset(id).unwrap())).cloned().collect();
        let by = |state: &str| -> Vec<String> { secret.iter().filter(|id| held_of(id)[0].state == state).cloned().collect() };
        let (out, lost, argued) = (by("no"), by("unknown"), by("disputed"));
        if secret.is_empty() {
            chain.push(cell("store", "na", "", &[]));
        } else if !out.is_empty() {
            chain.push(cell("store", "weak", "outsideStore", &out));
        } else if !lost.is_empty() {
            chain.push(cell("store", "unknown", "keyLocationUnknown", &lost));
        } else if !argued.is_empty() {
            chain.push(cell("store", "unknown", "storeDisputed", &argued));
        } else {
            chain.push(cell("store", "yes", "", &secret));
        }
        let (mut first, mut first_unknown): (i64, i64) = (-1, -1);
        for (i, c) in chain.iter().enumerate() {
            if (c.0 == "weak" || c.0 == "unknown") && first < 0 {
                first = i as i64;
            }
            if c.0 == "unknown" && first_unknown < 0 {
                first_unknown = i as i64;
            }
        }
        /* the kind */
        let d = st[0].state;
        let in_use = st[3].state == "yes" || st[2].state == "yes";
        let seen = in_use || st[1].state == "yes";
        let mut kind: &'static str = "inventoried";
        let mut reason = String::new();
        let mut about = String::new();
        let mut loose = "";
        for id in own {
            let a = match m.asset(id) {
                Some(a) => a,
                None => continue,
            };
            if !loose.is_empty() || !(text(a.get("type")) == "certificate" || m.is_secret(a)) {
                continue;
            }
            let h = held_of(id);
            if h[0].state == "no" {
                loose = "outsideStore";
                about = id.clone();
            } else if h[1].state == "no" {
                loose = "noOwner";
                about = id.clone();
            } else if h[2].state == "no" {
                loose = "noLifecycle";
                about = id.clone();
            }
        }
        let any_no = (1..4).any(|i| st[i].state == "no");
        let argue = st.iter().any(|s| s.state == "disputed");
        if seen && d != "yes" {
            kind = "undeclared";
            reason = (if in_use { "inUseNotDeclared" } else { "presentNotDeclared" }).to_string();
            about = String::new();
        } else if !loose.is_empty() {
            kind = "unmanaged";
            reason = loose.to_string();
        } else if first_unknown >= 0 {
            let c = &chain[first_unknown as usize];
            kind = "unknownLink";
            reason = c.1.clone();
            about = if c.2.is_empty() { String::new() } else { c.2[0].clone() };
        } else if !seen {
            kind = "unconfirmed";
            reason = (if d != "yes" { "noClaims" } else if any_no { "declaredNotFound" } else { "nothingCouldConfirm" }).to_string();
        } else if argue {
            kind = "disputed";
            reason = "sourcesDisagree".to_string();
        }
        /* the score */
        let place = m.place(&place_id);
        let rank = m.rank(place.and_then(|p| p.get("ring")));
        let w = if rank < 0 { 3 } else { RING_WEIGHT[if rank > 4 { 4 } else { rank as usize }] };
        let mut vv = status_weight(&now.status);
        let h = status_weight(&later.status) - 2;
        if h > vv {
            vv = h;
        }
        let k = kind_weight(kind);
        let l = if years >= 10 { 3 } else if years >= 5 { 2 } else if years >= 1 { 1 } else { 0 };
        let score = if k + vv > 0 { (k + vv + if in_use { 2 } else { 0 }) * w + l } else { 0 };
        let mut next: Option<(i64, J)> = None;
        for id in r {
            let a = match m.asset(id) {
                Some(a) => a,
                None => continue,
            };
            let ty = text(a.get("type"));
            if ty != "algorithm" && ty != "protocol" {
                continue;
            }
            for p in m.profiles {
                if let Some(c) = m.next_change(p, a) {
                    let t = stamp(Some(&J::s(&c.1)));
                    if next.is_none() || t < next.as_ref().unwrap().0 {
                        next = Some((t, obj! { "status" => J::s(&c.0), "on" => J::s(&c.1), "rule" => J::s(&c.2), "profile" => J::s(text(p.get("id"))), "asset" => J::s(id) }));
                    }
                }
            }
        }
        let outlived = sev(&later.status) > sev(&now.status);
        let mut states = Vec::new();
        for (i, s) in USE_STATES.iter().enumerate() {
            states.push((s.to_string(), st[i].j()));
        }
        let j = obj! {
            "id" => J::s(uid), "place" => J::s(&place_id), "asset" => J::s(text(u.get("asset"))), "with" => J::Arr(arr(u.get("with")).to_vec()),
            "purpose" => J::s(text(u.get("purpose"))), "protects" => J::s(text(u.get("protects"))), "protectYears" => J::n(years),
            "states" => J::Obj(states), "chain" => J::Arr(chain.iter().map(|c| c.3.clone()).collect()), "first" => J::n(first), "reach" => J::strs(r),
            "kind" => J::s(kind), "reason" => J::s(&reason), "about" => J::s(&about), "inUse" => J::Bool(in_use),
            "verdict" => obj! { "status" => J::s(&now.status), "profile" => J::s(&now.profile), "rule" => J::s(&now.rule), "asset" => J::s(&now.asset), "atEnd" => J::s(&later.status),
                "atEndProfile" => J::s(&later.profile), "atEndAsset" => J::s(&later.asset), "outlived" => J::Bool(outlived), "next" => next.map(|n| n.1).unwrap_or(J::Null) },
            "exposure" => obj! { "ring" => J::s(text(place.and_then(|p| p.get("ring")))), "rank" => J::n(rank), "weight" => J::n(w) },
            "score" => J::n(score),
        };
        uses.push(UseOut { j, id: uid.to_string(), place: place_id, kind, reason, score, status: now.status, outlived, states: st });
    }
    /* assets */
    let mut timeline: Vec<Event> = Vec::new();
    let mut assets_j: Vec<J> = Vec::new();
    let mut asset_res: Vec<(String, bool, Option<[Res; 3]>)> = Vec::new();
    for a in m.assets {
        let id = text(a.get("id"));
        let t = text(a.get("type"));
        let (mut u_ids, mut p_ids) = (Vec::new(), Vec::new());
        for (i, u) in m.uses.iter().enumerate() {
            if has_s(&m.reach[i], id) {
                u_ids.push(text(u.get("id")).to_string());
                push(&mut p_ids, text(u.get("place")));
            }
        }
        let falls: Vec<String> = m.assets.iter().map(|b| text(b.get("id"))).filter(|b| *b != id && has_s(&m.closure(&[b.to_string()], false), id)).map(|b| b.to_string()).collect();
        let mut o = vec![
            ("id".to_string(), J::s(id)),
            ("type".to_string(), J::s(t)),
            ("name".to_string(), J::s(match a.get("name") { Some(J::Str(s)) => s, _ => id })),
            ("uses".to_string(), J::strs(&u_ids)),
            ("places".to_string(), J::strs(&p_ids)),
            ("dependsOn".to_string(), J::strs(&m.closure(&[id.to_string()], false)[1..])),
            ("falls".to_string(), obj! { "assets" => J::strs(&falls), "uses" => J::strs(&u_ids), "places" => J::strs(&p_ids) }),
        ];
        let mut verdicts = Vec::new();
        let mut disagree = false;
        if t == "algorithm" || t == "protocol" {
            let mut said: Vec<String> = Vec::new();
            for p in m.profiles {
                let s = m.status_at(p, a, as_of);
                let nx = m.next_change(p, a);
                let pid = text(p.get("id"));
                verdicts.push(obj! { "profile" => J::s(pid), "status" => J::s(&s.0), "term" => J::s(&s.2), "rule" => J::s(&s.1), "source" => J::s(&s.3), "next" => next_j(&nx) });
                if s.0 != "unlisted" {
                    push(&mut said, &s.0);
                }
                if let Some(n) = nx {
                    let tt = stamp(Some(&J::s(&n.1)));
                    timeline.push(Event { t: tt, on: n.1, days: days(tt), what: "retires", subject: id.to_string(), profile: pid.to_string(), status: n.0, rule: n.2 });
                }
            }
            disagree = said.len() > 1;
        }
        o.push(("verdicts".to_string(), J::Arr(verdicts)));
        o.push(("disagree".to_string(), J::Bool(disagree)));
        let mut res = None;
        if t == "key" || t == "certificate" {
            let h = held_of(id);
            o.push(("managed".to_string(), h[0].j()));
            o.push(("owner".to_string(), h[1].j()));
            o.push(("lifecycle".to_string(), h[2].j()));
            res = Some(h.clone());
            let end = if t == "key" { a.get("expiresAt") } else { a.get("notAfter") };
            let te = stamp(end);
            if te >= 0 {
                timeline.push(Event { t: te, on: text(end).to_string(), days: days(te), what: if t == "key" { "keyExpires" } else { "certificateExpires" }, subject: id.to_string(), profile: String::new(), status: String::new(), rule: String::new() });
            }
        }
        asset_res.push((id.to_string(), disagree, res));
        assets_j.push(J::Obj(o));
    }
    timeline.sort_by(|x, y| x.t.cmp(&y.t).then(x.what.cmp(y.what)).then(x.subject.cmp(&y.subject)).then(x.profile.cmp(&y.profile)));
    /* places */
    let mut places_j: Vec<J> = Vec::new();
    let mut place_states: Vec<(String, &'static str)> = Vec::new();
    let mut cells = [0i64; 3];
    for p in m.places {
        let pid = text(p.get("id"));
        let mine: Vec<String> = uses.iter().filter(|u| u.place == pid).map(|u| u.id.clone()).collect();
        let (mut full, mut part) = (0, 0);
        let mut coverage = Vec::new();
        for v in VANTAGES {
            let mut state = "none";
            let mut at = -1;
            let mut at_text = String::new();
            let mut feeds: Vec<String> = Vec::new();
            for f in m.feeds {
                if text(f.get("vantage")) != v {
                    continue;
                }
                let fid = text(f.get("id"));
                for l in arr(f.get("looks")) {
                    if !m.in_scope(l.get("scope"), pid) {
                        continue;
                    }
                    push(&mut feeds, fid);
                    if text(l.get("aggregate")) == "complete" {
                        state = "full";
                    } else if state == "none" {
                        state = "partial";
                    }
                    let t = stamp(l.get("at"));
                    if t > at {
                        at = t;
                        at_text = text(l.get("at")).to_string();
                    }
                }
                for c in m.claims {
                    if c.get("feed") == Some(&J::s(fid)) && has_opt(&mine, c.get("subject")) {
                        push(&mut feeds, fid);
                        if state == "none" {
                            state = "partial";
                        }
                        let t = stamp(c.get("observedAt"));
                        if t > at {
                            at = t;
                            at_text = text(c.get("observedAt")).to_string();
                        }
                    }
                }
            }
            if state == "full" {
                full += 1;
                cells[0] += 1;
            } else if state == "partial" {
                part += 1;
                cells[1] += 1;
            } else {
                cells[2] += 1;
            }
            coverage.push(obj! { "vantage" => J::s(v), "state" => J::s(state), "at" => J::s(&at_text), "stale" => J::Bool(at >= 0 && as_of - at > m.stale), "feeds" => J::strs(&feeds) });
        }
        let rank = m.rank(p.get("ring"));
        let score = uses.iter().filter(|u| u.place == pid).map(|u| u.score).max().unwrap_or(0).max(0);
        let state: &'static str = if !mine.is_empty() { "inventoried" } else if full > 0 { "empty" } else if part > 0 { "partial" } else { "uncovered" };
        place_states.push((pid.to_string(), state));
        places_j.push(obj! {
            "id" => J::s(pid), "name" => J::s(match p.get("name") { Some(J::Str(s)) => s, _ => pid }), "type" => J::s(text(p.get("type"))), "boundary" => J::s(text(p.get("boundary"))),
            "ring" => J::s(text(p.get("ring"))), "rank" => J::n(rank), "ref" => J::s(text(p.get("ref"))), "coverage" => J::Arr(coverage), "uses" => J::strs(&mine), "state" => J::s(state), "score" => J::n(score),
        });
    }
    /* findings */
    let mut findings: Vec<(i64, String, J)> = Vec::new();
    for u in &uses {
        if u.score > 0 {
            findings.push((u.score, u.id.clone(), obj! { "on" => J::s("use"), "subject" => J::s(&u.id), "kind" => J::s(u.kind), "reason" => J::s(&u.reason), "verdict" => J::s(&u.status), "score" => J::n(u.score) }));
        }
    }
    for (pid, state) in &place_states {
        if *state == "uncovered" {
            findings.push((0, pid.clone(), obj! { "on" => J::s("place"), "subject" => J::s(pid), "kind" => J::s("uncovered"), "reason" => J::s(""), "verdict" => J::s(""), "score" => J::n(0) }));
        }
    }
    findings.sort_by(|x, y| y.0.cmp(&x.0).then(x.1.cmp(&y.1)));
    /* disagreements */
    let mut disagreements: Vec<J> = Vec::new();
    let mut open = 0;
    let mut note = |subject: &str, attr: &str, r: &Res, list: &mut Vec<J>| {
        if r.disputed {
            if !r.adjudicated {
                open += 1;
            }
            list.push(obj! { "subject" => J::s(subject), "attribute" => J::s(attr), "yes" => J::strs(&r.yes), "no" => J::strs(&r.no), "adjudicated" => J::Bool(r.adjudicated) });
        }
    };
    for u in &uses {
        for (i, s) in USE_STATES.iter().enumerate() {
            note(&u.id, s, &u.states[i], &mut disagreements);
        }
    }
    for (id, _, res) in &asset_res {
        if let Some(h) = res {
            for (i, s) in ASSET_ATTRS.iter().enumerate() {
                note(id, s, &h[i], &mut disagreements);
            }
        }
    }
    let count = |names: &[&str], f: &dyn Fn(&str) -> i64| -> J { J::Obj(names.iter().map(|n| (n.to_string(), J::n(f(n)))).collect()) };
    let kind_names: Vec<&str> = KINDS.iter().map(|k| k.0).collect();
    let kinds = count(&kind_names, &|k| uses.iter().filter(|u| u.kind == k).count() as i64);
    let verdicts = count(&["unlisted", "acceptable", "deprecated", "legacy", "disallowed"], &|s| uses.iter().filter(|u| u.status == s).count() as i64);
    let states = count(&PLACE_STATES, &|s| place_states.iter().filter(|p| p.1 == s).count() as i64);
    let (mut expired, mut expiring, mut retiring) = (0, 0, 0);
    for e in &timeline {
        if e.what == "retires" {
            if e.days <= m.horizon {
                retiring += 1;
            }
        } else if e.days < 0 {
            expired += 1;
        } else if e.days <= m.horizon {
            expiring += 1;
        }
    }
    let split = asset_res.iter().filter(|a| a.1).count() as i64;
    let outlived = uses.iter().filter(|u| u.outlived).count() as i64;
    let meta = ds.get("meta").unwrap();
    obj! {
        "ok" => J::Bool(true), "version" => J::s(ENGINE_VERSION), "contract" => J::s(CONTRACT), "asOf" => meta.get("asOf").cloned().unwrap_or(J::Null),
        "summary" => obj! {
            "places" => J::n(places_j.len() as i64), "assets" => J::n(assets_j.len() as i64), "uses" => J::n(uses.len() as i64), "feeds" => J::n(m.feeds.len() as i64), "claims" => J::n(m.claims.len() as i64),
            "profiles" => J::n(m.profiles.len() as i64), "findings" => J::n(findings.len() as i64), "kinds" => kinds, "verdicts" => verdicts, "placeStates" => states,
            "coverage" => obj! { "full" => J::n(cells[0]), "partial" => J::n(cells[1]), "none" => J::n(cells[2]) }, "disagreements" => J::n(open), "profileDisagreements" => J::n(split),
            "expired" => J::n(expired), "expiring" => J::n(expiring), "retiring" => J::n(retiring), "outlived" => J::n(outlived), "horizonDays" => J::n(m.horizon),
        },
        "places" => J::Arr(places_j), "uses" => J::Arr(uses.into_iter().map(|u| u.j).collect()), "assets" => J::Arr(assets_j), "findings" => J::Arr(findings.into_iter().map(|f| f.2).collect()),
        "timeline" => J::Arr(timeline.iter().map(|e| obj! { "on" => J::s(&e.on), "days" => J::n(e.days), "what" => J::s(e.what), "subject" => J::s(&e.subject), "profile" => J::s(&e.profile), "status" => J::s(&e.status), "rule" => J::s(&e.rule) }).collect()),
        "disagreements" => J::Arr(disagreements),
        "profiles" => J::Arr(m.profiles.iter().map(|p| obj! { "id" => J::s(text(p.get("id"))), "name" => J::s(match p.get("name") { Some(J::Str(s)) => s, _ => text(p.get("id")) }), "version" => J::s(text(p.get("version"))),
            "published" => J::s(text(p.get("published"))), "checkedAt" => J::s(text(p.get("checkedAt"))), "checkedAgainst" => J::s(text(p.get("checkedAgainst"))), "rules" => J::n(arr(p.get("rules")).len() as i64) }).collect()),
    }
}

/* ---- provenance ---- */
fn provenance(ds: &J, subject: Option<&J>) -> J {
    let m = M::new(ds);
    let sid = match subject {
        Some(J::Str(s)) => Some(s.as_str()),
        _ => None,
    };
    let mut kind = "";
    let mut places: Vec<String> = Vec::new();
    let mut typ = "";
    if let Some(s) = sid {
        for u in m.uses {
            if text(u.get("id")) == s && is_str(u.get("id")) {
                kind = "use";
                places = vec![text(u.get("place")).to_string()];
                typ = m.typ(text(u.get("asset")));
            }
        }
        if kind.is_empty() {
            if let Some(a) = m.asset(s) {
                kind = "asset";
                places = m.places_of(s);
                typ = text(a.get("type"));
            }
        }
        if kind.is_empty() && m.place(s).is_some() {
            kind = "place";
            places = vec![s.to_string()];
        }
    }
    if kind.is_empty() {
        return obj! { "ok" => J::Bool(false), "problems" => J::Arr(vec![obj! { "path" => J::s("subject"), "message" => J::s(&format!("is not a known use, asset or place: {}", show(subject))) }]) };
    }
    let s = sid.unwrap();
    let mut subjects = vec![s.to_string()];
    if kind == "place" {
        for u in m.uses {
            if text(u.get("place")) == s {
                subjects.push(text(u.get("id")).to_string());
            }
        }
    }
    let (mut claims, mut adjudications, mut looks, mut rules) = (Vec::new(), Vec::new(), Vec::new(), Vec::new());
    for (i, c) in m.claims.iter().enumerate() {
        if has_opt(&subjects, c.get("subject")) {
            claims.push(obj! { "index" => J::n(i as i64), "claim" => c.clone() });
        }
    }
    for (i, j) in m.adjudications.iter().enumerate() {
        if has_opt(&subjects, j.get("subject")) {
            adjudications.push(obj! { "index" => J::n(i as i64), "adjudication" => j.clone() });
        }
    }
    for f in m.feeds {
        for (i, l) in arr(f.get("looks")).iter().enumerate() {
            let covered = places.iter().any(|p| m.in_scope(l.get("scope"), p));
            if covered && (kind == "place" || l.get("types").is_none() || has_j(arr(l.get("types")), typ)) {
                looks.push(obj! { "feed" => f.get("id").cloned().unwrap_or(J::Null), "vantage" => f.get("vantage").cloned().unwrap_or(J::Null), "index" => J::n(i as i64), "look" => l.clone() });
            }
        }
    }
    if kind == "asset" && (typ == "algorithm" || typ == "protocol") {
        let a = m.asset(s).unwrap();
        for p in m.profiles {
            for r in arr(p.get("rules")) {
                if m.matches(r, a) {
                    rules.push(obj! { "profile" => p.get("id").cloned().unwrap_or(J::Null), "rule" => r.clone() });
                }
            }
        }
    }
    obj! { "ok" => J::Bool(true), "subject" => J::s(s), "kind" => J::s(kind), "places" => J::strs(&places), "claims" => J::Arr(claims), "adjudications" => J::Arr(adjudications), "looks" => J::Arr(looks), "rules" => J::Arr(rules) }
}

/* ---- one entry point, the same for both engines ---- */
pub fn run(request: &J) -> J {
    let fail = |path: &str, message: &str| obj! { "ok" => J::Bool(false), "problems" => J::Arr(vec![obj! { "path" => J::s(path), "message" => J::s(message) }]) };
    if !request.is_obj() {
        return fail("", "the request must be an object with an op");
    }
    let op = match request.get("op") {
        Some(J::Str(s)) => s.as_str(),
        _ => "",
    };
    if op == "none" {
        return obj! { "ok" => J::Bool(true), "version" => J::s(ENGINE_VERSION), "contract" => J::s(CONTRACT) };
    }
    if op != "validate" && op != "analyze" && op != "provenance" {
        return fail("op", "must be one of none, validate, analyze, provenance");
    }
    let problems = validate(request.get("dataset"));
    if op == "validate" {
        return obj! { "ok" => J::Bool(problems.is_empty()), "problems" => J::Arr(problems) };
    }
    if !problems.is_empty() {
        return obj! { "ok" => J::Bool(false), "problems" => J::Arr(problems) };
    }
    let ds = request.get("dataset").unwrap();
    if op == "analyze" {
        analyze(ds)
    } else {
        provenance(ds, request.get("subject"))
    }
}

pub fn run_text(input: &[u8]) -> String {
    let out = match json::parse(input) {
        Some(r) => run(&r),
        None => obj! { "ok" => J::Bool(false), "problems" => J::Arr(vec![obj! { "path" => J::s(""), "message" => J::s("the request is not JSON") }]) },
    };
    let mut s = String::new();
    json::write(&out, &mut s);
    s
}

/* ---- the WebAssembly boundary: bytes in, length-prefixed bytes out ---- */
#[no_mangle]
pub extern "C" fn keyoza_alloc(len: usize) -> *mut u8 {
    let mut v: Vec<u8> = Vec::with_capacity(len.max(1));
    let p = v.as_mut_ptr();
    std::mem::forget(v);
    p
}
#[no_mangle]
pub unsafe extern "C" fn keyoza_free(ptr: *mut u8, len: usize) {
    drop(Vec::from_raw_parts(ptr, 0, len.max(1)));
}
#[no_mangle]
pub unsafe extern "C" fn keyoza_run(ptr: *const u8, len: usize) -> *mut u8 {
    let input = std::slice::from_raw_parts(ptr, len);
    let text = run_text(input);
    let bytes = text.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len() + 4);
    out.extend_from_slice(&(bytes.len() as u32).to_le_bytes());
    out.extend_from_slice(bytes);
    let p = out.as_mut_ptr();
    std::mem::forget(out);
    p
}
