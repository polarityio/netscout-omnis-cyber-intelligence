/*
 * Copyright (c) 2024, Polarity.io, Inc.
 */

class RequestError extends Error {
  constructor(message, status, description, requestOptions) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
    this.description = description;
    this.requestOptions = requestOptions;
  }
}

class TokenRequestError extends Error {
  constructor(message, status, description, requestOptions) {
    super(message);
    this.name = 'TokenRequestError';
    this.status = status;
    this.description = description;
    this.requestOptions = requestOptions;
  }
}

class RetryRequestError extends Error {
  constructor(message, status, description, requestOptions) {
    super(message);
    this.name = 'RetryRequestError';
    this.status = status;
    this.description = description;
    this.requestOptions = requestOptions;
  }
}

const parseErrorToReadableJSON = (error) => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      status: error.status,
      description: error.description,
      requestOptions: error.requestOptions,
      stack: error.stack
    };
  }
  return error;
};

module.exports = {
  RequestError,
  TokenRequestError,
  RetryRequestError,
  parseErrorToReadableJSON
};
