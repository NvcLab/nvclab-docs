---
title: "Security Model"
description: "Core cryptographic, protocol, and supply-chain guarantees enforced by idwick v1.1.0."
section: "Operations, Security & Troubleshooting"
order: 120
---

:::tip[Pre-launch checklist]
For an actionable deployment checklist covering KEKs, `TRUSTED_PROXIES`, rate limiting, and backups, see [Production Hardening](/idwick/1.1.0/production-hardening).
:::

## Protocol & cryptographic guarantees

- **Single-use authorization codes:** Consumed atomically via Valkey `GETDEL` or guarded SQL `UPDATE ... RETURNING *`. Replaying an auth code is impossible.
- **Refresh token reuse detection:** Every refresh rotates the token inside a `family_id`. Re-submitting an already-used token immediately revokes the entire token family.
- **Mandatory PKCE S256:** Plain PKCE and unauthenticated code exchanges without `S256` are rejected.
- **8-store AES-256-GCM encryption at rest:** Signing keys, Telegram bot tokens, SMTP passwords, webhook HMAC secrets, TOTP MFA seeds, encrypted outbox payloads, MCP Gateway upstream credentials, and per-user delegated MCP OAuth tokens are all encrypted under `MASTER_ENCRYPTION_KEY` (`KEK_VERSION`) with zero-downtime `idwick keys rotate-kek` support.
- **No silent account merging:** External logins bind strictly on `(provider, provider_user_id)`. Matching email addresses across providers never auto-merge accounts; linking requires an authenticated session in `/profile`.
- **Proxy-aware rate limiting:** Client IP headers (`X-Forwarded-For`, `CF-Connecting-IP`) are trusted only from CIDRs listed in `TRUSTED_PROXIES`. If Valkey is unreachable, `HybridRateLimiter` falls back to local in-memory `governor` limits.
- **Step-up authentication:** Supports OIDC `acr_values` (`urn:idwick:aal:1` / `aal:2`) and `max_age` with mandatory `session_hash` rotation, plus `AAL2` enforcement for PAT creation and MCP Gateway `step_up_tools`.
- **Pushed Authorization Requests (RFC 9126):** Supports per-client and global `require_pushed_authorization_requests` to keep authorization parameters off browser URLs.
- **Audience-bound MCP & Guarded DCR:** Enforces RFC 8707 `resource` / `allowed_resources` audience binding, caps dynamically registered clients to public PKCE `S256`-only with strict redirect URIs, rate limits, and idle pruning, and blocks private/loopback/metadata IPs on MCP Gateway upstreams by default.
- **Supply-chain & resilience verification:** Multi-arch distroless containers (`UID 10001`, `read_only: true`, `cap_drop: ALL`) ship with SLSA build provenance and SPDX SBOM attestations, and pass `v1.1.0` k6 stress suites (`38,589 req/s`, `0` HTTP 5xx, 100% rate-limit and 64 KiB body-limit check pass rate).

## Security backport policy & reporting vulnerabilities

Security fixes merged into `main` with the `security` label are **automatically backported to the latest 3 supported minor release lines (`release/X.Y`)**. Operators who want security patches without new feature rollouts can pin a minor container tag such as `ghcr.io/nvclab/idwick:v1.1`.

Report security issues privately using GitHub Security Advisories as documented in [NvcLab/idwick SECURITY.md](https://github.com/NvcLab/idwick/blob/main/SECURITY.md).
