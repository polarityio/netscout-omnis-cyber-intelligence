/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * Exchanges the configured API key for an OCI session token.
 *
 * NOTE (INT-1739): Auth endpoint path and response format are based on product documentation
 * review. Validate the following against a live OCI instance:
 *   - Endpoint path: POST /api/apiauth  (may need adjustment)
 *   - Request body format: { "key": "<apiKey>" } vs form-encoded vs query param
 *   - Response format: plain text token string vs JSON { "token": "..." }
 *
 * The current implementation handles both a plain-text body response and a JSON
 * body with a "token" or "sessionId" field.
 */

const requestWithDefaults = require('./requestWithDefaults');
const { getLogger } = require('./logger');
const { getTokenFromCache, setTokenInCache } = require('./tokenCache');
const { TokenRequestError } = require('./responses');

const generateAccessToken = async (options) => {
  const Logger = getLogger();

  const cached = getTokenFromCache(options);
  if (cached) return cached;

  // TODO INT-1739: Confirm auth endpoint path against live OCI instance
  const requestOptions = {
    uri: `${options.url}/api/apiauth`,
    method: 'POST',
    json: true,
    // TODO INT-1739: Confirm whether body uses "key" or another field name
    body: { key: options.apiKey },
    rejectUnauthorized: false
  };

  let response;
  try {
    response = await requestWithDefaults.request(requestOptions);
  } catch (err) {
    err.source = 'generateAccessToken';
    throw err;
  }

  const { statusCode, body } = response;

  // Extract token: handle plain string body, JSON { token }, or JSON { sessionId }
  let token = null;
  if (statusCode === 200 || statusCode === 201) {
    if (typeof body === 'string' && body.trim().length > 0) {
      token = body.trim();
    } else if (typeof body === 'object') {
      token = body.token || body.sessionId || body.access_token || body.apiToken || null;
    }
  }

  if (!token) {
    Logger.error({ statusCode, body }, 'OCI authentication failed — no token in response');

    let detail = `Authentication failed (HTTP ${statusCode}). Check your API Key.`;
    if (statusCode === 401 || statusCode === 403) {
      detail = 'The provided API Key was rejected by OCI. Verify the key is correct and active.';
    }

    throw new TokenRequestError(detail, statusCode, body, {
      ...requestOptions,
      body: { key: '***' }
    });
  }

  setTokenInCache(options, token);
  Logger.debug('OCI session token acquired and cached');
  return token;
};

module.exports = generateAccessToken;
