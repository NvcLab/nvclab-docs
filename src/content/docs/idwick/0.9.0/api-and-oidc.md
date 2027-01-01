---
title: "API & OIDC Reference"
description: "OAuth 2.1, PAR (RFC 9126), RFC 8414/9728 metadata, PAT & MCP endpoints, Headless OpenAPI 3.1 REST API, and Capabilities API."
section: "API, CLI & Reference"
order: 90
---

`idwick` exposes standard OIDC 1.0 / OAuth 2.1 endpoints under `/.well-known/*` and `/oauth/*`, an optional Unified MCP Gateway at `POST /mcp`, and a versioned headless REST API under `/api/v1/*` documented with OpenAPI 3.1.

## OpenID Connect & OAuth 2.1 endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/.well-known/openid-configuration` | `GET` | OIDC Discovery document |
| `/.well-known/oauth-authorization-server` | `GET` | RFC 8414 OAuth 2.0 Authorization Server Metadata |
| `/.well-known/oauth-protected-resource` | `GET` | RFC 9728 Protected Resource Metadata (toggle via `mcp.protected_resource_metadata_enabled`) |
| `/.well-known/jwks.json` | `GET` | Cached public signing keys (`ETag` + `Cache-Control`) |
| `/oauth/par` | `POST` | RFC 9126 Pushed Authorization Requests (`request_uri`, TTL `oidc.par_ttl_seconds`) |
| `/oauth/authorize` | `GET` | Authorization Code flow (`client_id` + `request_uri` for PAR, exact `redirect_uri`, mandatory PKCE `S256`, RFC 8707 `resource`) |
| `/oauth/token` | `POST` | Token exchange (`authorization_code`, `refresh_token`, `client_credentials`, `device_code`) |
| `/oauth/register` | `POST` | Guarded RFC 7591 Dynamic Client Registration (when `mcp.dcr_mode != disabled`) |
| `/oauth/userinfo` | `GET` | Authenticated OIDC user claims |
| `/oauth/introspect` | `POST` | RFC 7662 token introspection (real-time `sid` revocation check & `idw_pat_...` PAT support) |
| `/oauth/revoke` | `POST` | RFC 7009 token revocation (refresh tokens & PATs) |
| `/oauth/logout` | `GET/POST` | RP-Initiated Logout |
| `/mcp` | `POST` | Optional Unified MCP Gateway Streamable HTTP JSON-RPC 2.0 proxy (`mcp_gateway.enabled`) |

## Pushed Authorization Requests (RFC 9126)

Initiate authorization by pushing parameters to `POST /oauth/par` (returning `request_uri` and `expires_in`), then redirect the browser to:

```text
GET /oauth/authorize?client_id=<client_id>&request_uri=urn:ietf:params:oauth:request_uri:...
```

- **TTL:** Controlled by `oidc.par_ttl_seconds` (`OIDC_PAR_TTL_SECONDS`, range `30..=300`, default `60`).
- **Enforcement:** Require PAR per OAuth client (`require_pushed_authorization_requests: true`) or globally via `oidc.require_pushed_authorization_requests: true` (`OIDC_REQUIRE_PUSHED_AUTHORIZATION_REQUESTS=true`).

## Capabilities API (`GET /api/v1/meta/capabilities`)

Unauthenticated, `ETag`-cached endpoint advertising active runtime features and policies with zero secrets:

```json
{
  "par_enabled": true,
  "require_pushed_authorization_requests": false,
  "pat_enabled": true,
  "pat_allow_non_expiring": false,
  "pat_max_ttl_days": 365,
  "available_scopes": ["openid", "profile", "email", "roles"],
  "mcp_dcr_mode": "disabled",
  "mcp_protected_resource_metadata_enabled": true,
  "mcp_gateway_enabled": false,
  "geoip_enabled": false,
  "passkeys_enabled": true,
  "totp_enabled": true,
  "email_verification_enabled": true,
  "registration_mode": "open"
}
```

## Headless OpenAPI 3.1 API

When `server.enable_docs: true`, inspect the live schema at:

- `GET /openapi.json` — machine-readable OpenAPI 3.1 specification (generated via `utoipa`)
- `GET /docs` — interactive API documentation

Key route groups:

- `/api/v1/meta/capabilities` — public feature discovery (`ETag` cached)
- `/api/v1/auth/*` — sign-in, Passkeys, Magic Links, 2FA, ForwardAuth (`GET /api/v1/auth/forward`), SSE session events (`GET /api/v1/auth/session/events`)
- `/api/v1/profile/*` — user profile, linked identities, PATs (`/api/v1/profile/tokens`), MCP delegated connections (`/api/v1/profile/mcp-connections`), security activity feed, GDPR export/deletion
- `/api/v1/sessions/*` — list and revoke active sessions per device
- `/api/v1/admin/*` — RBAC admin endpoints for users, user PATs (`/api/v1/admin/users/{id}/tokens`), invites, OIDC clients, app presets, DCR Initial Access Tokens (`/api/v1/admin/dcr/tokens`), MCP servers (`/api/v1/admin/mcp-servers`), MCP Access Bundles (`/api/v1/admin/mcp-bundles`), runtime settings, and `audit_logs`

## Error format

- `/oauth/*` returns standard OAuth2 JSON errors: `{"error": "...", "error_description": "..."}`.
- `/api/v1/*` returns **RFC 9457 Problem Details** (`application/problem+json`) with stable `code` identifiers for frontend localization.

## Real-time session kickout (SSE)

Browsers subscribe to `GET /api/v1/auth/session/events` (`Cache-Control: no-store`, `X-Accel-Buffering: no`, bounded per-session and global limits). When a session is revoked or a user is suspended, `SessionInvalidationEvent` fans out over Valkey Pub/Sub (`idwick:session_events`, or in-process broadcast in SQLite mode) for immediate sign-out across tabs.
