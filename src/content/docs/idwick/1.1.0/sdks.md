---
title: "SDKs & OIDC Clients"
description: "Official v1.1.0 SDKs for TypeScript (@idwick/sdk), Python/FastAPI (idwick), and Rust/Axum (idwick-sdk) with PAR, PAT, MCP, and AuthFlow."
section: "Authentication & Integrations"
order: 80
---

`idwick` exposes standard OpenID Connect 1.0 / OAuth 2.1 Discovery endpoints (`/.well-known/openid-configuration` and `/.well-known/oauth-authorization-server`) alongside thin official **`v1.1.0`** SDKs generated from its OpenAPI 3.1 schema. All `1.x` SDK releases follow strict SemVer and maintain wire compatibility with `v0.9.x` and `v1.0.x` servers.

For full headless API integration details (`SERVE_UI=false`), see [Headless API (`SERVE_UI=false`)](/idwick/1.1.0/headless-api).

:::tip[SemVer compatibility]
All `1.x` SDK releases follow strict SemVer and maintain wire compatibility with `v0.9.x`, `v1.0.x`, and `v1.1.x` servers.
:::

## SDK capabilities (v1.1.0)

- **Auto-discovery by `issuer`:** Fetches `/.well-known/oauth-authorization-server` (with fallback to `/.well-known/openid-configuration`) and caches JWKS with `ETag` / `Cache-Control`.
- **High-level `AuthFlow`:** `startLogin()` and `handleCallback()` handle PKCE `S256`, `state`/`nonce`, optional RFC 9126 PAR (`pushAuthorizationRequest`), and ID-token verification in a few lines.
- **RFC 9126 PAR helpers:** `pushAuthorizationRequest` / `buildAuthorizeUrlWithRequestUri` (and Python/Rust equivalents).
- **PAT introspection & `requireScopes`:** Recognizes `idw_pat_...` tokens via `/oauth/introspect` and enforces required scopes consistently across JWTs and PATs.
- **MCP Resource Server support:** Strict RFC 8707 `expectedResource` / `expected_resource` audience checks, RFC 9728 `buildProtectedResourceMetadata`, and `WWW-Authenticate` header builders.
- **Typed verification errors:** Distinct error classes/variants (`TokenExpiredError`, `InvalidSignatureError`, `AudienceMismatchError`, `InsufficientScopeError`).

## TypeScript (`@idwick/sdk@1.1.0`)

```bash
npm install @idwick/sdk@1.1.0
```

Includes Web Fetch, **Hono** (`honoAuthMiddleware`), and **Express** (`expressAuthMiddleware`) middleware plus `createBearerAuthGuard` / `verifyBearerRequest`:

```ts
import {
  AuthFlow,
  buildProtectedResourceMetadata,
  honoAuthMiddleware,
  requireScopes,
} from '@idwick/sdk';

// High-level OAuth 2.1 + PKCE + PAR login flow
const flow = new AuthFlow({
  issuer: 'https://auth.example.com',
  clientId: process.env.IDWICK_CLIENT_ID!,
  redirectUri: 'https://app.example.com/callback',
  usePar: true,
});
const { authorizationUrl, state, codeVerifier, nonce } = await flow.startLogin();

// Protect an MCP or API route in Hono with RFC 8707 expectedResource + PAT fallback
app.use(
  '/mcp/*',
  honoAuthMiddleware({
    issuer: 'https://auth.example.com',
    expectedResource: 'https://mcp.example.com',
    requiredScopes: ['mcp:read'],
  }),
);
```

## Python (`idwick==1.1.0` / `idwick[fastapi]`)

```bash
uv add "idwick[fastapi]==1.1.0"
```

See the complete runnable reference in [`examples/mcp-resource-server/`](https://github.com/NvcLab/idwick/tree/main/examples/mcp-resource-server):

```python
from fastapi import Depends, FastAPI
from idwick import build_protected_resource_metadata
from idwick.fastapi import IdwickAuth, IdwickUser

app = FastAPI()
auth = IdwickAuth(
    issuer="https://auth.example.com",
    expected_resource="https://mcp.example.com",
)

@app.get("/.well-known/oauth-protected-resource")
def protected_resource():
    return build_protected_resource_metadata(
        resource="https://mcp.example.com",
        authorization_servers=["https://auth.example.com"],
        scopes_supported=["mcp:read", "mcp:write"],
    )

@app.get("/mcp/tools")
async def list_tools(user: IdwickUser = Depends(auth.require_scopes("mcp:read"))):
    return {"sub": user.sub, "scopes": sorted(user.scopes)}
```

## Rust (`idwick-sdk@1.1.0`)

```toml title="Cargo.toml"
[dependencies]
idwick-sdk = { version = "1.1", features = ["axum"] }
```

Async `reqwest` + `jsonwebtoken` (`aws-lc-rs`) with `AuthFlow`, PAR, PAT helpers, MCP metadata builders, and optional `axum` feature (`IdwickClaims` extractor + `axum::require_auth`):

```rust
use idwick_sdk::{IdwickClient, IdwickClientConfig, require_claims_scopes};

let client = IdwickClient::from_issuer(IdwickClientConfig::new(
    "https://auth.example.com",
))?;

// Validates EdDSA/ES256/RS256 signature via cached JWKS + RFC 8707 expected_resource
let claims = client
    .verify_access_token_for_resource(&token, "https://mcp.example.com")
    .await?;
require_claims_scopes(&claims, &["mcp:read"])?;
```

## Generic OIDC 1.0 / OAuth 2.1 Clients

Any compliant OIDC 1.0 / OAuth 2.1 library (Auth.js / NextAuth, Passport, Spring Security, Go `coreos/go-oidc`) works out of the box using:

- **Discovery:** `https://auth.example.com/.well-known/openid-configuration` & `/.well-known/oauth-authorization-server`
- **PKCE:** `S256` mandatory; optional/enforced PAR (`POST /oauth/par`)
- **Signing:** `EdDSA` (default), `ES256`, `RS256`
- **Introspection:** `POST /oauth/introspect` (RFC 7662, `sid`-aware & PAT-aware)
