/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * Logger is injected by the Polarity platform via startup(logger).
 * setLogger() must be called before any module that uses getLogger().
 */

let Logger = null;

const getLogger = () => Logger;

const setLogger = (logger) => {
  Logger = logger;
};

module.exports = { getLogger, setLogger };
