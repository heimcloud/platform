# Agent API

A member's server talks to the platform through three HTTPS calls.
The client is [`heimcloud/club`](https://github.com/heimcloud/club), a Neo plugin. This file is the contract between the two.
The code is in `src/lib/server/agent.ts`; `tests/agent.test.ts` checks it.

All bodies are JSON. The server starts every call; the platform never connects to a member's server.

## 1. Enrol

The member creates a pairing token in their account (or an admin creates it on the order page).
A pairing token starts with `hc_pair_`, works once and is valid for 24 hours.

`POST /api/agent/enroll`

```json
{
  "pairing_token": "hc_pair_…",
  "hostname": "nas",
  "ssh_host_public_key": "ssh-ed25519 AAAA…",
  "neo_version": "26.11.20261201.abcdef0",
  "plugin_prefix": ""
}
```

`201`:

```json
{ "machine_id": "mach_…", "machine_token": "hc_machine_…", "member_slug": "mia", "mode": "prod" }
```

- `ssh_host_public_key` may be empty. Then the server gets no backup, because the backup account is opened with that key.
- `plugin_prefix` is the prefix of the club plugin. With the prefix `x` the webmail settings are under `services.x-mail`.
- If the same server enrols again (same host key, or same hostname when there is no key), it keeps its id, its VPN port and its backup. The old machine token stops working.
- Errors: `400` (a field is wrong), `401` (the pairing token is used, expired or unknown), `429` (more than 30 attempts in ten minutes from one address).

The platform stores only the SHA-256 hash of both tokens.

## 2. Read the configuration

`GET /api/agent/config` with `Authorization: Bearer <machine_token>`

```json
{
  "version": 1,
  "mode": "prod",
  "machine_id": "mach_…",
  "member_slug": "mia",
  "config_hash": "3f1c…",
  "services": {
    "vpn": {
      "enabled": true,
      "patches": [
        { "set": { "path": ["services", "vpn", "enabled"], "value": true, "secret": false } },
        { "set": { "path": ["services", "vpn", "wireguardPrivateKey"], "value": "…", "secret": true } }
      ],
      "secrets": ["services.vpn.wireguardPrivateKey"]
    },
    "mail": { "enabled": false, "reason": "off", "patches": [], "secrets": [] }
  }
}
```

- A patch has the format of `neo settings patch`, plus `secret`. The client removes `secret` before it calls Neo and keeps it to remove the setting later.
- `config_hash` changes only when a setting changes. It is also the `ETag`: a request with `If-None-Match` gets `304` when nothing changed.
- `legacy_patches` is for a Neo that does not know an option in `patches` yet. Today that is `services.rathole.servers` (several edges); the legacy form uses the first edge only.
- `401` means the member removed this server or enrolled it again.

### Services

| Key | Neo service | Notes |
|-----|-------------|-------|
| `streamproxy` | `rathole` | Only for the member's public server. One entry per edge under `servers` |
| `vpn` | `vpn` | Own WireGuard keys and own forwarded port for each server |
| `llm` | `hermes` | `llm.baseUrl` is `<site>/v1`, with the member's own key |
| `backup` | `backup` | Destination `heimcloud`, always `format = "encrypted"` |
| `domain` | `swag` | The member's primary domain. Only for the public server |
| `mail` | `mail` of the club plugin | SnappyMail for a mailbox at a mail provider. Only for the public server |
| `reporter` | `reporter` | Needs `heimcloud/reporter.neo` |

### Why a service is off

`reason` is one of:

| Value | Meaning |
|-------|---------|
| `off` | Not booked, or not set up on this platform |
| `provisioning` | Booked. The provider has not delivered yet, or an admin has a task open |
| `needs_domain` | The tunnel needs a domain first |
| `needs_mailbox` | The member has not chosen a mailbox address |
| `other_machine` | Runs on the member's public server, not on this one |

## 3. Report

`POST /api/agent/heartbeat` with the machine token

```json
{
  "config_hash": "3f1c…",
  "applied_hash": "3f1c…",
  "status": "ok",
  "neo_version": "26.11.20261201.abcdef0",
  "applied_services": ["vpn", "backup"],
  "last_error": null
}
```

`200`: `{ "ok": true, "config_hash": "3f1c…" }`. If this hash differs from the applied one, there is a new configuration.
`last_error` is shown to the member and to admins, at most 2000 characters. It must not contain secrets.

## AI proxy

`GET /v1/models` and `POST /v1/chat/completions` follow the OpenAI format, with `Authorization: Bearer <member's AI key>`.
Streaming works. The model names are `heimcloud-smart`, `heimcloud-fast` and `heimcloud-coder`.

When the monthly budget and the top-up are used up, the proxy answers `402` until the next month or the next top-up.
There is no bill afterwards.

## The sandbox

On the sandbox `mode` is `dev`. The settings have real names and realistic values, but the VPN keys, tunnel and backup account do not exist.
Do not apply a sandbox configuration to a server you need.
