---
title: "Overview"
description: "What idwick is, core capabilities in v0.8.0, and deployment modes."
section: "Getting Started"
order: 10
---

**idwick** is a self-hosted OpenID Connect 1.0 and OAuth 2.1 Identity Provider written in Rust. It compiles into a single distroless container (~18 MB RSS with PostgreSQL/Valkey, ~15 MB RSS in single-container SQLite WAL mode) with no Node.js runtime and no custom cryptography.

## Core capabilities (v0.8.0)

- **OIDC 1.0 & OAuth 2.1:** Discovery (`/.well-known/openid-configuration`), Authorization Code + mandatory PKCE `S256`, Refresh Token rotation with reuse detection, Client Credentials (M2M), Device Authorization Grant (RFC 8628), Token Introspection (RFC 7662), and RP-Initiated / Back-Channel Logout.
- **Headless API or bundled UI:** Full OpenAPI 3.1 API (`/openapi.json`, `/docs`) with RFC 9457 Problem Details errors. Toggle the built-in React SPA (`/login`, `/consent`, `/profile`, `/admin`) with `SERVE_UI=true|false`.
- **Authentication methods:** Google, GitHub, Discord, Apple, Custom OIDC, Telegram Mini App / Login Widget / OTP, Passkeys (WebAuthn / FIDO2), Magic Links, Email OTP, optional Argon2id passwords with HIBP k-Anonymity check, and 2FA (TOTP, WebAuthn, backup codes).
- **Reverse-proxy ForwardAuth:** `GET /api/v1/auth/forward` for Caddy, Nginx, and Traefik.
- **Homelab presets:** One-click OIDC and ForwardAuth presets in `/admin/clients` for Grafana, Forgejo, Nextcloud, OpenCloud, Immich, Outline, and Portainer, including RFC 8252 native redirect URIs.
- **Zero telemetry:** No outbound telemetry calls. Observability via Prometheus `/metrics` (no PII labels), PostgreSQL/SQLite `audit_logs`, and structured JSON logs.

## Deployment modes

| Mode | Storage & Cache | Memory | Best for |
| :--- | :--- | :--- | :--- |
| Single-container SQLite | Embedded SQLite WAL + `MemoryCache` | ~15 MB | Homelab, single VPS, fast setup |
| Isolated Compose stack | Dedicated PostgreSQL 18 + Valkey 9 | ~18 MB (app) | Multi-instance or high-throughput production |
| External infrastructure | Existing PostgreSQL 16+ & RESP cache | ~18 MB (app) | Shared managed databases |
| Sandbox (`--dev`) | In-memory | ~12 MB | Local testing only (never production) |
