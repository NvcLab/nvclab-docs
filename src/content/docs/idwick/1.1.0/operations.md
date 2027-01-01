---
title: "Operations & KEK Rotation"
sidebar:
  label: "Operations & KEK"
description: "Zero-downtime KEK rotation across all 8 encrypted stores, JWKS signing key rotation, and health diagnostics in idwick v1.1.0."
section: "Operations, Security & Troubleshooting"
order: 110
---

## Diagnostics (`idwick doctor`)

Run `idwick doctor` after upgrades or environment changes to verify database connectivity, cache backend, KEK encryption posture across all 8 encrypted stores, and optional GeoIP database metadata:

```bash
idwick doctor
idwick doctor --json   # structured machine-readable diagnostics for CI / monitoring
```

## Zero-downtime KEK rotation (`idwick keys rotate-kek`)

`idwick` encrypts sensitive records at rest with `AES-256-GCM` bound to `KEK_VERSION` across all **8** encrypted stores:

1. `signing_keys` (asymmetric OIDC private signing keys)
2. `telegram_bots` (Telegram bot tokens)
3. `email_smtp_config` (Admin-managed SMTP password, when set)
4. `webhook_endpoints` (HMAC-SHA256 webhook signing secrets)
5. `user_credentials` (`kind = 'totp'` MFA seeds)
6. `outbox_events` (`email.invite` and `security_alert.new_login` encrypted payloads)
7. `mcp_gateway_servers` (upstream MCP server encrypted credentials, when set)
8. `user_mcp_connections` (per-user delegated MCP OAuth credentials)

### Rotation procedure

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

3. Preview and execute bounded, idempotent batched re-encryption:

```bash
idwick keys rotate-kek --dry-run --json
idwick keys rotate-kek --batch-size 200 --json
```

If `dead_letter` outbox events remain on an older `kek_version` and you intend to retry them later, include `--reencrypt-dead-letter`:

```bash
idwick keys rotate-kek --batch-size 200 --reencrypt-dead-letter --json
```

4. Re-running `idwick keys rotate-kek` is idempotent (`0` rows updated) and records a `keys.kek_rotated` audit log entry with safe per-store counts (zero secret material). Once `rotate-kek` reports `safe_to_remove_previous_keks: true` and `idwick doctor --json` reports `[OK] KEK encryption posture: all encrypted rows use active kek_version=2`, remove the old key from `PREVIOUS_MASTER_ENCRYPTION_KEYS`.

See [Upgrading to v1.1.0](/idwick/1.1.0/upgrading) for pre-migration backups and rollback procedures.

## JWKS signing key rotation

Rotate OIDC signing keys without invalidating live tokens (`active` → `verify_only` → `retired`):

```bash
idwick keys rotate
```
