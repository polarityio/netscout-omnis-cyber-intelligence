/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * OCI sessions are keyed by (url + apiKey) so different tenants/keys get independent caches.
 *
 * NOTE (INT-1739): OCI token TTL is undocumented. We cache indefinitely and rely on the 401
 * retry in authenticatedRequest to invalidate on expiry. Adjust _getTokenKey if multiple
 * simultaneous OCI instances with different keys are needed.
 */

const tokenCache = new Map();

const _getTokenKey = (options) => `${options.url}__${options.apiKey}`;

const getTokenFromCache = (options) => tokenCache.get(_getTokenKey(options));

const setTokenInCache = (options, token) => tokenCache.set(_getTokenKey(options), token);

const invalidateToken = (options) => tokenCache.delete(_getTokenKey(options));

module.exports = { getTokenFromCache, setTokenInCache, invalidateToken };
