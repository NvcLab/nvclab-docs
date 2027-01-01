---
title: "Overview"
description: "What idwick is, core capabilities in v0.9.0, and deployment modes."
section: "Getting Started"
order: 10
---

**idwick** is a self-hosted OpenID Connect 1.0 and OAuth 2.1 Identity Provider written in Rust. It compiles into a single distroless container (~18 MB RSS with PostgreSQL/Valkey, ~15 MB RSS in single-container SQLite WAL mode) with no Node.js runtime and no custom cryptography.

## Core capabilities (v0.9.0)

- **OIDC 1.0 & OAuth 2.1 + PAR:** Discovery (`/.well-known/openid-configuration` & RFC 8414 `/.well-known/oauth-authorization-server`), Pushed Authorization Requests (`POST /oauth/par`, RFC 9126), Authorization Code + mandatory PKCE `S256`, Refresh Token rotation with reuse detection, Client Credentials (M2M), Device Authorization Grant (RFC 8628), Token Introspection (RFC 7662), and RP-Initiated / Back-Channel Logout.
- **Personal Access Tokens (PATs):** User-issued `idw_pat_...` scoped tokens with SHA-256 storage, Step-Up creation, `allow_pat_introspection` support on confidential clients, and RFC 7009 revocation.
- **MCP OAuth 2.1 & Guarded DCR:** RFC 8707 `resource` indicators, RFC 9728 `/.well-known/oauth-protected-resource`, `mcp-server` Admin preset, and guarded RFC 7591 Dynamic Client Registration (`disabled` | `initial_access_token` | `open`).
- **Optional Unified MCP Gateway:** Built-in Streamable HTTP JSON-RPC 2.0 proxy (`POST /mcp`) with an AES-256-GCM upstream credential vault, SSRF protection, tool-level RBAC & Access Bundles, per-user delegated OAuth connectors, AAL2 `step_up_tools`, and Prometheus metrics (disabled by default).
- **Headless API or bundled UI:** Full OpenAPI 3.1 API (`/openapi.json`, `/docs`), `GET /api/v1/meta/capabilities`, and RFC 9457 Problem Details errors. Toggle the built-in React SPA (`/login`, `/consent`, `/profile`, `/admin`) with `SERVE_UI=true|false`.
- **Authentication methods:** Google, GitHub, Discord, Apple, Custom OIDC, Telegram Mini App / Login Widget / OTP, Passkeys (WebAuthn / FIDO2), Magic Links, Email OTP, optional Argon2id passwords with HIBP k-Anonymity check, and 2FA (TOTP, WebAuthn, backup codes).
- **Reverse-proxy ForwardAuth & Presets:** `GET /api/v1/auth/forward` for Caddy, Nginx, and Traefik, plus one-click presets for Grafana, Forgejo, Nextcloud, OpenCloud, Immich, Outline, Portainer, and `mcp-server`.
- **First-class CLI & SDKs v0.9:** `idwick init` setup wizard, `idwick doctor --json`, `idwick client`, `idwick token inspect`, plus official `@idwick/sdk@0.9.0`, `idwick==0.9.0`, and `idwick-sdk@0.9.0`.
- **Zero telemetry:** No outbound telemetry calls. Observability via Prometheus `/metrics` (no PII labels), PostgreSQL/SQLite `audit_logs`, and structured JSON logs.

## Distribution & deployment modes

- **Docker image:** `ghcr.io/nvclab/idwick:v0.9.0` (multi-arch `linux/amd64`, `linux/arm64`)
- **Helm chart:** `oci://ghcr.io/nvclab/charts/idwick:0.9.0`

| Mode | Storage & Cache | Memory | Best for |
| :--- | :--- | :--- | :--- |
| Single-container SQLite | Embedded SQLite WAL + `MemoryCache` | ~15 MB | Homelab, single VPS, fast setup |
| Isolated Compose stack | Dedicated PostgreSQL 18 + Valkey 9 | ~18 MB (app) | Multi-instance or high-throughput production |
| External infrastructure | Existing PostgreSQL 16+ & RESP cache | ~18 MB (app) | Shared managed databases |
| Sandbox (`--dev`) | In-memory | ~12 MB | Local testing only (never production) |
