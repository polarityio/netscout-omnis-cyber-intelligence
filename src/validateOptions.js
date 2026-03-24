/*
 * Copyright (c) 2024, Polarity.io, Inc.
 */

const _ = require('lodash');
const { getLogger } = require('./logger');

const validateOptions = async (options, callback) => {
  const Logger = getLogger();
  const errors = [];

  const url = _.get(options, 'url.value', '').trim();
  const uiUrl = _.get(options, 'uiUrl.value', '').trim();
  const apiKey = _.get(options, 'apiKey.value', '').trim();

  if (!url) {
    errors.push({
      key: 'url',
      message: 'OCI API Base URL is required. Example: https://oci.company.com'
    });
  } else if (!_isValidUrl(url)) {
    errors.push({
      key: 'url',
      message: 'OCI API Base URL must be a valid HTTP or HTTPS URL. Example: https://oci.company.com'
    });
  }

  if (uiUrl && !_isValidUrl(uiUrl)) {
    errors.push({
      key: 'uiUrl',
      message: 'OCI Console UI URL must be a valid HTTP or HTTPS URL, or left empty.'
    });
  }

  if (!apiKey) {
    errors.push({
      key: 'apiKey',
      message: 'API Key is required.'
    });
  }

  Logger.debug({ errorCount: errors.length }, 'validateOptions complete');
  return callback(null, errors);
};

const _isValidUrl = (str) => {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (_) {
    return false;
  }
};

module.exports = validateOptions;
