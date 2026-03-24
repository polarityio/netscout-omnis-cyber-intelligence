/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * Transforms raw OCI API responses into Polarity block data.
 *
 * NOTE (INT-1739): All field paths below are HYPOTHESIZED based on OCI/ATLAS product
 * documentation and standard NDR response conventions. Each field is annotated with
 * its expected source. Validate and correct all field paths against live OCI responses
 * before production deployment.
 *
 * Expected hypothetical top-level response shape:
 * {
 *   "indicator": {
 *     "value": "1.2.3.4",
 *     "type": "ip",
 *     "verdict": "malicious",          // e.g. "malicious" | "suspicious" | "benign" | "unknown"
 *     "atlasScore": 85,                // 0–100 ATLAS threat score
 *     "severity": "high",              // "critical" | "high" | "medium" | "low"
 *     "categories": ["botnet", "c2"],  // threat category tags
 *     "firstSeen": "2024-01-15T00:00:00Z",
 *     "lastSeen":  "2024-11-20T12:34:56Z",
 *     "detectionCount": 142,
 *     "atlas": {
 *       "score": 85,
 *       "description": "...",
 *       "confidence": "high",
 *       "indicators": [...]            // related sub-indicators
 *     },
 *     "relatedIndicators": [           // correlated threat indicators
 *       { "value": "evil.com", "type": "domain", "verdict": "malicious" }
 *     ]
 *   }
 * }
 */

const _ = require('lodash');
const { parseErrorToReadableJSON } = require('./responses');

/**
 * Transforms a raw OCI indicator API response body into Polarity block data.
 *
 * @param {Object} body - Parsed JSON response body
 * @param {Object} entity - Polarity entity object
 * @param {Object} options - Integration options
 * @returns {Object} Polarity block detail payload
 */
const transformIndicatorResult = (body, entity, options) => {
  // TODO INT-1739: Adjust the root field path based on actual response structure
  const indicator = _.get(body, 'indicator', body);

  const verdict = _.get(indicator, 'verdict', 'unknown');
  const atlasScore = _.get(indicator, 'atlasScore', _.get(indicator, 'atlas.score', null));
  const severity = _.get(indicator, 'severity', null);
  const categories = _.get(indicator, 'categories', []);
  const firstSeen = _.get(indicator, 'firstSeen', null);
  const lastSeen = _.get(indicator, 'lastSeen', null);
  const detectionCount = _.get(indicator, 'detectionCount', null);
  const atlasDescription = _.get(indicator, 'atlas.description', null);
  const atlasConfidence = _.get(indicator, 'atlas.confidence', null);
  const relatedIndicators = _.get(indicator, 'relatedIndicators', []);

  // Build the deep-link URL based on entity type
  const deepLink = _buildDeepLink(entity, options);

  return {
    deepLink,
    verdict,
    atlasScore,
    severity,
    categories,
    firstSeen,
    lastSeen,
    detectionCount,
    atlas: {
      score: atlasScore,
      description: atlasDescription,
      confidence: atlasConfidence
    },
    relatedIndicators: relatedIndicators.map((rel) => ({
      value: _.get(rel, 'value', ''),
      type: _.get(rel, 'type', ''),
      verdict: _.get(rel, 'verdict', 'unknown')
    })),
    entityType: entity.type,
    entityValue: entity.value
  };
};

/**
 * Builds the OCI console deep-link URL for an entity.
 *
 * NOTE (INT-1739): Deep-link path structure is hypothesized. Validate against OCI UI.
 * Common patterns observed in NDR consoles:
 *   /investigate/host/{ip}
 *   /investigate/indicator/{value}
 *   /hosts/{ip}/details
 */
const _buildDeepLink = (entity, options) => {
  const baseUiUrl = (options.uiUrl || options.url || '').replace(/\/$/, '');

  if (entity.type === 'IPv4') {
    // TODO INT-1739: Confirm IP investigation deep-link path
    return `${baseUiUrl}/investigate/host/${entity.value}`;
  }

  // Domains and hashes
  // TODO INT-1739: Confirm indicator deep-link path and whether it's /indicator/ or /investigate/
  return `${baseUiUrl}/investigate/indicator/${encodeURIComponent(entity.value)}`;
};

/**
 * Generates the summary tags shown in the Polarity channel bar.
 */
const buildSummary = (details) => {
  const tags = [];

  if (details.verdict && details.verdict !== 'unknown') {
    tags.push(_.capitalize(details.verdict));
  }

  if (details.atlasScore !== null) {
    tags.push(`ATLAS: ${details.atlasScore}`);
  }

  if (details.categories && details.categories.length > 0) {
    tags.push(details.categories[0]);
    if (details.categories.length > 1) {
      tags.push(`+${details.categories.length - 1} categories`);
    }
  }

  if (tags.length === 0) {
    tags.push('OCI Result');
  }

  return tags;
};

module.exports = { transformIndicatorResult, buildSummary, parseErrorToReadableJSON };
