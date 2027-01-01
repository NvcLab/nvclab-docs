---
title: "Windows Quickstart"
description: "Run idwick.exe natively on Windows for local OIDC testing with loopback-only 127.0.0.1 binding and automatic free-port selection."
section: "Getting Started"
order: 25
---

Run **idwick** natively on Windows (`x86_64`) without Docker Desktop, PostgreSQL, or Valkey. In `--dev` mode, `idwick.exe` binds strictly to `127.0.0.1`, automatically chooses a free local port if `8080` is occupied or reserved by Hyper-V/WSL, and seeds a ready-to-use public PKCE OIDC client (`dev-client`).

## 1. Download and verify `idwick.exe`

Download the Windows archive and `SHA256SUMS.txt` from [GitHub Releases](https://github.com/NvcLab/idwick/releases/latest):

```powershell
$tag = "v1.1.0" # or latest release tag
$zip = "idwick-$tag-x86_64-pc-windows-msvc.zip"

Invoke-WebRequest "https://github.com/NvcLab/idwick/releases/download/$tag/$zip" -OutFile $zip
Invoke-WebRequest "https://github.com/NvcLab/idwick/releases/download/$tag/SHA256SUMS.txt" -OutFile SHA256SUMS.txt

# Verify SHA-256 checksum
$expected = (Select-String -Path SHA256SUMS.txt -Pattern $zip).Line.Split()[0].ToLower()
$actual = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
if ($actual -ne $expected) { throw "Checksum mismatch! Expected $expected, got $actual" }
Write-Host "Checksum OK: $actual"

# Extract binary
Expand-Archive -Path $zip -DestinationPath .\idwick -Force
cd .\idwick\idwick-$tag-x86_64-pc-windows-msvc
.\idwick.exe --version
```

Optional build provenance verification (requires GitHub CLI):

```powershell
gh attestation verify $zip --repo NvcLab/idwick
```

## 2. Start local loopback sandbox (`--dev`)

```powershell
.\idwick.exe serve --dev
```

What `--dev` does automatically:

- **Loopback-only binding:** binds strictly to `127.0.0.1` so the sandbox is unreachable from your LAN or external network (refuses non-loopback hosts or `https://` issuers unless `--allow-unsafe-dev-bind` is explicitly passed).
- **Automatic free-port selection:** tries `8080` first; if `8080` is occupied or reserved by Windows Hyper-V/WSL, probes `8081`, `8088`, `8480`, `8888`, `9080`, then falls back to an OS-assigned free port (`127.0.0.1:0`).
- **Auto-aligned OIDC issuer & client:** rewrites `oidc.issuer` (`http://127.0.0.1:<port>`), discovery endpoints, and `dev-client` redirect URIs to match the bound port.
- **Zero external dependencies:** uses in-memory storage, in-memory cache, ephemeral KEK, and a mock login provider at `POST /api/v1/auth/dev/login`.

Override the port explicitly when needed:

```powershell
# Use a specific local port
.\idwick.exe serve --dev --port 8095

# Always pick an available free port automatically
.\idwick.exe serve --dev --port 0
```

Verify OIDC discovery from a second PowerShell window:

```powershell
Invoke-RestMethod http://127.0.0.1:8080/.well-known/openid-configuration | Select-Object issuer, authorization_endpoint, token_endpoint, jwks_uri
```

## 3. Connect your local app or SDK

- **Issuer / Base URL:** `http://127.0.0.1:<port>`
- **Discovery URL:** `http://127.0.0.1:<port>/.well-known/openid-configuration`
- **Pre-seeded Client ID:** `dev-client` (public PKCE `S256` client, no secret)
- **Pre-registered Redirect URIs:** `http://127.0.0.1:3000/callback`, `http://localhost:3000/callback`, `http://127.0.0.1:<port>/callback`, `http://localhost:<port>/callback`

```ts
// TypeScript (@idwick/sdk)
import { createIdwickClient } from "@idwick/sdk";
const idwick = createIdwickClient({ baseUrl: "http://127.0.0.1:8080" });
const discovery = await idwick.getOpenIdConfiguration();
```

```python
# Python (idwick[fastapi])
from idwick.fastapi import IdwickAuth
auth = IdwickAuth(issuer="http://127.0.0.1:8080", audience="dev-client")
```

```rust
// Rust (idwick-sdk)
use idwick_sdk::IdwickClient;
let client = IdwickClient::new("http://127.0.0.1:8080")?;
let discovery = client.openid_configuration().await?;
```

## 4. Persistent local SQLite setup (`init` & `doctor`)

```powershell
.\idwick.exe init --non-interactive --backend sqlite --issuer http://127.0.0.1:8080

Get-Content .env | ForEach-Object {
  if ($_ -match '^([^#=]+)=(.*)$') { [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process') }
}

.\idwick.exe doctor
.\idwick.exe serve --host 127.0.0.1 --port 8080
```

> Never use `--dev` in production. For production server deployments, see [Production Hardening](/idwick/1.1.0/production-hardening) and [Operations](/idwick/1.1.0/operations).
