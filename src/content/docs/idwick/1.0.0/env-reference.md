---
title: "Environment & YAML Reference"
description: "Complete reference of every environment variable, YAML configuration key, default value, and precedence rule in idwick v1.0.0."
section: "Self-Hosting & Configuration"
order: 45
---

Configuration values are resolved in strict precedence order (lowest to highest):

```text
built-in defaults  <  YAML file (IDWICK_CONFIG / --config)  <  IDWICK_* nested env  <  flat env vars
```

> Always pass secrets (`MASTER_ENCRYPTION_KEY`, `POSTGRES_PASSWORD`, `SMTP_PASSWORD`, OAuth client secrets, `INTERNAL_API_KEY`) via environment variables or a secret manager — never commit them in YAML files.

## Server, UI & Branding

| Env Variable | YAML Path | Default | Notes |
| :--- | :--- | :--- | :--- |
| `IDWICK_CONFIG` | `--config <path>` | *(empty)* | Optional path to `config.yml` |
| `IDWICK_SERVER__HOST` | `server.host` | `0.0.0.0` | Bind interface inside container |
| `PORT` | `server.port` | `8080` | HTTP listen port inside container |
| `IDWICK_BIND_ADDR` | *(Compose)* | `127.0.0.1` | Host bind address in Docker Compose |
| `IDWICK_BIND_PORT` | *(Compose)* | `8080` | Host bind port in Docker Compose |
| `SERVE_UI` | `server.serve_ui` | `false` | `true` serves bundled React SPA; `false` is headless API-only |
| `UI_DIR` | `server.ui_dir` | `/usr/share/idwick/ui` | Custom static UI directory override |
| `ENABLE_DOCS` | `server.enable_docs` | `true` (env) / `false` (YAML) | Exposes OpenAPI 3.1 UI at `/docs` and `/openapi.json` |
| `BRAND_NAME` | `branding.name` | `idwick` | Exposed via `GET /api/v1/ui/config` |
| `BRAND_LOGO_URL` | `branding.logo_url` | `null` | Must use `https://` |
| `BRAND_PRIMARY_COLOR` | `branding.primary_color` | `#2563eb` | 6-digit hex accent color |
| `BRAND_DEFAULT_THEME` | `branding.default_theme` | `system` | `system` \| `light` \| `dark` |
| `BRAND_LANGUAGES` | `branding.languages` | `en:English,ru:Русский` | Comma-separated `code:Label` entries |

## Storage, Cache & Pool Tuning

| Env Variable | YAML Path | Default | Notes |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | `database.url` | *(required)* | `postgres://...` or `sqlite:///data/idwick.db` |
| `IDWICK_DATABASE__MAX_CONNECTIONS` | `database.max_connections` | `20` | SQLx connection pool limit |
| `IDWICK_DATABASE__CONNECT_TIMEOUT_SECS` | `database.connect_timeout_secs` | `5` | Connect & `/ready` timeout |
| *(YAML only)* | `database.run_migrations` | `true` | Auto-run SQLx migrations under `pg_advisory_lock` |
| `VALKEY_URL` | `valkey.url` | *(empty)* | `redis://` or `rediss://` (optional with `sqlite://`) |
| `IDWICK_VALKEY__COMMAND_TIMEOUT_SECS` | `valkey.command_timeout_secs` | `3` | Cache command & `/ready` timeout |
| `CACHE_BACKEND` | `cache.backend` | `auto` | `auto` \| `valkey` \| `memory` (Postgres without Valkey fails fast unless `memory`) |

## Cryptography & Key Rotation

| Env Variable | YAML Path | Default | Notes |
| :--- | :--- | :--- | :--- |
| `MASTER_ENCRYPTION_KEY` | `crypto.master_encryption_key` | *(required)* | **Secret.** 256-bit AES-256-GCM KEK (64 hex or 44 Base64 chars) |
| `KEK_VERSION` | `crypto.kek_version` | `1` | Active integer KEK version (`> 0`). Increment on rotation |
| `PREVIOUS_MASTER_ENCRYPTION_KEYS` | `crypto.previous_encryption_keys` | *(empty)* | **Secret.** `<ver>:<key>` CSV or JSON map for online `rotate-kek` |
| `IDWICK_CRYPTO__MAX_TOKEN_TTL_SECS` | `crypto.max_token_ttl_secs` | `3600` | Used for `verify_only` key grace period |
| `IDWICK_CRYPTO__KEY_ROTATION_BUFFER_SECS` | `crypto.key_rotation_buffer_secs` | `3600` | Extra buffer before key moves `verify_only` -> `retired` |
| `IDWICK_CRYPTO__JWKS_CACHE_TTL_SECS` | `crypto.jwks_cache_ttl_secs` | `60` | In-process JWKS cache TTL |

## OIDC, Proxy & Rate Limiting

| Env Variable | YAML Path | Default | Notes |
| :--- | :--- | :--- | :--- |
| `OIDC_ISSUER` | `oidc.issuer` | `http://localhost:8080` | Canonical public issuer URL (no trailing slash) |
| *(YAML / nested)* | `oidc.access_token_ttl_secs` | `900` | 15 minutes |
| *(YAML / nested)* | `oidc.id_token_ttl_secs` | `900` | 15 minutes |
| *(YAML / nested)* | `oidc.refresh_token_ttl_secs` | `2592000` | 30 days |
| *(YAML / nested)* | `oidc.auth_code_ttl_secs` | `60` | Single-use auth code TTL |
| `IDWICK_OIDC__DEVICE_CODE_TTL_SECS` | `oidc.device_code_ttl_secs` | `600` | RFC 8628 Device Flow TTL |
| `IDWICK_OIDC__DEVICE_POLL_INTERVAL_SECS` | `oidc.device_poll_interval_secs` | `5` | Minimum client poll interval |
| `IDWICK_OIDC__DEVICE_VERIFICATION_URL` | `oidc.device_verification_url` | `{issuer}/device` | Custom verification URL |
| `OIDC_PAR_TTL_SECONDS` | `oidc.par_ttl_seconds` | `60` | RFC 9126 PAR request URI lifetime (`30..=300` seconds) |
| `OIDC_REQUIRE_PUSHED_AUTHORIZATION_REQUESTS` | `oidc.require_pushed_authorization_requests` | `false` | Require `POST /oauth/par` globally for every OAuth client |
| *(YAML / nested)* | `oidc.session_ttl_secs` | `604800` | 7 days SSO cookie lifetime |
| *(YAML / nested)* | `oidc.session_cookie_name` | `idwick_session` | `HttpOnly; Secure; SameSite=Lax` |
| *(YAML / nested)* | `oidc.csrf_cookie_name` | `idwick_csrf` | Double-submit CSRF cookie |
| `TRUSTED_PROXIES` | `proxy.trusted_proxies` | `[]` | Comma-separated CIDR allowlist (`127.0.0.1/32,10.0.0.0/8`) |
| `CLIENT_IP_HEADER` | `proxy.client_ip_header` | `X-Forwarded-For` | Header trusted only from `TRUSTED_PROXIES` |
| `FORWARD_AUTH_ALLOWED_ORIGINS` | `proxy.forward_auth_allowed_origins` | `[]` | Origin allowlist for ForwardAuth login redirects |
| `INTERNAL_API_KEY` | `internal.api_key` | *(empty)* | **Secret.** Protects `POST /internal/users/batch` (fail-closed when empty) |
| *(YAML / nested)* | `rate_limit.token_max_requests` | `30` | Per `token_window_secs` (`60`) |
| *(YAML / nested)* | `rate_limit.auth_max_requests` | `60` | Per `auth_window_secs` (`60`) |

## Identity Providers, WebAuthn & Email

| Group | Key Env Variables | Default | Notes |
| :--- | :--- | :--- | :--- |
| **Google** | `GOOGLE_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_HOSTED_DOMAIN`, `GOOGLE_DISCOVERY_URL` | `false` | Optional Google Workspace `hd` restriction |
| **GitHub** | `GITHUB_ENABLED`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | `false` | Scopes: `read:user`, `user:email` |
| **Discord** | `DISCORD_ENABLED`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | `false` | Scopes: `identify`, `email` |
| **Apple** | `APPLE_ENABLED`, `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY_PEM` | `false` | ES256 client secret generated dynamically (`300s` TTL) |
| **Telegram** | `TELEGRAM_ENABLED`, `TELEGRAM_AUTH_DATE_MAX_AGE_SECS` (`300`), `TELEGRAM_BOT_ID`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_OTP_ENABLED`, `TELEGRAM_OIDC_CLIENT_ID`, `TELEGRAM_OIDC_CLIENT_SECRET` | `false` | Supports Mini App `initData`, Widget, OTP, and Telegram OIDC |
| **WebAuthn** | `WEBAUTHN_ENABLED`, `WEBAUTHN_RP_ID`, `WEBAUTHN_RP_ORIGIN`, `WEBAUTHN_RP_NAME`, `WEBAUTHN_CHALLENGE_TTL_SECS` (`300`) | `false` | `rp_origin` must be `https://` outside `--dev` |
| **Email / SMTP** | `EMAIL_PROVIDER` (`none`\|`smtp`\|`dev_log`), `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`, `EMAIL_MAGIC_LINK_ENABLED`, `EMAIL_OTP_ENABLED`, `SMTP_HOST`, `SMTP_PORT` (`587`), `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_TLS_MODE` (`starttls`\|`smtps`\|`none`), `SMTP_TIMEOUT_SECS` (`10`) | `none` | Can also be configured at runtime via `/admin/email` |
| **Passwords** | `PASSWORD_ENABLED`, `PASSWORD_REGISTRATION_ENABLED`, `PASSWORD_REQUIRE_EMAIL_VERIFICATION`, `PASSWORD_HIBP_ENABLED` (`true`), `PASSWORD_HIBP_FAIL_OPEN` (`true`) | `false` | OWASP Argon2id defaults (`19 MiB`, `2` iters, `1` lane) |
| **Anti-Abuse** | `ANTI_ABUSE_PROVIDER` (`none`\|`turnstile`\|`hcaptcha`\|`pow`), `ANTI_ABUSE_SITE_KEY`, `ANTI_ABUSE_SECRET_KEY`, `ANTI_ABUSE_POW_DIFFICULTY_BITS` (`18`), `ANTI_ABUSE_DISPOSABLE_EMAIL_BLOCKING`, `ANTI_ABUSE_DISPOSABLE_EMAIL_DOMAINS` | `none` | Built-in SHA-256 PoW requires zero external services |

## Governance, Privacy, Observability & Audit Export

| Env Variable | YAML Path | Default | Runtime Override (`/admin/settings`) |
| :--- | :--- | :--- | :--- |
| `REGISTRATION_MODE` | `registration.mode` | `open` (`open`\|`invite_only`\|`closed`) | Yes |
| `REGISTRATION_ALLOWED_EMAIL_DOMAINS` | `registration.allowed_email_domains` | `[]` | Yes |
| `REGISTRATION_ALLOW_EXISTING_OUTSIDE_DOMAINS` | `registration.allow_existing_users_outside_domains` | `true` | Yes |
| `SECURITY_SENSITIVE_ACTION_MAX_AGE_SECS` | `security.sensitive_action_max_age_secs` | `300` (`0` disables) | Yes |
| `SECURITY_ALERTS_ENABLED` | `security_alerts.enabled` | `true` | Yes |
| `SECURITY_ALERTS_REVOKE_LINK_TTL_SECS` | `security_alerts.revoke_link_ttl_secs` | `86400` | Yes |
| `SECURITY_ALERTS_COOLDOWN_SECS` | `security_alerts.cooldown_secs` | `300` | Yes |
| `PRIVACY_DATA_EXPORT_ENABLED` | `privacy.data_export_enabled` | `true` | Yes |
| `PRIVACY_ACCOUNT_DELETION_MODE` | `privacy.account_deletion_mode` | `disabled` (`disabled`\|`grace_period`\|`immediate`) | Yes |
| `PRIVACY_DELETION_GRACE_PERIOD_DAYS` | `privacy.deletion_grace_period_days` | `14` | Yes |
| `IMPERSONATION_MODE` | `impersonation.mode` | `disabled` (`disabled`\|`admin_request`\|`user_code`\|`admin_only`) | No |
| `LOG_LEVEL` / `RUST_LOG` | `observability.log_level` | `info` | No |
| `IDWICK_OBSERVABILITY__LOG_FORMAT` | `observability.log_format` | `json` (`json`\|`pretty`) | No |
| `METRICS_ENABLED` / `METRICS_HOST` / `METRICS_PORT` | `observability.metrics.*` | `false` / `127.0.0.1` / `9090` | No |
| `SENTRY_DSN` / `SENTRY_ENVIRONMENT` | `observability.sentry_*` | `null` | No |
| `OTEL_EXPORTER_OTLP_ENDPOINT` / `OTEL_SERVICE_NAME` | `observability.otlp_*` | `null` / `idwick` | No |
| `GEOIP_MMDB_PATH` | `geoip.mmdb_path` | `null` | No |
| `AUDIT_RETENTION_DAYS` | `retention.audit_retention_days` | `90` | No |
| `OUTBOUND_ALLOW_PRIVATE_IPS` | `outbound.allow_private_ips` | `false` | No |
| `AUDIT_EXPORT_ENABLED` / `AUDIT_EXPORT_SINK` | `audit_export.*` | `false` / `webhook` (`webhook`\|`syslog`) | No |

## Personal Access Tokens (`PAT_*`)

| Env Variable | YAML Path | Default | Runtime Override (`/admin/settings`) |
| :--- | :--- | :--- | :--- |
| `PAT_ENABLED` | `pat.enabled` | `true` | Yes |
| `PAT_MAX_ACTIVE_PER_USER` | `pat.max_active_per_user` | `50` (`1..=500`) | Yes |
| `PAT_MAX_TTL_DAYS` | `pat.max_ttl_days` | `365` (`1..=3650`) | Yes |
| `PAT_ALLOW_NON_EXPIRING` | `pat.allow_non_expiring` | `false` | Yes |
| `PAT_CUSTOM_SCOPES` | `pat.custom_scopes` | `[]` (comma-separated, `^[a-z0-9:._-]{1,64}$`) | Yes |

## MCP OAuth 2.1 & Guarded DCR (`MCP_*`)

| Env Variable | YAML Path | Default | Runtime Override (`/admin/settings`) |
| :--- | :--- | :--- | :--- |
| `MCP_DCR_MODE` | `mcp.dcr_mode` | `disabled` (`disabled`\|`initial_access_token`\|`open`) | Yes |
| `MCP_DCR_MAX_ACTIVE_CLIENTS` | `mcp.dcr_max_active_clients` | `100` (`1..=10000`) | Yes |
| `MCP_DCR_IDLE_TTL_DAYS` | `mcp.dcr_idle_ttl_days` | `30` (`1..=365`) | Yes |
| `MCP_DCR_RATE_LIMIT_PER_HOUR` | `mcp.dcr_rate_limit_per_hour` | `10` (`1..=1000`) | Yes |
| `MCP_PROTECTED_RESOURCE_METADATA_ENABLED` | `mcp.protected_resource_metadata_enabled` | `true` | Yes |

## Unified MCP Gateway (`MCP_GATEWAY_*`)

| Env Variable | YAML Path | Default | Notes |
| :--- | :--- | :--- | :--- |
| `MCP_GATEWAY_ENABLED` | `mcp_gateway.enabled` | `false` | Enables Streamable HTTP proxy at `POST /mcp` |
| `MCP_GATEWAY_ALLOW_PRIVATE_UPSTREAMS` | `mcp_gateway.allow_private_upstreams` | `false` | Set `true` only for internal/local lab upstreams |
| `MCP_GATEWAY_DEFAULT_TIMEOUT_SECS` | `mcp_gateway.default_timeout_secs` | `30` | Per-upstream timeout (`1..=120` seconds) |
| `MCP_GATEWAY_MAX_RESPONSE_BYTES` | `mcp_gateway.max_response_bytes` | `2097152` | Max upstream response size (`65536..=16777216`, default 2 MiB) |
| `MCP_GATEWAY_TOOL_RATE_LIMIT_PER_MINUTE` | `mcp_gateway.tool_rate_limit_per_minute` | `60` | Per-tool rate limit (`1..=10000` req/min) |
| `MCP_GATEWAY_USER_RATE_LIMIT_PER_MINUTE` | `mcp_gateway.user_rate_limit_per_minute` | `120` | Per-user rate limit (`1..=10000` req/min) |
