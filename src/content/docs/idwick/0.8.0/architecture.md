---
title: "Architecture"
description: "Hexagonal 6-crate Rust workspace layout, transaction boundaries, and storage adapters."
section: "Reference & Operations"
order: 100
---

`idwick` follows a hexagonal (ports and adapters) architecture split into six Rust crates. Domain logic is isolated from HTTP and database I/O.

## Workspace crates

| Crate | Layer | Responsibility |
| :--- | :--- | :--- |
| `idwick-core` | Domain | Domain models, Newtype IDs (`UserId`, `SessionId`), `secrecy` wrappers, `Clock` trait, and port traits (`Storage`, `UnitOfWork`, `CacheStore`, `KeyCipher`, `IdentityProvider`). Zero I/O. |
| `idwick-crypto` | Adapter | JWT signing (`EdDSA`, `ES256`, `RS256`), JWKS rotation, `AES-256-GCM` KEK encryption, Argon2id, PKCE `S256`, constant-time HMAC. |
| `idwick-storage` | Adapter | SQLx PostgreSQL 16+ and SQLite WAL repositories, transactional `UnitOfWork`, `pg_advisory_lock`, Valkey 9 `GETDEL`, and in-memory adapters. |
| `idwick-oidc` | Domain service | OIDC Discovery, cached JWKS with ETag, authorize, token, refresh reuse detection, userinfo, introspect, revoke, and logout. |
| `idwick-providers` | Adapter | Pluggable providers behind Cargo features: Google, GitHub, Discord, Apple, Custom OIDC, Telegram, WebAuthn Passkeys, SMTP/Magic Links, Argon2id passwords, 2FA. |
| `idwick-server` | Edge (HTTP/CLI) | Axum routers, OpenAPI 3.1 (`utoipa`), RFC 9457 Problem Details, `TRUSTED_PROXIES` IP extraction, hybrid rate limiter, optional SPA, and `clap` CLI. |

## Key invariants

1. **Explicit transactions:** Multi-table mutations (creating users/identities/audit logs, rotating refresh tokens) execute inside `Storage::begin()` transactions.
2. **Typed secrets:** Sensitive material uses `secrecy::SecretString` / `SecretBox` so `Debug`/`Display` emit `[REDACTED]` and memory is zeroized on drop.
3. **Instant session kickout:** `GET /api/v1/auth/session/events` fans out invalidation events via Valkey Pub/Sub (or in-process broadcast in SQLite mode), while `POST /oauth/introspect` checks `oidc_client_sessions.revoked_at IS NULL` in real time.
4. **Offline GeoIP:** Optional MaxMind `.mmdb` enrichment via pure-Rust `maxminddb::Reader::open_readfile` (zero `unsafe`, zero `mmap`, zero outbound network calls).
