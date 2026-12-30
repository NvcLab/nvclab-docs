---
title: "ForwardAuth (Caddy, Nginx, Traefik)"
description: "Protect internal dashboards and homelab apps behind a single idwick SSO session using reverse-proxy ForwardAuth."
section: "Self-Hosting & Configuration"
order: 50
---

`idwick` includes a native reverse-proxy ForwardAuth endpoint at `GET /api/v1/auth/forward`. When a request lacks a valid session cookie, `idwick` redirects the browser to `/login` (`mode=redirect`) or returns `401 Unauthorized` (`mode=api`).

## Injected upstream headers

On an authenticated request (`200 OK`), `idwick` returns:

- `X-Idwick-User-Id` — stable UUIDv7 user identifier
- `X-Idwick-Username` — username
- `X-Idwick-Email` — verified email address
- `X-Idwick-Role` — user role (`admin` / `user`)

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

## Security checklist

- Add every protected origin to `proxy.forward_auth_allowed_origins` (or `FORWARD_AUTH_ALLOWED_ORIGINS`) to prevent open redirects.
- Ensure your reverse proxy CIDR is included in `TRUSTED_PROXIES`.
