---
title: "API & OIDC Reference"
description: "Standard OIDC 1.0 / OAuth 2.1 endpoints, Headless OpenAPI 3.1 REST API, RFC 9457 errors, and real-time SSE session kickout."
section: "Reference & Operations"
order: 90
---

`idwick` exposes two clean HTTP surfaces: standard OIDC/OAuth2 endpoints under `/.well-known/*` and `/oauth/*`, and a versioned headless REST API under `/api/v1/*` documented with OpenAPI 3.1.

## OpenID Connect & OAuth 2.1 endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/.well-known/openid-configuration` | `GET` | OIDC Discovery document |
| `/.well-known/jwks.json` | `GET` | Cached public signing keys (`ETag` + `Cache-Control`) |
| `/oauth/authorize` | `GET` | Authorization Code flow (exact `redirect_uri`, mandatory PKCE `S256`) |
| `/oauth/token` | `POST` | Token exchange (`authorization_code`, `refresh_token`, `client_credentials`, `device_code`) |
| `/oauth/userinfo` | `GET` | Authenticated OIDC user claims |
| `/oauth/introspect` | `POST` | RFC 7662 token introspection (real-time `sid` revocation check) |
| `/oauth/revoke` | `POST` | RFC 7009 token revocation |
| `/oauth/logout` | `GET/POST` | RP-Initiated Logout |

## Headless OpenAPI 3.1 API

When `server.enable_docs: true`, inspect the live schema at:

- `GET /openapi.json` — machine-readable OpenAPI 3.1 specification (generated via `utoipa`)
- `GET /docs` — interactive API documentation

Key route groups:

- `/api/v1/auth/*` — sign-in, Passkeys, Magic Links, 2FA, ForwardAuth (`GET /api/v1/auth/forward`), SSE session events (`GET /api/v1/auth/session/events`)
- `/api/v1/profile/*` — user profile, linked identities, security activity feed, GDPR export/deletion
- `/api/v1/sessions/*` — list and revoke active sessions per device
- `/api/v1/admin/*` — RBAC admin endpoints for users, invites, OIDC clients, app presets, runtime settings, and `audit_logs`

## Error format

- `/oauth/*` returns standard OAuth2 JSON errors: `{"error": "...", "error_description": "..."}`.
- `/api/v1/*` returns **RFC 9457 Problem Details** (`application/problem+json`) with stable `code` identifiers for frontend localization.

## Real-time session kickout (SSE)

Browsers subscribe to `GET /api/v1/auth/session/events` (`Cache-Control: no-store`, `X-Accel-Buffering: no`, bounded per-session and global limits). When a session is revoked or a user is suspended, `SessionInvalidationEvent` fans out over Valkey Pub/Sub (`idwick:session_events`, or in-process broadcast in SQLite mode) for immediate sign-out across tabs.
