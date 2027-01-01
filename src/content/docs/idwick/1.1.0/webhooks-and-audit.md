---
title: "Webhooks, Outbox & Audit Export"
sidebar:
  label: "Webhooks & Audit"
description: "Signed HMAC-SHA256 outbound webhooks, transactional Outbox retries, SSRF protection, and SIEM audit log streaming."
section: "Authentication & Integrations"
order: 85
---

`idwick` records every security-relevant action synchronously inside the same `UnitOfWork` SQL transaction as the authentication mutation, and dispatches asynchronous outbound deliveries through a durable Outbox table woken immediately via `tokio::sync::Notify`.

## Domain & webhook events

Core lifecycle events emitted by `idwick`:

- `user.created` — new account provisioned (JIT or registration)
- `login.succeeded` — user authenticated (includes provider metadata)
- `refresh_token.reused` — rotated refresh token replayed (entire token family revoked)
- `session.revoked` — session terminated by user, admin, or security alert
- `client.updated` — OAuth client configuration modified

## Outbound SSRF protection & retry tuning

Outbound HTTP requests (Webhooks, OIDC Back-Channel Logout, Audit Webhook sink) enforce `https://` and block loopback, RFC 1918 private networks, link-local, and cloud metadata IPs by default.

```yaml
outbound:
  allow_private_ips: false   # Set true ONLY for internal/homelab targets
  connect_timeout_secs: 3
  request_timeout_secs: 10
  outbox_poll_interval_ms: 1000
  outbox_batch_size: 25
  outbox_max_attempts: 8
  outbox_base_backoff_secs: 5
  outbox_max_backoff_secs: 3600
```

> Webhook signing secrets are encrypted at rest with `AES-256-GCM` (`kek_version`) and are never included in `idwick config export`.

## Audit log retention & SIEM export

Audit records are retained in `audit_logs` for `AUDIT_RETENTION_DAYS` (default `90`) and pruned automatically every `cleanup_interval_secs` (`3600`).

To stream `audit_logs` to an external SIEM (disabled by default; zero outbound traffic when off):

### Webhook sink (HMAC-SHA256 signed JSON)

```bash
AUDIT_EXPORT_ENABLED=true
AUDIT_EXPORT_SINK=webhook
AUDIT_EXPORT_WEBHOOK_URL=https://siem.example.com/idwick/audit
AUDIT_EXPORT_WEBHOOK_SECRET=<strong-random-secret>
```

### Syslog sink (RFC 5424 over UDP, TCP, or TLS)

```bash
AUDIT_EXPORT_ENABLED=true
AUDIT_EXPORT_SINK=syslog
AUDIT_EXPORT_SYSLOG_TRANSPORT=tls
AUDIT_EXPORT_SYSLOG_HOST=syslog.example.com
AUDIT_EXPORT_SYSLOG_PORT=6514
AUDIT_EXPORT_SYSLOG_APP_NAME=idwick
```
