/*
 * Copyright (c) 2024, Polarity.io, Inc.
 *
 * NetScout Omnis Cyber Intelligence integration configuration.
 *
 * OCI is an on-premise NDR appliance. Self-signed TLS certificates are common
 * in enterprise deployments, so rejectUnauthorized is set to false by default.
 * Administrators should set it to true if their OCI instance uses a valid CA cert.
 *
 * NOTE (INT-1739): Endpoint paths and token header format are hypothesized based on
 * available product documentation. Validate against a live OCI instance and update
 * accordingly before production deployment.
 */
module.exports = {
  name: 'NetScout Omnis Cyber Intelligence',
  acronym: 'OCI',
  description:
    'Enrich IPv4 addresses, domains, and file hashes with NetScout Omnis Cyber Intelligence threat data powered by ATLAS Threat Intelligence. Provides verdict, risk score, threat categories, and a pivot link to the OCI Host Investigation console.',
  entityTypes: ['IPv4', 'domain', 'MD5', 'SHA256'],
  defaultColor: 'light-blue',
  styles: ['./styles/styles.less'],
  onDemandOnly: false,
  block: {
    component: {
      file: './components/block.js'
    },
    template: {
      file: './templates/block.hbs'
    }
  },
  request: {
    cert: '',
    key: '',
    passphrase: '',
    ca: '',
    proxy: '',
    // OCI runs on-premise and commonly uses self-signed TLS certificates.
    // Set to true if your OCI instance uses a certificate issued by a trusted CA.
    rejectUnauthorized: false
  },
  logging: {
    level: 'info'
  },
  options: [
    {
      key: 'url',
      name: 'OCI API Base URL',
      description:
        'The base URL for your NetScout Omnis Cyber Intelligence instance API. Do not include a trailing slash. Example: https://oci.company.com',
      default: '',
      type: 'text',
      userCanEdit: false,
      adminOnly: true
    },
    {
      key: 'uiUrl',
      name: 'OCI Console UI URL',
      description:
        'The base URL for the OCI console used to generate deep-link pivot URLs (Host Investigation). Often the same as the API Base URL. Do not include a trailing slash. Example: https://oci.company.com',
      default: '',
      type: 'text',
      userCanEdit: false,
      adminOnly: true
    },
    {
      key: 'apiKey',
      name: 'API Key',
      description:
        'The OCI API key used to authenticate with the OCI REST API. The key is exchanged for a session token at runtime and cached until expiry.',
      default: '',
      type: 'password',
      userCanEdit: false,
      adminOnly: true
    },
    {
      key: 'maxConcurrent',
      name: 'Max Concurrent Requests',
      description:
        'Maximum number of concurrent requests to the OCI API. Reduce if you experience rate limiting. Defaults to 5.',
      default: 5,
      type: 'number',
      userCanEdit: false,
      adminOnly: true
    },
    {
      key: 'minTime',
      name: 'Minimum Time Between Requests (ms)',
      description:
        'Minimum time in milliseconds between requests to the OCI API. Increase if you experience rate limiting. Defaults to 200.',
      default: 200,
      type: 'number',
      userCanEdit: false,
      adminOnly: true
    }
  ]
};
