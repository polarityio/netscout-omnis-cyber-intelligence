/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * NetScout Omnis Cyber Intelligence — Polarity integration entry point.
 *
 * NOTE (INT-1739): This integration targets an on-premise NetScout OCI appliance.
 * All endpoint paths and response field names are hypothesized from available product
 * documentation. Each TODO comment marks a location that MUST be validated against
 * a live OCI instance before production use.
 */

'use strict';

const Bottleneck = require('bottleneck');
const _ = require('lodash');
const { setLogger, getLogger } = require('./src/logger');
const { getLookupResults } = require('./src/getLookupResults');
const validateOptions = require('./src/validateOptions');
const { parseErrorToReadableJSON } = require('./src/responses');

let limiter = null;

const startup = (logger) => {
  setLogger(logger);

  // Limiter will be reconfigured on first doLookup with user options.
  // Initialized with safe defaults here.
  limiter = new Bottleneck({
    maxConcurrent: 5,
    minTime: 200
  });

  getLogger().info('NetScout Omnis Cyber Intelligence integration started');
};

const _getLimiter = (options) => {
  const maxConcurrent = Math.max(1, parseInt(_.get(options, 'maxConcurrent.value', 5), 10));
  const minTime = Math.max(0, parseInt(_.get(options, 'minTime.value', 200), 10));

  if (
    !limiter ||
    limiter.options.maxConcurrent !== maxConcurrent ||
    limiter.options.minTime !== minTime
  ) {
    limiter = new Bottleneck({ maxConcurrent, minTime });
    getLogger().debug({ maxConcurrent, minTime }, 'Bottleneck limiter reconfigured');
  }

  return limiter;
};

const _flattenOptions = (options) =>
  Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v.value !== undefined ? v.value : v]));

const doLookup = async (entities, options, callback) => {
  const Logger = getLogger();
  const flatOptions = _flattenOptions(options);

  try {
    const activeLimiter = _getLimiter(options);
    const results = await getLookupResults(entities, flatOptions, activeLimiter.schedule.bind(activeLimiter));
    Logger.debug({ resultCount: results.length }, 'doLookup complete');
    callback(null, results);
  } catch (err) {
    const readableError = parseErrorToReadableJSON(err);
    Logger.error({ err: readableError }, 'Unexpected error in doLookup');
    callback({
      detail: 'Unexpected error during OCI lookup',
      err: readableError
    });
  }
};

module.exports = {
  startup,
  doLookup,
  validateOptions
};
