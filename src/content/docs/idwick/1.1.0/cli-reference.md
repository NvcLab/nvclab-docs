---
title: "CLI Reference"
description: "Every idwick v1.1.0 CLI subcommand, flag, and exit behavior for setup (init), diagnostics, client & token management, key rotation, and GitOps config sync."
section: "API, CLI & Reference"
order: 95
---

All subcommands accept the global `--config <path>` flag (overrides `IDWICK_CONFIG`). In Docker Compose deployments, run commands via:

```bash
docker compose exec idwick /idwick <subcommand>
```

## `idwick serve` (default)

Starts the HTTP/OIDC server.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--dev` | `false` | Local developer sandbox (in-memory storage, mock login provider, pre-seeded dev client, `/docs` enabled). Refuses non-loopback binds or production issuers by default. |
| `--allow-unsafe-dev-bind` | `false` | Bypasses the `--dev` loopback/production-issuer safety guard. Never use in production. |

## `idwick init`

Interactive or non-interactive setup wizard that generates `config.yml` and an atomically written `0600` `.env` file with a freshly generated 256-bit `MASTER_ENCRYPTION_KEY`.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--non-interactive` | `false` | Skip interactive prompts and use CLI flags / defaults directly |
| `--backend` | `sqlite` | Storage backend: `sqlite` (WAL quickstart) \| `postgres` (PostgreSQL + Valkey) |
| `--issuer <url>` | `http://127.0.0.1:8080` | Public OIDC issuer URL (e.g. `https://auth.example.com`) |
| `--database-url <url>` | *(inferred)* | Explicit `DATABASE_URL` override |
| `--valkey-url <url>` | *(inferred)* | Explicit `VALKEY_URL` override (used with `postgres`) |
| `--env-file <path>` | `.env` | Output path for the `0600` secrets file |
| `--force` | `false` | Overwrite existing `config.yml` and `.env` files |

## `idwick doctor`

Runs pre-flight diagnostics and exits non-zero on critical misconfigurations:

- Configuration schema, security posture & `OIDC_ISSUER` validation
- Database connectivity & migration state (PostgreSQL or SQLite WAL)
- Cache backend connectivity (Valkey or in-memory)
- KEK encryption posture across all encrypted stores (warns with exact legacy row counts when old `kek_version` rows remain)
- Optional SMTP & MaxMind `.mmdb` GeoIP validity (`database_type`, `ip_version`, `build_epoch`)

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--json` | `false` | Print structured machine-readable JSON diagnostics report to stdout |

## `idwick client`

Manages OAuth2/OIDC clients directly against storage with transactional audit logging.

### `idwick client list`

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--json` | `false` | Print machine-readable JSON array to stdout |

### `idwick client create`

Creates a new OAuth2/OIDC client (optionally from an integration preset) and prints a ready-to-use `.env` snippet.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--client-id <id>` | *(from preset)* | Unique OAuth `client_id` |
| `--name <name>` | *(from preset)* | Human-readable display name |
| `--public` / `--confidential` | *(preset default)* | Create a public PKCE client or a confidential client with a generated CSPRNG secret |
| `--redirect-uri <uri>` | *(repeatable)* | Exact allowed redirect URI (no wildcards) |
| `--scope <scope>` | *(repeatable)* | Allowed OAuth/OIDC scope |
| `--grant <grant>` | *(repeatable)* | Allowed grant type (`authorization_code`, `refresh_token`, `client_credentials`, etc.) |
| `--preset <id>` | *(none)* | Integration preset (`grafana`, `forgejo`, `nextcloud`, `opencloud`, `immich`, `outline`, `portainer`, `mcp-server`) |
| `--app-url <url>` | *(none)* | Base application URL used to expand `--preset` redirect URI templates |
| `--signing-alg <alg>` | `eddsa` | ID token signing algorithm: `eddsa` \| `es256` \| `rs256` |
| `--json` | `false` | Print machine-readable JSON result (includes one-time `client_secret` for confidential clients) |

## `idwick token`

### `idwick token inspect <jwt>`

Decodes a compact JWT locally and optionally fetches an issuer's JWKS to verify its asymmetric signature.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--issuer <url>` | *(none)* | Optional OIDC issuer URL; fetches JWKS and verifies signature & claims |
| `--json` | `false` | Print machine-readable JSON report to stdout |

## `idwick keys`

### `idwick keys generate-kek`

Generates a cryptographically random 256-bit `MASTER_ENCRYPTION_KEY`.

| Flag | Values | Default |
| :--- | :--- | :--- |
| `--format` | `hex` (64 chars) \| `base64` (44 chars) | `hex` |

### `idwick keys rotate`

Rotates the active asymmetric OIDC signing key without downtime (`active` -> `verify_only` -> `retired`).

| Flag | Values | Default |
| :--- | :--- | :--- |
| `--alg` | `eddsa` \| `es256` \| `rs256` | `eddsa` |

### `idwick keys rotate-kek`

Re-encrypts all KEK-encrypted stores (`signing_keys`, `telegram_bots`, `email_smtp_config`, `webhook_endpoints`, `user_credentials` TOTP seeds, `outbox_events`, and MCP Gateway credentials) to the active `KEK_VERSION` in idempotent batches.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--dry-run` | `false` | Print planned counts without mutating storage |
| `--batch-size <N>` | `200` | Rows updated per `UnitOfWork` transaction (`>= 1`) |
| `--reencrypt-dead-letter` | `false` | Also re-encrypt `dead_letter` outbox payloads |
| `--json` | `false` | Emit machine-readable JSON report to stdout |

## `idwick admin`

Manages RBAC administrator roles directly against storage with transactional `audit_logs` entries.

```bash
idwick admin promote alice@example.com   # accepts UUID or exact email
idwick admin demote  alice@example.com   # refuses to remove the last remaining admin
```

## `idwick config`

### `idwick config export`

Exports strictly **non-secret** instance configuration (`schema_version: 1`: `oauth_clients`, `governance_settings`, `email_smtp` metadata, `webhook_endpoints`) in deterministically sorted format for clean Git diffs.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--format` | inferred / `yaml` | `yaml` \| `json` |
| `-o, --output <path>` | stdout | Destination file path |

### `idwick config import <path>`

Validates and atomically imports a declarative YAML/JSON manifest. Existing stored secrets are preserved untouched; new confidential clients/webhooks fail closed unless `client_secret_env` / `signing_secret_env` is set or `--generate-missing-secrets` is passed.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--dry-run` | `false` | Validate schema, SSRF rules, and print diff without mutating storage |
| `--prune` | `false` | Delete unlisted `oauth_clients` and `webhook_endpoints` (never touches users, sessions, keys, or audit logs) |
| `--generate-missing-secrets` | `false` | Generate CSPRNG secrets for new confidential clients/webhooks lacking `*_env` |
| `--secrets-out <path>` | stdout | Write generated one-time secrets atomically with `0600` permissions |

## `idwick openapi`

Prints the OpenAPI 3.1 JSON schema document to stdout without requiring a database or Valkey connection — ideal for CI client generation (`orval`, `openapi-typescript`).
