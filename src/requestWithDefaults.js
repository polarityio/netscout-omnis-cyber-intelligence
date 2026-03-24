/*
 * Copyright (c) 2024, Polarity.io, Inc.
 */

const request = require('postman-request');
const { getLogger } = require('./logger');
const { RequestError } = require('./responses');

const ACCEPTED_STATUS_CODES = new Set([200, 201, 401, 403, 404, 429, 500, 502, 503, 504]);

class RequestWithDefaults {
  constructor() {
    this._defaultsRequest = request.defaults({});
  }

  async request(requestOptions) {
    return new Promise((resolve, reject) => {
      const Logger = getLogger();
      this._defaultsRequest(requestOptions, (err, response) => {
        if (err) return reject(err);
        Logger.trace({ requestOptions: { ...requestOptions, headers: '***' }, statusCode: response.statusCode }, 'HTTP Response');

        if (!ACCEPTED_STATUS_CODES.has(response.statusCode)) {
          return reject(
            new RequestError(
              `Unexpected HTTP status code: ${response.statusCode}`,
              response.statusCode,
              response.body,
              { ...requestOptions, headers: '***' }
            )
          );
        }
        resolve(response);
      });
    });
  }
}

module.exports = new RequestWithDefaults();
