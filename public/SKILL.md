---
name: idwick
description: >-
  Authoritative integration, self-hosting, and troubleshooting guide for idwick v1.1.0,
  a self-hosted OpenID Connect 1.0 and OAuth 2.1 Identity Provider written in Rust.
  Use when configuring idwick, integrating OIDC/OAuth 2.1 clients, setting up ForwardAuth,
  or using the official TypeScript, Python, or Rust SDKs.
---

# idwick v1.1.0 Agent Skill

`idwick` is a self-hosted OpenID Connect 1.0 and OAuth 2.1 Identity Provider compiled into a single Rust binary (~18–28 MiB idle RSS, zero telemetry).

## Machine-Readable Documentation

- Compact index: `https://docs.nvclab.com/llms.txt`
- Full v1.1.0 corpus: `https://docs.nvclab.com/llms-full.txt`
- Abridged v1.1.0 corpus: `https://docs.nvclab.com/llms-small.txt`
- Any page as raw Markdown: append `.md` (for example `https://docs.nvclab.com/idwick/1.1.0/quickstart.md`)

## Core Facts (v1.1.0)

- **Container image:** `ghcr.io/nvclab/idwick:v1.1.0` (multi-arch `linux/amd64`, `linux/arm64`, distroless non-root UID 10001)
- **Helm chart:** `oci://ghcr.io/nvclab/charts/idwick:1.1.0`
- **Storage modes:**
  - Single-container: `DATABASE_URL=sqlite:///data/idwick.db` (auto-selects SQLite WAL + in-memory cache).
  - Multi-instance HA: `DATABASE_URL=postgres://...` + `VALKEY_URL=redis://...` (PostgreSQL 16+ and Valkey/Redis required unless `CACHE_BACKEND=memory` is explicitly set).
- **UI toggle:** `SERVE_UI` defaults to `false` (Headless OpenAPI 3.1 API only). Set `SERVE_UI=true` to serve `/login`, `/consent`, `/profile`, and `/admin`.
- **Mandatory encryption key:** Generate a 256-bit key with `idwick keys generate-kek` and pass it as `MASTER_ENCRYPTION_KEY`.
- **Reverse proxy trust:** Always configure `TRUSTED_PROXIES` (CIDRs) and `CLIENT_IP_HEADER` (`X-Forwarded-For` or `CF-Connecting-IP`).

## Protocol & Security Rules

- **PKCE `S256` is mandatory** on authorization code exchanges (`plain` is rejected).
- **`redirect_uri` uses exact string matching** (no wildcards, no trailing-slash normalization).
- **PAR (RFC 9126):** `POST /oauth/par` returns `request_uri`; enforce per-client or globally via `OIDC_REQUIRE_PUSHED_AUTHORIZATION_REQUESTS=true`.
- **Discovery endpoints:** `/.well-known/openid-configuration`, `/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource`, `/.well-known/jwks.json`.
- **Personal Access Tokens:** Prefixed with `idw_pat_`, introspectable via `POST /oauth/introspect`, revocable via `POST /oauth/revoke`.
- **No silent account merging:** External logins bind strictly on `(provider, provider_user_id)`.
- **MCP Gateway spin-out:** Core MCP OAuth 2.1 standards (RFC 8707 `resource`, RFC 9728 metadata, Guarded DCR, PATs) are built into `idwick`. The standalone personal MCP Gateway lives in `https://github.com/NvcLab/mcpwick`.

## Official SDKs (v1.1.0)

- **TypeScript:** `npm install @idwick/sdk@1.1.0` (`AuthFlow`, `honoAuthMiddleware`, `expressAuthMiddleware`, `createBearerAuthGuard`)
- **Python:** `uv add "idwick[fastapi]==1.1.0"` (`IdwickAuth`, `IdwickUser`, `build_protected_resource_metadata`)
- **Rust:** `idwick-sdk = { version = "1.1", features = ["axum"] }` (`IdwickClient`, `IdwickClaims`)

## Quick Diagnostics

```bash
# Pre-flight health, KEK, storage, and config diagnostics
docker compose exec idwick /idwick doctor --json

# Zero-downtime KEK rotation across all 8 encrypted stores
docker compose exec idwick /idwick keys rotate-kek --dry-run
docker compose exec idwick /idwick keys rotate-kek

# Promote an existing user to admin
docker compose exec idwick /idwick admin promote you@example.com
```
