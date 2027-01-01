---
title: "Self-Hosting & Production"
description: "Hardened production deployment for idwick v1.1.0 with isolated Docker networks, TRUSTED_PROXIES, GHCR attestations, Helm chart, k6 benchmarks, Prometheus, and offline GeoIP."
section: "Self-Hosting & Configuration"
order: 30
---

`idwick` is built as a non-root distroless container (`gcr.io/distroless/cc-debian13:nonroot`, `UID/GID 10001`) with a read-only root filesystem, zero Node.js runtime, and zero outbound telemetry. Before exposing an instance publicly, review the [Production Hardening](/idwick/1.1.0/production-hardening) checklist and [Upgrading to v1.1.0](/idwick/1.1.0/upgrading) guide.

## Verify GHCR image attestations

Official multi-arch images (`linux/amd64`, `linux/arm64`) are published to `ghcr.io/nvclab/idwick` with SPDX SBOM and SLSA build provenance attestations:

```bash
gh attestation verify oci://ghcr.io/nvclab/idwick:v1.1.0 --owner NvcLab
```

Official Helm charts are also published as OCI artifacts at `oci://ghcr.io/nvclab/charts/idwick:1.1.0` (including `config.mcpGatewayEnabled` for toggling the optional Unified MCP Gateway).

## Choosing a storage topology

| Topology | Compose file | Notes |
| :--- | :--- | :--- |
| Single-container SQLite WAL | `docker-compose.sqlite.yml` | Single-instance only; automatic `MemoryCache` and local `governor` rate limiting; ~15–29 MiB idle RSS (`<90 MiB` under 105-VU DB load). |
| Isolated PostgreSQL 18 + Valkey 9 | `docker-compose.yml` | Databases run on `internal: true` Docker network with zero host ports exposed; supports multi-replica HA and distributed Valkey rate limiting. |
| External PostgreSQL 16+ / RESP cache | `docker-compose.external.yml` | Connects via `DATABASE_URL` and `VALKEY_URL` (Valkey 8/9, Redis 7/8, Dragonfly, Garnet). |

## Measured `v1.1.0` k6 performance

| Workload | Throughput | Checks Passed | HTTP 5xx | Latency (p50 / p95) | Peak RSS |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Core Stress (`k6-stress.js`, 92 max VUs, SQLite WAL) | **38,589 req/s** | 100.00% | 0 | `0.35 ms` / `4.11 ms` | `42.45 MiB` |
| `v1.0` Endpoints (`k6-v1-endpoints.js`, 105 max VUs: PAR, PAT, MCP `tools/list`, ETag) | **1,785 req/s** | 100.00% | 0 | `39–118 ms` / `52–146 ms` | `86.78 MiB` |

## Reverse proxy & client IP trust

Always configure `TRUSTED_PROXIES` (CIDR list) and `CLIENT_IP_HEADER` (such as `X-Forwarded-For` or `CF-Connecting-IP`). Forwarded headers from untrusted peers are ignored so attackers cannot spoof IPs or trigger proxy-wide lockouts.

```bash
TRUSTED_PROXIES="127.0.0.1/32,10.0.0.0/8,172.16.0.0/12"
CLIENT_IP_HEADER="CF-Connecting-IP"
```

## Headless API vs bundled UI

- `SERVE_UI=true` — serves `/login`, `/consent`, `/profile`, and `/admin` directly from the Rust binary with precompressed Brotli/gzip assets.
- `SERVE_UI=false` — backend-only OpenAPI 3.1 API for custom frontends. See [Headless API (`SERVE_UI=false`)](/idwick/1.1.0/headless-api).

## Observability

- **Prometheus `/metrics`:** disabled by default; enable with `METRICS_ENABLED=true`. Listens on an internal interface (`127.0.0.1:9090`) and emits zero PII labels (including `idwick_mcp_tool_calls_total` and `idwick_mcp_upstream_errors_total` when the MCP Gateway is enabled).
- **OpenTelemetry tracing:** optional OTLP/HTTP via `OTEL_EXPORTER_OTLP_ENDPOINT` with automatic header/query scrubbing.
- **Sentry / GlitchTip:** disabled when `SENTRY_DSN` is unset. When enabled, a `before_send` scrubber strips cookies, `Authorization` headers, query strings, KEKs, JWTs, and PII.

## Offline MaxMind `.mmdb` GeoIP (optional)

Set `GEOIP_MMDB_PATH=/data/GeoLite2-City.mmdb` to enrich active sessions, `/profile/activity`, GDPR exports, and new-device login alerts with approximate city/country locations.

- Loaded via pure-Rust `maxminddb::Reader::open_readfile` (zero `unsafe`, zero `mmap`, zero outbound HTTP calls).
- Non-global IP ranges (RFC 1918, loopback, CGNAT `100.64.0.0/10`, link-local, IPv6 ULA) are skipped before lookup.
- Verify the database with `idwick doctor`.
