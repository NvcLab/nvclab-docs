---
title: "Self-Hosted App Presets"
description: "One-click OIDC, MCP, and ForwardAuth presets for Grafana, Forgejo, Nextcloud, OpenCloud, Immich, Outline, Portainer, and MCP servers."
section: "Authentication & Integrations"
order: 70
---

In `v0.9.0`, `/admin/clients` includes built-in templates (also exposed headlessly via `GET /api/v1/admin/clients/presets`, `POST /api/v1/admin/clients/presets/{id}/render`, and `idwick client create --preset <id>`) for common self-hosted applications and MCP resource servers.

## Supported presets

| Application | Preset ID / Mode | Redirect URI / Endpoint |
| :--- | :--- | :--- |
| **MCP Resource Server** | `mcp-server` (OAuth 2.1 + RFC 8707) | Audience-bound MCP client with PKCE `S256` and `resource` binding |
| **Grafana** | `grafana` (OIDC) | `https://grafana.example.com/login/generic_oauth` |
| **Forgejo** | `forgejo` (OIDC) | `https://git.example.com/user/oauth2/idwick/callback` |
| **Nextcloud** | `nextcloud` (OIDC) | `https://cloud.example.com/apps/user_oidc/code` |
| **OpenCloud** | `opencloud` (OIDC) | `https://files.example.com/oidc-callback.html` |
| **Immich** | `immich` (Native RFC 8252) | `app.immich:///oauth-callback` |
| **Outline** | `outline` (OIDC) | `https://wiki.example.com/auth/oidc.callback` |
| **Portainer** | `portainer` (OIDC) | `https://portainer.example.com` |
| **Caddy / Nginx / Traefik** | ForwardAuth | `GET /api/v1/auth/forward?mode=redirect` |

## RFC 8252 Native Redirect URIs

Mobile and desktop clients such as Immich use reverse-DNS custom URI schemes (`app.immich:///oauth-callback`). `idwick` validates these schemes strictly per RFC 8252 and requires PKCE `S256` on all public native clients.
