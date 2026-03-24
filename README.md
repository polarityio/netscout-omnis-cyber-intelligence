# NetScout Omnis Cyber Intelligence

Polarity integration for **NetScout Omnis Cyber Intelligence (OCI)** — enriches IPv4 addresses, domains, MD5, and SHA256 file hashes with ATLAS threat intelligence data from your on-premise OCI appliance.

> **⚠️ INT-1739 Discovery Note**
> This integration was built against hypothesized OCI API endpoints based on available product documentation. All endpoint paths, request parameters, and response field names are marked with `// TODO INT-1739:` comments and **must be validated against a live OCI instance** before production deployment. See [API Discovery Notes](#api-discovery-notes) below.

---

## Features

- Verdict classification (Malicious / Suspicious / Benign / Unknown)
- ATLAS Threat Intelligence score (0–100)
- Threat severity and category tags
- First seen / last seen / detection count metadata
- Collapsible ATLAS intelligence description
- Collapsible related indicators panel
- Deep-link pivot to OCI Host Investigation console
- Token caching with automatic 401 retry and re-authentication
- Bottleneck rate limiting (configurable concurrency and delay)
- `rejectUnauthorized: false` by default for on-premise self-signed TLS

---

## Supported Entity Types

| Entity Type | OCI Query Type |
|-------------|---------------|
| IPv4        | `ip`          |
| Domain      | `domain`      |
| MD5         | `hash`        |
| SHA256      | `hash`        |

---

## Installation

```bash
cd /app/polarity-server/integrations
git clone https://github.com/polarityio/netscout-omnis-cyber-intelligence
cd netscout-omnis-cyber-intelligence
npm install
```

Restart the Polarity server and enable the integration from the Integrations page.

---

## Configuration Options

| Option | Required | Default | Description |
|--------|----------|---------|-------------|
| **OCI API Base URL** | ✅ | — | The base URL of your OCI REST API. Example: `https://oci.company.com` |
| **OCI Console UI URL** | — | — | Base URL of the OCI web console for deep-link generation. Defaults to the API URL if left blank. |
| **API Key** | ✅ | — | OCI API key exchanged for a session token at runtime |
| **Max Concurrent Requests** | — | `5` | Max simultaneous API requests. Reduce if rate-limited. |
| **Minimum Time Between Requests (ms)** | — | `200` | Delay floor between requests in ms |

---

## Required OCI Permissions

The API Key must have at minimum:
- Read access to the Indicators / ATLAS threat intelligence data
- Read access to Host investigation data (for IPv4 deep links)

---

## API Discovery Notes

This integration targets an on-premise NetScout OCI appliance. The following aspects were implemented based on documentation review and standard NDR API conventions. Each item **must be confirmed** against a live OCI instance:

### Authentication
- **Endpoint**: `POST {baseUrl}/api/apiauth`
- **Request body**: `{ "key": "<apiKey>" }`
- **Response**: Plain text token string *or* JSON `{ "token": "..." }`
- The implementation handles both response formats automatically.

### Token Header Format
- **Assumed**: `Authorization: Bearer <token>`
- **Alternatives**: `Cookie: NSSESSIONID=<token>` or `X-Auth-Token: <token>`
- Update `src/authenticatedRequest.js` `_injectAuthHeader()` if the header format differs.

### Indicator Query Endpoint
- **Assumed**: `GET {baseUrl}/api/v1/indicators?type={type}&value={value}`
- **Alternatives**:
  - `GET {baseUrl}/api/v1/hosts/{ip}` (IP resource path)
  - `GET {baseUrl}/api/v1/indicators/{value}` (value in path)
- Update `src/getLookupResults.js` endpoint path and query params after live validation.

### Response Schema
All field paths in `src/dataTransformations.js` are annotated with their assumed source and marked with `// TODO INT-1739` comments. The top-level field layout assumed is:
```json
{
  "indicator": {
    "value": "...",
    "type": "ip",
    "verdict": "malicious",
    "atlasScore": 85,
    "severity": "high",
    "categories": ["botnet"],
    "firstSeen": "2024-01-15T00:00:00Z",
    "lastSeen": "2024-11-20T12:34:56Z",
    "detectionCount": 142,
    "atlas": { "description": "...", "confidence": "high" },
    "relatedIndicators": [...]
  }
}
```

### Deep Links
- IPv4: `{uiUrl}/investigate/host/{ip}`
- Other: `{uiUrl}/investigate/indicator/{encodedValue}`
- Update `src/dataTransformations.js` `_buildDeepLink()` after live validation.

---

## Project

Linear: INT-1739 — NetScout Omnis Cyber Intelligence Integration

## License

MIT © Polarity
