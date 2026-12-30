# QR-V™ Agent Demos

Reference-only examples for consumers of QR-V verification. These are not production runtimes, live record fixtures, automatic hiring decisions, or proof of cryptographic or issuance readiness.

## Credential verification example

`hiring-agent-demo/` demonstrates the canonical public read request:

```text
GET https://api.qrv.network/api/v1/verify/{QRVID}
```

Supply an actual authorized-to-share QRVID; no known-live fixture is assumed. No record is created, changed, seeded or revoked. Use a fixture/test API for offline testing; the production API is not guaranteed ready.

```bash
node hiring-agent-demo/index.js YOUR_QRVID
# or QRV_QRVID=YOUR_QRVID QRV_API_URL=https://api.qrv.network node hiring-agent-demo/index.js
npm --prefix hiring-agent-demo test
```

The demo emits only the requested QRVID, state, local credential-review decision and exit code; it does not dump the record or owner. Only HTTP 200 with the matching QRVID, canonical `state=VERIFIED`, `verified=true` and `ok=true` is eligible for review (exit 0). Explicit negative states and integrity failure flag the credential (exit 2). An unavailable, malformed, untrusted or conflicting response requires manual review (exit 1). A QR-V validity result does not determine an employment decision or prove signature conformance.

The historical `supply-chain-demo/` is preserved for reference, not certified against the current v1 API. Do not run it against production until reconciled.

See [agent conformance contract](docs/AGENT_CONFORMANCE_CONTRACT.md) for proposed integration requirements.
