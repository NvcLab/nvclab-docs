---
title: "Troubleshooting & Error Codes"
sidebar:
  label: "Troubleshooting"
description: "Diagnose common OIDC, reverse-proxy, PKCE, SQLite, KEK, SMTP, and WebAuthn errors in idwick."
section: "Operations, Security & Troubleshooting"
order: 130
---

:::tip[Start with `idwick doctor`]
Run pre-flight diagnostics first to catch missing KEKs, untrusted proxy CIDRs, or storage mismatches before digging into logs:

```bash
docker compose exec idwick /idwick doctor --json
```
:::

For deeper HTTP/OIDC tracing during debugging, temporarily set `LOG_LEVEL=debug` (or `RUST_LOG=warn,idwick=debug,idwick_server=debug`). Secrets, cookies, and tokens are automatically redacted.

## Error response formats

- **OAuth2 / OIDC endpoints (`/oauth/*`):** standard JSON errors (`{"error": "invalid_grant", "error_description": "..."}`).
- **REST API (`/api/v1/*`):** **RFC 9457 Problem Details** (`application/problem+json`) with stable machine-readable `code` strings.

## Common issues & exact fixes

### 1. Startup fails: `postgres://` without `VALKEY_URL`

- **Cause:** `CACHE_BACKEND=auto` fails fast when PostgreSQL is configured without Valkey/Redis so multi-instance deployments do not silently fall back to non-shared memory cache.
- **Fix:** Either set `VALKEY_URL=redis://valkey:6379`, switch to single-container SQLite (`DATABASE_URL=sqlite:///data/idwick.db`), or explicitly opt in to single-instance memory cache with `CACHE_BACKEND=memory`.

### 2. `redirect_uri` mismatch on `/oauth/authorize`

- **Cause:** `idwick` enforces **exact string matching** on `redirect_uri` (no wildcards, no trailing-slash normalization).
- **Fix:** Verify the exact callback URL registered in `/admin/clients` (including `https://`, port, and trailing slash). For native mobile apps (e.g. Immich), use RFC 8252 reverse-DNS schemes like `app.immich:///oauth-callback`.

### 3. `invalid_request` / PKCE error on `/oauth/token`

- **Cause:** PKCE `S256` is mandatory; `plain` code challenges or missing `code_verifier` are rejected.
- **Fix:** Enable `code_challenge_method=S256` in your OIDC client configuration.

### 4. All users hit rate limits behind Caddy / Nginx / Cloudflare

- **Cause:** `TRUSTED_PROXIES` does not include your reverse proxy's Docker subnet or IP, so `idwick` ignores `CLIENT_IP_HEADER` and rate-limits the proxy IP itself.
- **Fix:** Set `TRUSTED_PROXIES="127.0.0.1/32,10.0.0.0/8,172.16.0.0/12"` and match `CLIENT_IP_HEADER` (`X-Forwarded-For` or `CF-Connecting-IP`).

### 5. ForwardAuth redirects fail or return `400` / `403`

- **Cause:** Target app origin is missing from `FORWARD_AUTH_ALLOWED_ORIGINS`.
- **Fix:** Add the full origin (scheme + host, e.g. `https://app.example.com`) to `FORWARD_AUTH_ALLOWED_ORIGINS` (or `proxy.forward_auth_allowed_origins` in YAML).

### 6. `/login` or `/admin` returns `404`

- **Cause:** `SERVE_UI` defaults to `false` (Headless API-only mode).
- **Fix:** Set `SERVE_UI=true` in `.env` or `server.serve_ui: true` in `config.yml`.

### 7. WebAuthn / Passkey registration fails

- **Cause:** `WEBAUTHN_RP_ID` does not match the effective domain of `WEBAUTHN_RP_ORIGIN`, or `WEBAUTHN_RP_ORIGIN` is `http://` outside `--dev`.
- **Fix:** Set `WEBAUTHN_RP_ID=auth.example.com` and `WEBAUTHN_RP_ORIGIN=https://auth.example.com` (no trailing slash).

### 8. `idwick doctor` warns about legacy `kek_version` rows

- **Cause:** `KEK_VERSION` was incremented, leaving older encrypted rows on the previous key version.
- **Fix:** Keep the old key in `PREVIOUS_MASTER_ENCRYPTION_KEYS="1:<old-key>"` and run `idwick keys rotate-kek --dry-run` followed by `idwick keys rotate-kek`.

### 9. Webhooks or Back-Channel Logout blocked in local/homelab network

- **Cause:** Outbound SSRF protection blocks private/loopback IPs (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) and non-HTTPS targets by default.
- **Fix:** For trusted internal lab targets only, set `OUTBOUND_ALLOW_PRIVATE_IPS=true`.

### 10. Locked out of Admin UI

- **Fix:** Promote any existing user directly via CLI against storage:
  ```bash
  docker compose exec idwick /idwick admin promote you@example.com
  ```
