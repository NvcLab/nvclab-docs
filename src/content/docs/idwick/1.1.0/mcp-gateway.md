---
title: "Unified MCP Gateway"
description: "Optional Streamable HTTP MCP proxy (POST /mcp) with AES-256-GCM credential vault, tool-level RBAC, Access Bundles, and per-user connectors."
section: "Authentication & Integrations"
order: 76
---

`idwick` ships an optional **Unified MCP Gateway** (`idwick-mcp-gateway`) that exposes a single authenticated Streamable HTTP JSON-RPC 2.0 endpoint at `POST /mcp` in front of your upstream MCP servers.

:::note[Standalone project]
The Unified MCP Gateway has moved to its own lightweight, OIDC-agnostic repository: **[github.com/NvcLab/mcpwick](https://github.com/NvcLab/mcpwick)**. It pairs with `idwick` out of the box (via `docker-compose.idwick.yml`) or works with any OIDC / OAuth 2.1 Identity Provider (or personal `MCPWICK_API_KEY`). Core MCP OAuth 2.1 IdP standards (RFC 8707 `resource`, RFC 9728 Protected Resource Metadata, Guarded DCR, and PATs) remain permanently built into `idwick`.
:::

It is **disabled by default** (`mcp_gateway.enabled: false`, or `config.mcpGatewayEnabled=false` in the `1.1.0` Helm chart) so headless IdP deployments incur zero overhead.

## Enabling the gateway

```yaml
mcp_gateway:
  enabled: true
  allow_private_upstreams: false      # Enforce https:// & block private/loopback/metadata IPs
  default_timeout_secs: 30            # 1..=120
  max_response_bytes: 2097152         # 64 KiB..=16 MiB (default 2 MiB)
  tool_rate_limit_per_minute: 60      # 1..=10000
  user_rate_limit_per_minute: 120     # 1..=10000
```

Or via environment variables (`MCP_GATEWAY_ENABLED=true`, `MCP_GATEWAY_ALLOW_PRIVATE_UPSTREAMS`, `MCP_GATEWAY_DEFAULT_TIMEOUT_SECS`, `MCP_GATEWAY_MAX_RESPONSE_BYTES`, `MCP_GATEWAY_TOOL_RATE_LIMIT_PER_MINUTE`, `MCP_GATEWAY_USER_RATE_LIMIT_PER_MINUTE`).

## Authentication on `POST /mcp`

`POST /mcp` accepts either:

1. An **RFC 8707 audience-bound JWT** whose `aud` matches `<issuer>/mcp` or `<issuer>`, or
2. An active **Personal Access Token** (`idw_pat_...`).

Unauthenticated requests receive `401 Unauthorized` with an RFC 9728 `WWW-Authenticate: Bearer resource_metadata="<issuer>/.well-known/oauth-protected-resource"` challenge so MCP clients can auto-discover OAuth 2.1 login.

## Upstream registry & AES-256-GCM credential vault

Register upstream MCP servers in `/admin/mcp` or via the Admin API:

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/v1/admin/mcp-servers` | `GET` / `POST` | List or register upstream MCP servers |
| `/api/v1/admin/mcp-servers/{id}` | `GET` / `PATCH` / `DELETE` | Inspect, update, or remove an upstream |
| `/api/v1/admin/mcp-servers/{id}/test` | `POST` | Connectivity & tool-discovery health check |

- **Credential vault:** Upstream API keys, bearer tokens, and custom headers are encrypted at rest with `AES-256-GCM` under `MASTER_ENCRYPTION_KEY` (`kek_version`) and injected only at the gateway boundary so AI agents never see raw upstream secrets.
- **SSRF protection:** Upstreams must use `https://` and non-private IPs unless `mcp_gateway.allow_private_upstreams: true` is explicitly enabled for internal labs.

## Tool-level RBAC, Access Bundles & AAL2 Step-Up

Group upstream servers and per-tool allow/deny policies into reusable **Access Bundles**:

- `GET` / `POST /api/v1/admin/mcp-bundles`
- `GET` / `PATCH` / `DELETE /api/v1/admin/mcp-bundles/{id}`

Additional runtime guardrails:

- **Per-user & per-tool rate limits:** Enforced via `user_rate_limit_per_minute` and `tool_rate_limit_per_minute`.
- **AAL2 `step_up_tools`:** Sensitive tools can require an `urn:idwick:aal:2` (MFA-elevated) session; calls with `AAL1` tokens are rejected with `step_up_required`.

## Per-user delegated OAuth connectors

For upstreams that act on behalf of individual users, users connect and manage their own delegated OAuth credentials in `/profile/mcp` or via:

- `GET /api/v1/profile/mcp-connections`
- `PUT` / `DELETE /api/v1/profile/mcp-connections/{server_id}`

## Connecting Claude Desktop, Cursor & Windsurf

Both `/admin/mcp` and `/profile/mcp` provide ready-to-copy client configuration snippets for **Claude Desktop**, **Cursor**, and **Windsurf** pointing to `https://auth.example.com/mcp` with either OAuth 2.1 discovery or a scoped `idw_pat_...` bearer token.

## Prometheus metrics

When `METRICS_ENABLED=true`, the gateway exports zero-PII counters:

- `idwick_mcp_tool_calls_total{status="ok|denied|step_up_required|rate_limited|error"}`
- `idwick_mcp_upstream_errors_total`
