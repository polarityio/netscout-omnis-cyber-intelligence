/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * Dispatches entity lookups to the OCI Indicators API based on entity type.
 *
 * NOTE (INT-1739): OCI endpoint paths and query parameter names are HYPOTHESIZED.
 * Validate all endpoint paths and params against a live OCI instance before production.
 *
 * Hypothesized endpoint:
 *   GET {url}/api/v1/indicators?type={type}&value={value}
 *
 * Where {type} maps as follows:
 *   IPv4   → "ip"
 *   domain → "domain"
 *   MD5    → "hash"
 *   SHA256 → "hash"
 *
 * Alternative endpoint patterns also commonly seen in NDR products:
 *   GET {url}/api/v1/hosts/{ip}           (IP-specific resource path)
 *   GET {url}/api/v1/indicators/{value}   (value in path, no type param)
 */

const _ = require('lodash');
const authenticatedRequest = require('./authenticatedRequest');
const { transformIndicatorResult, buildSummary } = require('./dataTransformations');
const { getLogger } = require('./logger');

const HTTP_NOT_FOUND_404 = 404;

// Maps Polarity entity type to OCI indicator type query parameter
// TODO INT-1739: Confirm OCI type names against live API
const ENTITY_TYPE_MAP = {
  IPv4: 'ip',
  domain: 'domain',
  MD5: 'hash',
  SHA256: 'hash'
};

/**
 * Looks up a single entity against OCI and returns a formatted Polarity result object,
 * or null if no result was found.
 *
 * @param {Object} entity - Polarity entity
 * @param {Object} options - Integration options (url, uiUrl, apiKey, etc.)
 * @returns {Object|null} Polarity lookup result or null
 */
const lookupEntity = async (entity, options) => {
  const Logger = getLogger();
  const ociType = ENTITY_TYPE_MAP[entity.type];

  if (!ociType) {
    Logger.debug({ entityType: entity.type }, 'Unsupported entity type — skipping');
    return null;
  }

  // TODO INT-1739: Confirm endpoint path (see module-level comment for alternatives)
  const requestOptions = {
    uri: `${options.url}/api/v1/indicators`,
    qs: {
      type: ociType,
      value: entity.value
    },
    method: 'GET',
    json: true,
    rejectUnauthorized: false
  };

  Logger.trace({ entity: entity.value, type: ociType, uri: requestOptions.uri }, 'OCI lookup request');

  const response = await authenticatedRequest(requestOptions, options);

  if (response.statusCode === HTTP_NOT_FOUND_404) {
    Logger.debug({ entity: entity.value }, 'OCI returned 404 — no data for entity');
    return { entity, data: null };
  }

  const body = response.body;

  // Treat empty body as no result
  if (!body || (typeof body === 'object' && Object.keys(body).length === 0)) {
    return { entity, data: null };
  }

  const details = transformIndicatorResult(body, entity, options);
  const summary = buildSummary(details);

  return {
    entity,
    data: {
      summary,
      details
    }
  };
};

/**
 * Processes a batch of entities and returns Polarity lookup results.
 * Empty results (data: null) are included to suppress further lookups for missing entities.
 *
 * @param {Array} entities
 * @param {Object} options
 * @param {Function} limiter - Bottleneck limiter.schedule
 * @returns {Array} Array of Polarity lookup result objects
 */
const getLookupResults = async (entities, options, limiter) => {
  const Logger = getLogger();

  const results = await Promise.all(
    entities.map((entity) =>
      limiter(() => lookupEntity(entity, options)).catch((err) => {
        Logger.error({ err, entity: entity.value }, 'Error looking up OCI entity');
        return {
          entity,
          isVolatile: true,
          data: {
            summary: ['Lookup Error'],
            details: {
              errorMessage: err.message,
              errorName: err.name,
              isError: true
            }
          }
        };
      })
    )
  );

  return results.filter(Boolean);
};

module.exports = { getLookupResults };
