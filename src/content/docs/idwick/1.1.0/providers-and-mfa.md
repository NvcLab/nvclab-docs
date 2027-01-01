---
title: "Providers, Passkeys & 2FA"
description: "Configure OAuth/OIDC providers, Telegram Mini App auth, WebAuthn Passkeys, Magic Links, Argon2id passwords, and AAL2 step-up MFA."
section: "Authentication & Integrations"
order: 60
---

Every authentication factor in `idwick` is modular and disabled until configured.

:::note[No silent account merging]
External identities bind strictly on `(provider, provider_user_id)` and never auto-merge on matching email addresses. Linking an additional provider requires an authenticated session in `/profile`.
:::

## External OAuth2 & OIDC providers

- **Built-in providers:** Google, GitHub, Discord, Apple, and arbitrary **Custom OIDC** identity providers.
- **Identity binding:** Matched strictly on `(provider, provider_user_id)` with cached upstream Discovery/JWKS and bounded HTTP timeouts (`connect: 3s`, `request: 10s`).

## Multi-bot Telegram authentication

- **Telegram Mini App:** `POST /internal/auth/telegram-miniapp` validates `initData` with constant-time HMAC-SHA256 and `auth_date` freshness against per-bot KEK-encrypted tokens.
- **Telegram Login Widget, Telegram OIDC, and Telegram OTP:** Supported alongside multi-bot registration in `/admin`.

## Passkeys (WebAuthn / FIDO2)

- Register platform passkeys (Touch ID, Face ID, Windows Hello) and hardware security keys (YubiKey) in `/profile` via `webauthn-rs`.
- Supports passwordless **Conditional UI** (discoverable credentials) and WebAuthn as a second factor.

## Email, Magic Links, OTP & optional passwords

- **SMTP delivery:** Configured via environment variables or Admin UI (SMTP password encrypted at rest with `kek_version`).
- **Passwordless email:** Magic Links and Email OTP out of the box.
- **Optional passwords:** Disabled by default; uses `Argon2id` + Have I Been Pwned k-Anonymity breach checking when enabled.
- **Anti-abuse:** Optional Cloudflare Turnstile, hCaptcha, built-in SHA-256 Proof-of-Work, and disposable email domain blocking.

## Two-Factor Authentication & Step-Up (`AAL2`)

- **Factors:** TOTP (seeds encrypted with `kek_version`), Email OTP, WebAuthn second factor, and single-use backup codes.
- **OIDC Step-Up:** Honors `acr_values` (`urn:idwick:aal:1` / `urn:idwick:aal:2`) and `max_age`, rotates `session_hash` on elevation, and propagates `amr` and `acr` claims in issued tokens.
