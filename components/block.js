/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * Polarity Ember component for the NetScout OCI integration block.
 *
 * Computed properties:
 *   verdictClass    — CSS class suffix for verdict pill color
 *   severityClass   — CSS class suffix for severity badge color
 *   hasCategories   — true if categories array is non-empty
 *   hasAtlas        — true if ATLAS description or confidence is present
 *   hasRelated      — true if relatedIndicators array is non-empty
 *   atlasScoreClass — CSS class for ATLAS score color band
 */
'use strict';

const OciBlockComponent = PolarityComponent.extend({
  details: Ember.computed.alias('block.data.details'),

  verdictClass: Ember.computed('details.verdict', function () {
    const v = (this.get('details.verdict') || 'unknown').toLowerCase();
    const map = {
      malicious: 'malicious',
      suspicious: 'suspicious',
      benign: 'benign',
      clean: 'benign',
      unknown: 'unknown'
    };
    return map[v] || 'unknown';
  }),

  severityClass: Ember.computed('details.severity', function () {
    const s = (this.get('details.severity') || '').toLowerCase();
    const map = {
      critical: 'critical',
      high: 'high',
      medium: 'medium',
      low: 'low'
    };
    return map[s] || 'unknown';
  }),

  atlasScoreClass: Ember.computed('details.atlasScore', function () {
    const score = this.get('details.atlasScore');
    if (score === null || score === undefined) return 'unknown';
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'medium';
    if (score >= 20) return 'low';
    return 'benign';
  }),

  hasCategories: Ember.computed('details.categories', function () {
    const cats = this.get('details.categories');
    return Array.isArray(cats) && cats.length > 0;
  }),

  hasAtlas: Ember.computed('details.atlas', function () {
    const atlas = this.get('details.atlas');
    return !!(atlas && (atlas.description || atlas.confidence));
  }),

  hasRelated: Ember.computed('details.relatedIndicators', function () {
    const rel = this.get('details.relatedIndicators');
    return Array.isArray(rel) && rel.length > 0;
  }),

  atlasOpen: false,
  relatedOpen: false,

  actions: {
    toggleAtlas() {
      this.toggleProperty('atlasOpen');
    },
    toggleRelated() {
      this.toggleProperty('relatedOpen');
    },
    copyValue(value) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
  }
});

export default OciBlockComponent;
