---
title: "ForwardAuth (Caddy, Nginx, Traefik)"
sidebar:
  label: "ForwardAuth"
description: "Protect internal dashboards and homelab apps behind a single idwick SSO session using reverse-proxy ForwardAuth."
section: "Self-Hosting & Configuration"
order: 50
---

`idwick` includes a native reverse-proxy ForwardAuth endpoint at `GET /api/v1/auth/forward`. When a request lacks a valid session cookie, `idwick` redirects the browser to `/login` (`mode=redirect`) or returns `401 Unauthorized` (`mode=api`).

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as Reverse Proxy (Caddy / Nginx / Traefik)
  participant I as idwick (/api/v1/auth/forward)
  participant A as Internal App

  B->>P: GET https://app.example.com/
  P->>I: GET /api/v1/auth/forward?mode=redirect
  alt Valid session cookie
    I-->>P: 200 OK + X-Idwick-User-Id / Role
    P->>A: Forward request with X-Idwick-* headers
    A-->>B: 200 OK (Protected App)
  else Unauthenticated
    I-->>P: 302 Redirect to /login?next=...
    P-->>B: 302 Redirect to idwick login
  end
```

## Injected upstream headers

On an authenticated request (`200 OK`), `idwick` returns:

- `X-Idwick-User-Id`: stable UUIDv7 user identifier
- `X-Idwick-Username`: username
- `X-Idwick-Email`: verified email address
- `X-Idwick-Role`: user role (`admin` or `user`)

## Caddy

```text
app.example.com {
  forward_auth idwick:8080 {
    uri /api/v1/auth/forward?mode=redirect
    copy_headers X-Idwick-User-Id X-Idwick-Username X-Idwick-Email X-Idwick-Role
  }

  reverse_proxy internal-app:3000
}
```

## Nginx (`auth_request`)

```nginx
location = /_idwick_auth {
    internal;
    proxy_pass http://idwick:8080/api/v1/auth/forward?mode=api;
    proxy_pass_request_body off;
    proxy_set_header Content-Length "";
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $http_host;
    proxy_set_header X-Forwarded-Uri $request_uri;
}

location / {
    auth_request /_idwick_auth;
    auth_request_set $idwick_user $upstream_http_x_idwick_user_id;
    auth_request_set $idwick_role $upstream_http_x_idwick_role;
    proxy_set_header X-Idwick-User-Id $idwick_user;
    proxy_set_header X-Idwick-Role $idwick_role;
    proxy_pass http://internal-app:3000;
}
```

## Traefik

Configure a `forwardAuth` middleware in your dynamic configuration (or Docker labels):

```yaml title="traefik-dynamic.yml"
http:
  middlewares:
    idwick-auth:
      forwardAuth:
        address: "http://idwick:8080/api/v1/auth/forward?mode=redirect"
        trustForwardHeader: true
        authResponseHeaders:
          - X-Idwick-User-Id
          - X-Idwick-Username
          - X-Idwick-Email
          - X-Idwick-Role
```

:::caution[Required security settings]
- Add every protected origin (scheme + host, e.g. `https://app.example.com`) to `proxy.forward_auth_allowed_origins` (`FORWARD_AUTH_ALLOWED_ORIGINS`) to prevent open redirects.
- Include your reverse proxy CIDR in `TRUSTED_PROXIES`.
:::
