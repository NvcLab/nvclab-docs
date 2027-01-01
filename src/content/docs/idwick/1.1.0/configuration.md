---
title: "Configuration & ForwardAuth"
description: "Declarative YAML configuration, environment overrides, and reverse-proxy ForwardAuth."
section: "Self-Hosting & Configuration"
order: 40
---

`idwick` reads declarative configuration from `config.yml` and allows any value to be overridden via environment variables. Secrets (`MASTER_ENCRYPTION_KEY`, `POSTGRES_PASSWORD`, provider client secrets) should always be injected via environment variables or a secret manager.

## Example `config.yml`

```yaml
server:
  serve_ui: true # false = headless OpenAPI 3.1 API only
  enable_docs: true

oidc:
  issuer: "https://auth.example.com"
  access_token_ttl_secs: 900
  refresh_token_ttl_secs: 2592000

proxy:
  trusted_proxies: ["127.0.0.1/32", "10.0.0.0/8"]
  forward_auth_allowed_origins: ["https://app.example.com"]

providers:
  google:
    enabled: true
  github:
    enabled: true

webauthn:
  enabled: true
  rp_id: "auth.example.com"
  rp_origin: "https://auth.example.com"
```

## Caddy ForwardAuth

Protect internal dashboards or homelab services behind a single `idwick` session:

```text
app.example.com {
  forward_auth idwick:8080 {
    uri /api/v1/auth/forward?mode=redirect
    copy_headers X-Idwick-User-Id X-Idwick-Username X-Idwick-Email X-Idwick-Role
  }

  reverse_proxy internal-app:3000
}
```

## GitOps config export and import

Export strictly non-secret instance configuration (`oauth_clients`, `governance_settings`, `email_smtp` metadata, `webhook_endpoints`) as deterministic YAML:

```bash
idwick config export --output idwick-instance.yaml
idwick config import --file idwick-instance.yaml --dry-run
```

Client secrets, SMTP passwords, webhook HMAC secrets, signing keys, and users are never exported.
