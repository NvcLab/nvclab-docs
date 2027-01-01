---
title: "Security Model"
description: "Core cryptographic and protocol guarantees enforced by idwick."
section: "Operations, Security & Troubleshooting"
order: 120
---

## Protocol & cryptographic guarantees

- **Single-use authorization codes:** Consumed atomically via Valkey `GETDEL` or guarded SQL `UPDATE ... RETURNING *`. Replaying an auth code is impossible.
- **Refresh token reuse detection:** Every refresh rotates the token inside a `family_id`. Re-submitting an already-used token immediately revokes the entire token family.
- **Mandatory PKCE S256:** Plain PKCE and unauthenticated code exchanges without `S256` are rejected.
- **No silent account merging:** External logins bind strictly on `(provider, provider_user_id)`. Matching email addresses across providers never auto-merge accounts; linking requires an authenticated session in `/profile`.
- **Proxy-aware rate limiting:** Client IP headers (`X-Forwarded-For`, `CF-Connecting-IP`) are trusted only from CIDRs listed in `TRUSTED_PROXIES`. If Valkey is unreachable, `HybridRateLimiter` falls back to local in-memory `governor` limits.
- **Step-up authentication:** Supports OIDC `acr_values` (`urn:idwick:aal:1` / `aal:2`) and `max_age` with mandatory `session_hash` rotation, plus `AAL2` enforcement for PAT creation and MCP Gateway `step_up_tools`.
- **Pushed Authorization Requests (RFC 9126):** Supports per-client and global `require_pushed_authorization_requests` to keep authorization parameters off browser URLs.
- **Audience-bound MCP & Guarded DCR:** Enforces RFC 8707 `resource` / `allowed_resources` audience binding, caps dynamically registered clients to public PKCE `S256`-only with strict redirect URIs, rate limits, and idle pruning, and blocks private/loopback/metadata IPs on MCP Gateway upstreams by default.

## Reporting vulnerabilities

Report security issues privately using GitHub Security Advisories as documented in [NvcLab/idwick SECURITY.md](https://github.com/NvcLab/idwick/blob/main/SECURITY.md).
