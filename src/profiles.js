/*! keyoza profiles: attaches policy profile modules to a dataset. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* A profile is data. A dataset names the profiles it wants in meta.profiles; this puts the ones that are loaded into dataset.profiles,
   where the engines read them. Profiles the dataset already carries are left alone. Nothing is judged without a profile. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KeyozaProfiles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* library: { id: profile }. only: optional list of ids to use instead of meta.profiles. Returns { dataset, missing }. */
  function attach(ds, library, only) {
    if (!ds || typeof ds !== 'object' || Array.isArray(ds)) return { dataset: ds, missing: [] };
    var wanted = Array.isArray(only) ? only : ds.meta && Array.isArray(ds.meta.profiles) ? ds.meta.profiles : [];
    var own = Array.isArray(ds.profiles) ? ds.profiles : [], out = Array.isArray(only) ? [] : own.slice(), missing = [];
    wanted.forEach(function (id) {
      if (out.some(function (p) { return p && p.id === id; })) return;
      var kept = own.filter(function (p) { return p && p.id === id; })[0];
      if (kept) out.push(kept); else if (library && library[id]) out.push(library[id]); else missing.push(id);
    });
    var copy = {}; Object.keys(ds).forEach(function (k) { copy[k] = ds[k]; }); copy.profiles = out;
    return { dataset: copy, missing: missing };
  }
  return { attach: attach };
});
