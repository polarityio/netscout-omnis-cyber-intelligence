/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * Wraps requestWithDefaults with:
 *  - Automatic Bearer token injection
 *  - One 401 retry (invalidates token + re-auths)
 *  - 429/5xx logging
 *
 * NOTE (INT-1739): Token header format is assumed to be "Authorization: Bearer <token>".
 * OCI may instead use a Cookie (NSSESSIONID=<token>) or a custom header (X-Auth-Token).
 * Update _injectAuthHeader() once confirmed against a live OCI instance.
 */

const generateAccessToken = require('./generateAccessToken');
const { invalidateToken } = require('./tokenCache');
const { getLogger } = require('./logger');
const requestWithDefaults = require('./requestWithDefaults');
const { RetryRequestError } = require('./responses');

const MAX_AUTH_RETRIES = 1;

const _injectAuthHeader = (requestOptions, token) => ({
  ...requestOptions,
  headers: {
    ...(requestOptions.headers || {}),
    // TODO INT-1739: Confirm token header format. Alternatives:
    //   Cookie: `NSSESSIONID=${token}`
    //   'X-Auth-Token': token
    Authorization: `Bearer ${token}`
  }
});

const authenticatedRequest = async (requestOptions, options, retryCount = 0) => {
  const Logger = getLogger();

  const token = await generateAccessToken(options);
  const reqWithAuth = _injectAuthHeader(requestOptions, token);

  let response;
  try {
    response = await requestWithDefaults.request(reqWithAuth);
  } catch (err) {
    err.source = 'authenticatedRequest';
    throw err;
  }

  const { statusCode } = response;

  if (statusCode === 401 && retryCount < MAX_AUTH_RETRIES) {
    Logger.debug('OCI returned 401 — invalidating token cache and retrying');
    invalidateToken(options);
    return authenticatedRequest(requestOptions, options, retryCount + 1);
  }

  if (statusCode === 429) {
    Logger.warn({ uri: requestOptions.uri }, 'OCI rate limit hit (429) — consider increasing minTime option');
    throw new RetryRequestError(
      'OCI API rate limit reached (429). Reduce Max Concurrent Requests or increase Min Time Between Requests.',
      429,
      response.body,
      { ...requestOptions, headers: '***' }
    );
  }

  if (statusCode >= 500) {
    Logger.warn({ statusCode, uri: requestOptions.uri }, 'OCI server error');
    throw new RetryRequestError(
      `OCI server error (${statusCode}). The service may be temporarily unavailable.`,
      statusCode,
      response.body,
      { ...requestOptions, headers: '***' }
    );
  }

  return response;
};

module.exports = authenticatedRequest;
