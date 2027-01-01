---
title: "Operations & KEK Rotation"
description: "Zero-downtime KEK rotation, JWKS signing key rotation, and health diagnostics."
section: "Operations, Security & Troubleshooting"
order: 110
---

## Diagnostics (`idwick doctor`)

Run `idwick doctor` after upgrades or environment changes to verify database connectivity, cache backend, KEK encryption posture, and optional GeoIP database metadata:

```bash
idwick doctor
idwick doctor --json   # structured machine-readable diagnostics for CI / monitoring
```

## Zero-downtime KEK rotation (`idwick keys rotate-kek`)

`idwick` encrypts sensitive records at rest with `AES-256-GCM` bound to `KEK_VERSION` across its encrypted stores: `signing_keys`, `telegram_bots`, `email_smtp_config`, `webhook_endpoints`, `user_credentials` (TOTP seeds), `outbox_events`, and MCP Gateway upstream/delegated credentials.

1. Generate a new 256-bit KEK:

```bash
idwick keys generate-kek
```

2. Deploy with the new key active and the old key retained for decryption:

```bash
MASTER_ENCRYPTION_KEY="<new-256-bit-key>"
KEK_VERSION=2
PREVIOUS_MASTER_ENCRYPTION_KEYS="1:<old-256-bit-key>"
```

3. Preview and execute batched re-encryption:

```bash
idwick keys rotate-kek --dry-run --json
idwick keys rotate-kek --batch-size 200
```

4. Once `idwick doctor` reports `[OK] KEK encryption posture: all encrypted rows use active kek_version=2`, remove the old key from `PREVIOUS_MASTER_ENCRYPTION_KEYS`.

## JWKS signing key rotation

Rotate OIDC signing keys without invalidating live tokens (`active` -> `verify_only` -> `retired`):

```bash
idwick keys rotate
```
