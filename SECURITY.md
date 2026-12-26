# Security & Zero-PII Architecture Policy

## Security Posture Overview

`pubbias/pubbias-agent-starter` and the upstream **PubBias (`https://pubbias.com`)** protocol are engineered with a minimal-privilege, zero-credential threat surface:

1. **100% Keyless & Read-Only**: Neither the remote Streamable HTTP endpoint (`https://pubbias.com/mcp`) nor the local `bin/pubbias-mcp.mjs` stdio bridge accepts, stores, or transmits API keys, OAuth tokens, cookies, or user account credentials.
2. **Zero Runtime Dependencies**: `bin/pubbias-mcp.mjs` and the `examples/` scripts use 100% built-in standard libraries (`Node.js >= 18` native `fetch` / Python `urllib.request`), eliminating third-party `npm` / `PyPI` transitive supply-chain risk.
3. **Hardened Non-Root Container**: The `Dockerfile` runs strictly under unprivileged `USER node` on `node:22-alpine`, handles PID 1 `SIGTERM`/`SIGINT` cleanly, and enforces a 15-second upstream HTTP timeout.
4. **Zero Personal Data (`#stack=` RFC 3986 Fragment Isolation)**: Multi-supplement budget sensitivity sandboxes run 100% locally in the user's browser via URL hash fragments (`https://pubbias.com/#stack=...`), which per RFC 3986 are never transmitted to the edge gateway in HTTP page requests.
5. **Strict Edge Input Validation**: Upstream `POST /mcp` enforces a `64 KB` streaming payload ceiling (`HTTP 413`), strict JSON-RPC 2.0 schema validation (`additionalProperties: false`), and `readOnlyHint: true` across all 6 tools.

## Supported Versions

| Version | Supported | Protocol Compatibility |
| :--- | :--- | :--- |
| `1.2.x` | Yes | MCP `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05` |

## Reporting a Vulnerability

Please report security issues privately via email to **`audit@pubbias.com`** with the subject prefix `[SECURITY]`.

- We acknowledge valid security reports within **48 hours** and aim to ship verified fixes within **7 days**.
- Please avoid opening public GitHub issues for undisclosed security vulnerabilities until a fix has been deployed.
