---
title: "YAML & GitOps Configuration"
description: "Declarative YAML configuration, environment variable precedence, and deterministic GitOps export/import."
section: "Self-Hosting & Configuration"
order: 40
---

`idwick` reads declarative configuration from `config.yml` and lets you override any key with environment variables. Inject secrets (`MASTER_ENCRYPTION_KEY`, `POSTGRES_PASSWORD`, provider client secrets) through environment variables or a secret manager rather than committing them to `config.yml`.

:::caution[Keep secrets out of `config.yml`]
`idwick config export` intentionally strips client secrets, SMTP passwords, webhook HMAC secrets, signing keys, and users so exported manifests stay safe for Git.
:::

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

## Reverse-proxy ForwardAuth

To protect internal apps behind a single `idwick` session with Caddy, Nginx, or Traefik, see [ForwardAuth (Caddy, Nginx, Traefik)](/idwick/1.1.0/forward-auth).

## GitOps config export and import

Export strictly non-secret instance configuration (`oauth_clients`, `governance_settings`, `email_smtp` metadata, `webhook_endpoints`) as deterministic YAML:

```bash
idwick config export --output idwick-instance.yaml
idwick config import --file idwick-instance.yaml --dry-run
```

Client secrets, SMTP passwords, webhook HMAC secrets, signing keys, and users are never exported.
