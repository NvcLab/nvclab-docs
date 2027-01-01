---
title: "Quickstart"
description: "Deploy idwick v1.1.0 in under five minutes with idwick init, SQLite WAL, PostgreSQL + Valkey, or Helm."
section: "Getting Started"
order: 20
---

## Option 1: Interactive or non-interactive `idwick init` wizard

Generate a ready-to-run `config.yml` and an atomically written `0600` `.env` file (with a fresh 256-bit `MASTER_ENCRYPTION_KEY`):

```bash
# Interactive wizard
docker run --rm -it -v "$PWD:/work" -w /work ghcr.io/nvclab/idwick:v1.1.0 init

# Non-interactive SQLite WAL quickstart
docker run --rm -v "$PWD:/work" -w /work ghcr.io/nvclab/idwick:v1.1.0 init \
  --non-interactive \
  --backend sqlite \
  --issuer https://auth.example.com
```

Pass `--backend postgres` when targeting PostgreSQL + Valkey.

## Option 2: Single-container SQLite WAL mode

Zero external databases required. When `DATABASE_URL` uses `sqlite://` and `VALKEY_URL` is unset, `idwick` automatically selects embedded SQLite WAL and in-memory cache/rate limiting.

1. Generate a 256-bit Key Encryption Key (KEK):

```bash
docker run --rm ghcr.io/nvclab/idwick:v1.1.0 keys generate-kek
```

2. Create `docker-compose.sqlite.yml`:

```yaml
services:
  idwick:
    image: ghcr.io/nvclab/idwick:v1.1.0
    restart: unless-stopped
    read_only: true
    environment:
      OIDC_ISSUER: https://auth.example.com
      SERVE_UI: "true"
      DATABASE_URL: sqlite:///data/idwick.db
      MASTER_ENCRYPTION_KEY: ${MASTER_ENCRYPTION_KEY}
      TRUSTED_PROXIES: "127.0.0.1/32,10.0.0.0/8"
    volumes:
      - idwick_data:/data
    ports:
      - "127.0.0.1:8080:8080"

volumes:
  idwick_data:
```

3. Start the container and verify health:

```bash
docker compose -f docker-compose.sqlite.yml up -d
docker compose -f docker-compose.sqlite.yml exec idwick /idwick doctor --json
```

:::tip[Verify before exposing publicly]
Run `idwick doctor --json` after every configuration change to verify `MASTER_ENCRYPTION_KEY`, storage migrations, and `TRUSTED_PROXIES`.
:::

## Option 3: Isolated PostgreSQL 18 + Valkey 9 stack

```yaml
services:
  idwick:
    image: ghcr.io/nvclab/idwick:v1.1.0
    restart: unless-stopped
    read_only: true
    environment:
      OIDC_ISSUER: https://auth.example.com
      SERVE_UI: "true"
      DATABASE_URL: postgres://idwick:${POSTGRES_PASSWORD}@postgres:5432/idwick
      VALKEY_URL: redis://valkey:6379
      MASTER_ENCRYPTION_KEY: ${MASTER_ENCRYPTION_KEY}
      TRUSTED_PROXIES: "127.0.0.1/32,10.0.0.0/8"
    ports:
      - "127.0.0.1:8080:8080"
    networks: [internal, ingress]

  postgres:
    image: postgres:18-alpine
    networks: [internal]

  valkey:
    image: valkey/valkey:9-alpine
    command: ["valkey-server", "--save", "", "--appendonly", "no"]
    networks: [internal]

networks:
  internal:
    internal: true
  ingress: {}
```

## Option 4: Kubernetes (Helm OCI chart)

```bash
helm install idwick oci://ghcr.io/nvclab/charts/idwick --version 1.1.0 \
  --namespace idwick --create-namespace
```

To enable the optional Unified MCP Gateway (`POST /mcp`) in Helm chart `1.1.0`:

```bash
helm install idwick oci://ghcr.io/nvclab/charts/idwick --version 1.1.0 \
  --namespace idwick --create-namespace \
  --set config.mcpGatewayEnabled=true
```

## Option 5: Native binaries (Linux, macOS, Windows)

Pre-built, provenance-attested native binaries are available on [GitHub Releases](https://github.com/NvcLab/idwick/releases):

- **Linux:** `idwick-<tag>-x86_64-unknown-linux-gnu.tar.gz`, `idwick-<tag>-aarch64-unknown-linux-gnu.tar.gz`
- **macOS (Apple Silicon):** `idwick-<tag>-aarch64-apple-darwin.tar.gz`
- **Windows (`x86_64`):** `idwick-<tag>-x86_64-pc-windows-msvc.zip` (see [Windows Quickstart](/idwick/1.1.0/windows-quickstart))

## Local sandbox (development only)

```bash
# Binds strictly to 127.0.0.1 and automatically selects a free port if 8080 is busy
idwick serve --dev
```

:::danger[Development only]
Never use `--dev` in production. It uses ephemeral in-memory storage and regenerates signing keys on every restart.
:::
