---
title: "Overview"
description: "What idwick is, core capabilities in v1.1.0 (Stable GA), SemVer 1.0 guarantees, deployment modes, and k6 benchmarks."
section: "Getting Started"
order: 10
---

**idwick `v1.1.0` (Stable GA)** is a self-hosted OpenID Connect 1.0 and OAuth 2.1 Identity Provider written in Rust. It compiles into a single distroless container (~18–28 MiB idle RSS) with no Node.js runtime, no custom cryptography, and strict [Semantic Versioning 2.0.0](https://semver.org/) stability guarantees across APIs, config manifests, and official SDKs.

## Core capabilities (v1.1.0)

- **OIDC 1.0 & OAuth 2.1 + PAR:** Discovery (`/.well-known/openid-configuration` & RFC 8414 `/.well-known/oauth-authorization-server`), Pushed Authorization Requests (`POST /oauth/par`, RFC 9126), Authorization Code + mandatory PKCE `S256`, Refresh Token rotation with family-wide reuse detection, Client Credentials (M2M), Device Authorization Grant (RFC 8628), Token Introspection (RFC 7662), and RP-Initiated / Back-Channel Logout.
- **Personal Access Tokens (PATs):** User-issued `idw_pat_...` scoped tokens with SHA-256 storage, Step-Up creation, `allow_pat_introspection` support on confidential clients, and RFC 7009 revocation.
- **MCP OAuth 2.1 & Guarded DCR:** RFC 8707 `resource` indicators, RFC 9728 `/.well-known/oauth-protected-resource`, `mcp-server` Admin preset, and guarded RFC 7591 Dynamic Client Registration (`disabled` | `initial_access_token` | `open`).
- **Standalone MCP Gateway (`NvcLab/mcpwick`):** Core MCP OAuth 2.1 standards (RFC 8707 `resource`, RFC 9728 Protected Resource Metadata, Guarded DCR, PATs) remain built into `idwick`. The standalone personal MCP Gateway lives in [`NvcLab/mcpwick`](https://github.com/NvcLab/mcpwick).
- **Headless API or bundled UI:** Full OpenAPI 3.1 API (`/openapi.json`, `/docs`), `GET /api/v1/meta/capabilities`, and RFC 9457 Problem Details errors. Toggle the built-in React SPA (`/login`, `/consent`, `/profile`, `/admin`) with `SERVE_UI=true|false`. See [Headless API (`SERVE_UI=false`)](/idwick/1.1.0/headless-api).
- **Authentication methods:** Google, GitHub, Discord, Apple, Custom OIDC, Telegram Mini App / Login Widget / OTP, Passkeys (WebAuthn / FIDO2), Magic Links, Email OTP, optional Argon2id passwords with HIBP k-Anonymity check, and 2FA (TOTP, WebAuthn, backup codes).
- **Reverse-proxy ForwardAuth & Presets:** `GET /api/v1/auth/forward` for Caddy, Nginx, and Traefik, plus one-click presets for Grafana, Forgejo, Nextcloud, OpenCloud, Immich, Outline, Portainer, and `mcp-server`.
- **First-class CLI & SDKs `v1.1.0`:** `idwick init` setup wizard, `idwick doctor --json`, `idwick client`, `idwick token inspect`, zero-downtime 8-store `idwick keys rotate-kek`, plus official `@idwick/sdk@1.1.0`, `idwick==1.1.0`, and `idwick-sdk@1.1.0`.
- **Zero telemetry:** No outbound telemetry calls. Observability via Prometheus `/metrics` (zero PII labels), OpenTelemetry traces, PostgreSQL/SQLite `audit_logs`, and structured JSON logs.

## Distribution & deployment modes

- **Docker image:** `ghcr.io/nvclab/idwick:v1.1.0` (multi-arch `linux/amd64`, `linux/arm64`, SLSA provenance + SPDX SBOM)
- **Helm chart:** `oci://ghcr.io/nvclab/charts/idwick:1.1.0`
- **Native binaries:** Linux (`x86_64`, `aarch64`), macOS (`aarch64`), and Windows (`x86_64`) on [GitHub Releases](https://github.com/NvcLab/idwick/releases) with `SHA256SUMS.txt` and SLSA build provenance. See [Windows Quickstart](/idwick/1.1.0/windows-quickstart).

:::tip[Choosing a storage mode]
Start with **Single-container SQLite** if you run a single node or homelab. Use **PostgreSQL 18 + Valkey 9** when you need multiple replicas or distributed rate limiting.
:::

| Mode | Storage & Cache | Idle RSS | Best for |
| :--- | :--- | :--- | :--- |
| Single-container SQLite | Embedded SQLite WAL + `MemoryCache` | ~15–29 MiB | Homelab, single VPS, fast setup |
| Isolated Compose stack | Dedicated PostgreSQL 18 + Valkey 9 | ~18–25 MiB (app) | Multi-instance or high-throughput production |
| External infrastructure | Existing PostgreSQL 16+ & RESP cache | ~18–25 MiB (app) | Shared managed databases |
| Sandbox (`--dev`) | In-memory | ~12 MiB | Local testing only (never production) |

## `v1.1.0` k6 Benchmark Summary

Measured against the `v1.1.0` native release binary with embedded SQLite WAL + in-memory cache (`k6 v2.4.0`, Linux x86_64):

| Suite | Concurrency | Throughput | Checks Passed | HTTP 5xx | Peak RSS |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Core Stress** (`k6-stress.js`: discovery, JWKS, SPA, rate-limit, OIDC validation, body limit) | 82 active / 92 max VUs | **38,589 req/s** (1.93M reqs) | **100.00%** | **0** | **42.45 MiB** (`0.35 ms` p50 / `4.11 ms` p95) |
| **`v1.0` Endpoints** (`k6-v1-endpoints.js`: RFC 8414 ETag, capabilities ETag, PAR `201`, PAT introspect, MCP `tools/list`) | 105 max VUs | **10,487 req/s** (314.7k reqs) | **100.00%** | **0** | **89.77 MiB** (`0.63 ms` Discovery p50 / `<61 ms` p95 across all endpoints) |

## Next steps

- New deployment: [Quickstart](/idwick/1.1.0/quickstart)
- Local testing on Windows (no Docker): [Windows Quickstart](/idwick/1.1.0/windows-quickstart)
- Upgrading from `v0.8.x` or `v0.9.x`: [Upgrading to v1.1.0](/idwick/1.1.0/upgrading)
- Going to production: [Production Hardening](/idwick/1.1.0/production-hardening)
- Building a custom frontend or API integration: [Headless API (`SERVE_UI=false`)](/idwick/1.1.0/headless-api) & [SDKs & OIDC Clients](/idwick/1.1.0/sdks)
