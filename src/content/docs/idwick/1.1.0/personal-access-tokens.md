---
title: "Personal Access Tokens (PATs)"
sidebar:
  label: "Personal Access Tokens"
description: "Scoped user Personal Access Tokens (idw_pat_...) with SHA-256 storage, Step-Up creation, introspection, and revocation."
section: "Authentication & Integrations"
order: 72
---

`idwick` supports user-issued **Personal Access Tokens (PATs)** for CLIs, automation scripts, and MCP clients.

## Token format & storage security

- **Prefix:** Every PAT uses the recognizable `idw_pat_` prefix.
- **One-time display:** Plaintext tokens are returned **once** upon creation and are never stored. `idwick` persists only the SHA-256 digest and a short display prefix.
- **Step-Up protection:** Creating or managing PATs honors `security.sensitive_action_max_age_secs` (default `300s`), requiring a fresh authentication (`AAL2` when MFA is enabled) before issuing credentials.

## User & Admin REST endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/v1/profile/tokens` | `GET` | List the signed-in user's PAT metadata (prefix, scopes, last used, expiry) |
| `/api/v1/profile/tokens` | `POST` | Mint a new scoped PAT (returns plaintext `idw_pat_...` once) |
| `/api/v1/profile/tokens/{id}` | `DELETE` | Revoke a single PAT |
| `/api/v1/profile/tokens/revoke-all` | `POST` | Revoke all active PATs for the current user |
| `/api/v1/admin/users/{id}/tokens` | `GET` | Admin inspection of a user's PAT metadata |
| `/api/v1/admin/users/{id}/tokens/{token_id}` | `DELETE` | Admin revocation of a specific user PAT |

## Introspection & revocation

Resource servers validate `idw_pat_...` tokens via standard OAuth endpoints:

- **`POST /oauth/introspect` (RFC 7662):** Confidential OAuth clients with `allow_pat_introspection: true` (or callers authenticated with `INTERNAL_API_KEY`) can introspect PATs. Active PATs return `active: true`, `token_type: "pat"`, `sub`, `scope`, `exp`, and user metadata.
- **`POST /oauth/revoke` (RFC 7009):** Accepts `idw_pat_...` tokens for immediate revocation.

## Scope catalog & TTL policy

Configure PAT defaults in `config.yml`, via environment variables, or dynamically at runtime in `/admin/settings`:

```yaml
pat:
  enabled: true
  max_active_per_user: 50    # 1..=500
  max_ttl_days: 365          # 1..=3650
  allow_non_expiring: false  # Expiration required by default
  custom_scopes:
    - "mcp:read"
    - "mcp:write"
    - "deploy:trigger"
```

- Built-in scopes (`openid`, `profile`, `email`, `roles`) are always available alongside `pat.custom_scopes`.
- Custom scope names must match `^[a-z0-9:._-]{1,64}$`.
- Active PAT policies and available scopes are published headlessly via `GET /api/v1/meta/capabilities`.
