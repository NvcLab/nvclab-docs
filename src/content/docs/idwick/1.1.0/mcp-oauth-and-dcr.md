---
title: "MCP OAuth 2.1 & Guarded DCR"
sidebar:
  label: "MCP OAuth & DCR"
description: "RFC 8707 Resource Indicators, RFC 9728 Protected Resource Metadata, and Guarded RFC 7591 Dynamic Client Registration for MCP."
section: "Authentication & Integrations"
order: 74
---

`idwick v1.1.0` implements the full OAuth 2.1 foundation required by the **Model Context Protocol (MCP)** specification: audience-bound tokens (RFC 8707), Protected Resource Metadata (RFC 9728), and Guarded Dynamic Client Registration (RFC 7591).

## RFC 8707 Resource Indicators

Clients can pass one or more `resource` parameters (absolute `https://` or loopback `http://` URIs without fragments) to `GET /oauth/authorize`, `POST /oauth/par`, and `POST /oauth/token`:

- Per-client `allowed_resources` restricts which resource URIs a client may request.
- Minted access tokens bind `aud` strictly to the validated resource URI so a token issued for one MCP server cannot be replayed against another.

## RFC 9728 Protected Resource Metadata

When `mcp.protected_resource_metadata_enabled` is `true` (default), `idwick` publishes:

- `GET /.well-known/oauth-protected-resource` — advertises `resource`, `authorization_servers`, `bearer_methods_supported`, and `scopes_supported`.
- Unauthenticated calls to protected MCP endpoints (including `POST /mcp`) respond with `401 Unauthorized` and:
  ```text
  WWW-Authenticate: Bearer resource_metadata="https://auth.example.com/.well-known/oauth-protected-resource"
  ```

## `mcp-server` Admin preset

In `/admin/clients` (or via `GET /api/v1/admin/clients/presets`), use the **`mcp-server`** preset to scaffold an OAuth 2.1 client preconfigured for MCP resource server integration, audience binding, and PKCE `S256`.

## Guarded RFC 7591 Dynamic Client Registration (`POST /oauth/register`)

Dynamic Client Registration is **disabled by default** (`mcp.dcr_mode: "disabled"`), which omits `registration_endpoint` from `/.well-known/openid-configuration` and `/.well-known/oauth-authorization-server`.

| Mode | Behavior |
| :--- | :--- |
| `disabled` *(default)* | `POST /oauth/register` is disabled and omitted from Discovery. |
| `initial_access_token` | Requires an admin-issued `Bearer idw_dcr_...` Initial Access Token. |
| `open` | Allows unauthenticated registration strictly under the privilege ceiling and rate/cap/TTL guardrails below. |

### Privilege ceiling & guardrails

Every dynamically registered client is strictly constrained regardless of request payload:

- **Public PKCE `S256` only:** No confidential secrets, no `client_credentials` grant, and no `allow_pat_introspection`.
- **Strict redirect URIs:** Only exact `https://` or RFC 8252 loopback/native redirect URIs (no wildcards).
- **Bounded capacity & pruning:** Enforces `mcp.dcr_max_active_clients` (default `100`), per-IP hourly rate limit `mcp.dcr_rate_limit_per_hour` (default `10`), and automatic pruning after `mcp.dcr_idle_ttl_days` (default `30`).

### Initial Access Token (IAT) management

In `initial_access_token` mode, admins mint and revoke single- or multi-use `idw_dcr_...` registration tokens in `/admin/settings` or via REST:

- `GET /api/v1/admin/dcr/tokens` — list active IAT metadata
- `POST /api/v1/admin/dcr/tokens` — create a new IAT (plaintext returned once)
- `DELETE /api/v1/admin/dcr/tokens/{token_id}` — revoke an IAT

```yaml
mcp:
  dcr_mode: "initial_access_token"   # disabled | initial_access_token | open
  dcr_max_active_clients: 100        # 1..=10000
  dcr_idle_ttl_days: 30              # 1..=365
  dcr_rate_limit_per_hour: 10        # 1..=1000
  protected_resource_metadata_enabled: true
```
