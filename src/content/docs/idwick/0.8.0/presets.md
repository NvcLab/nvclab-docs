---
title: "Self-Hosted App Presets"
description: "One-click OIDC and ForwardAuth presets for Grafana, Forgejo, Nextcloud, OpenCloud, Immich, Outline, and Portainer."
section: "Authentication & Integrations"
order: 70
---

In `v0.8.0`, `/admin/clients` includes built-in templates (also exposed headlessly via `GET /api/v1/admin/clients/presets` and `POST /api/v1/admin/clients/presets/{id}/render`) for common self-hosted applications.

## Supported presets

| Application | Mode | Redirect URI / Endpoint |
| :--- | :--- | :--- |
| **Grafana** | OIDC | `https://grafana.example.com/login/generic_oauth` |
| **Forgejo** | OIDC | `https://git.example.com/user/oauth2/idwick/callback` |
| **Nextcloud** | OIDC | `https://cloud.example.com/apps/user_oidc/code` |
| **OpenCloud** | OIDC | `https://files.example.com/oidc-callback.html` |
| **Immich** | Native RFC 8252 | `app.immich:///oauth-callback` |
| **Outline** | OIDC | `https://wiki.example.com/auth/oidc.callback` |
| **Portainer** | OIDC | `https://portainer.example.com` |
| **Caddy / Nginx / Traefik** | ForwardAuth | `GET /api/v1/auth/forward?mode=redirect` |

## RFC 8252 Native Redirect URIs

Mobile and desktop clients such as Immich use reverse-DNS custom URI schemes (`app.immich:///oauth-callback`). `idwick` validates these schemes strictly per RFC 8252 and requires PKCE `S256` on all public native clients.
