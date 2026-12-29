---
title: "SDKs & OIDC Clients"
description: "Integrate idwick with TypeScript, Python (FastAPI), Rust (Axum), or any standard OIDC 1.0 client."
section: "Authentication & Integrations"
order: 80
---

`idwick` exposes a standard OpenID Connect 1.0 / OAuth 2.1 Discovery endpoint at `/.well-known/openid-configuration` alongside thin official SDKs generated from its OpenAPI 3.1 schema.

## TypeScript (`@idwick/sdk`)

```ts
import { IdwickClient } from '@idwick/sdk';

const idwick = new IdwickClient({
  issuer: 'https://auth.example.com',
  clientId: process.env.IDWICK_CLIENT_ID!,
});

// Verify Ed25519 JWT access token + check live session revocation
const claims = await idwick.verifyAccessToken(bearerToken);
const introspection = await idwick.introspect(bearerToken);

if (!introspection.active) {
  throw new Error('Session revoked');
}
```

## Python (`idwick[fastapi]`)

```python
from fastapi import Depends, FastAPI
from idwick.fastapi import IdwickAuth, TokenClaims

app = FastAPI()
auth = IdwickAuth(
    issuer="https://auth.example.com",
    audience="my-api",
)

@app.get("/api/me")
async def read_profile(user: TokenClaims = Depends(auth.require_user)):
    return {"sub": user.sub, "sid": user.sid, "amr": user.amr}
```

## Rust (`idwick-sdk`)

```rust
use idwick_sdk::{IdwickValidator, ValidatorConfig};

let validator = IdwickValidator::new(ValidatorConfig {
    issuer: "https://auth.example.com".into(),
    audience: Some("my-api".into()),
    ..Default::default()
}).await?;

// Validates EdDSA/ES256/RS256 signature via cached JWKS
let claims = validator.verify_access_token(&token).await?;
```

## Generic OIDC 1.0 Clients

Any compliant OIDC 1.0 / OAuth 2.1 library (Auth.js / NextAuth, Passport, Spring Security, Go `coreos/go-oidc`) works out of the box using:

- **Discovery:** `https://auth.example.com/.well-known/openid-configuration`
- **PKCE:** `S256` mandatory
- **Signing:** `EdDSA` (default), `ES256`, `RS256`
- **Introspection:** `POST /oauth/introspect` (RFC 7662, `sid`-aware)
