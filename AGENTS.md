# AGENTS.md

This repo is a **Neo plugin**: a Nix flake that adds services to a Neo homeserver (github:madebydamo/neo). Neo imports every `neoPlugin.modules.*` under `modules/` into the host, once per copy of the plugin.

The plugin is one service, `platform`: a SvelteKit app (TypeScript, SQLite) in `src/`, packaged with Nix. What it does and how to set it up is in `README.md`.

## Before you change anything

1. Use the `neo-plugin` skill if you have it (Claude Code: `/plugin install neo --marketplace madebydamo/neo`; this repo's `.claude/settings.json` offers it).
2. Read the docs of the Neo revision this plugin pins, not GitHub `master`:

   ```bash
   NEO=$(nix flake archive --json 2>/dev/null | jq -r .inputs.neo.path)
   ```

   `$NEO/docs/PHILOSOPHY.md` (why), `$NEO/docs/PLUGIN-DEVELOPMENT.md` (how, with the checklist), `$NEO/docs/LIB.md` (every `lib.neo` helper), `$NEO/nix/services/*` (working examples).

## Layout

| Path | Role |
|------|------|
| `flake.nix` | Generated. Do not edit; change `modules/inputs.nix` and run `nix run .#write-flake` |
| `modules/imports.nix` | Imports `inputs.neo.flakeModules.plugin` |
| `modules/services/<svc>/option.nix` | Options under `neo.services.<name>`: what the operator sets in the web UI |
| `modules/services/<svc>/default.nix` | What runs (containers, units), inside `lib.mkIf cfg.enabled` |
| `modules/services/<svc>/swag.nix` | Only for a vhost with its own locations (`lib.neo.mkSubdomainProxyConf`); one container behind `<subdomain>.<domain>` is `mkReverseProxyOptions { proxyTo.app = name; }` |
| `modules/services/<svc>/skills.nix` | Skill for Neo's assistant via `lib.neo.mkServiceSkill` |
| `modules/services/<svc>/image.nix` | Sets the image this plugin builds as `neo.core.containerImages.${name}` |
| `modules/packages/` | The app (`_platform.nix`), the image (`_image.nix`), the flash script (`_flash.nix`), checks and the dev shell. Files with `_` are plain functions that the modules also use |
| `modules/services/<svc>/monitoring.nix` | Metrics endpoints, a Grafana dashboard and alert rules (`neo.monitoring.apps`, `lib.neo.grafana`) |

App code:

| Path | Role |
|------|------|
| `src/lib/server/config.ts` | Every environment variable. A new one also goes into `option.nix` and `default.nix` |
| `src/lib/server/providers/` | One adapter per provider: live, mock (sandbox) and "an admin does it" |
| `src/lib/server/agent.ts` | The API for members' servers. Contract: `docs/AGENT-API.md`; change it together with `heimcloud/club` |
| `src/lib/server/migrations.ts` | Database schema. Append a migration, never edit an old one |
| `src/lib/server/neo-telemetry.mjs` | Copied unchanged from Neo |
| `src/lib/i18n.ts`, `legal.ts`, `credits.ts` | Texts in German and English |
| `scripts/heimcloud-flash.sh` | Installs a customer's box with `neo bootstrap` |

## Rules

- Every file under `modules/` is auto-imported. Never `imports = [ ./sibling.nix ]`. `git add` new files: flakes ignore untracked ones.
- `name = plugin.name "<svc>"` for every service key, container, unit, appdata dir, subdomain, user and secret name. Titles get `${plugin.label}`.
- All state under `"${config.neo.core.volumes.appdata}/${name}"` (`mkAppdata`, directories in `neo.core.containerDirs.${name}`). Nothing in `/var/lib`.
- Secrets: `lib.neo.mkSecretOption`, passed only through `neo.core.secrets.containerEnv` / `.templates`. Never in `environment` or scripts.
- Containers on the service network `app-<name>` (the default for containers of `mkContainerDefinitions`, also with a link or host access) (each service its own network; another service only through its public URL or `lib.neo.docker.mkLink`), no published web ports. Health/API paths called without a login go in `auth.publicPaths`.
- Access: `ingress` / `auth.enabled` / `geo` (country and IP lists) / `sso` (`lib.neo.mkSsoOption`) follow the operator's Default access; fix them in `mkReverseProxyOptions { ingress; auth.enabled; }` only when the app must not follow. `mkServiceMeta { ownLogin = "<App> accounts"; }` when the app has its own logins. Ports outside SWAG need `neo.exposure.ports.<id>`.
- A default from another setting: `lib.neo.mkInheritedOption { from = "core.hostname"; default = …; }`.
- A self-built image: `nix2container` (module argument, Neo's pin; no own input, no `dockerTools`), set as `neo.core.containerImages.${name}` inside `mkIf` (Neo sets the container's `image`; `null` in `mkContainerDefinitions`). No loader unit (`modules/services/platform/image.nix`).
- Every unit in `mkContainerDefinitions { extraUnits; }` or `mkSystemdUnits`; post-start config with `lib.neo.mkSetupService`.
- Metrics, dashboards and alerts go in `neo.monitoring.apps.${name}`; dashboard queries filter with `lib.neo.grafana.appSelector name`, alert rules with `alertSelector name`; exporters only on with `config.neo.monitoring.collecting`. Standard telemetry (`$NEO/docs/APP-TELEMETRY.md`): JSON logs with `level`, the `neo_app_*` metrics from the copied `$NEO/templates/plugin/telemetry/` helper, dashboards from `lib.neo.grafana.app.*`, alerts from `lib.neo.monitoring.appAlerts`.
- Texts are for non-technical operators: `tagline`/`description` say what they get, technical facts go in `notes` or Nix comments.
- Options are API: operators have them in `settings.toml`. Add, do not rename.

## Rules for the app

- The sandbox (`mode = "dev"`) never calls a provider and never uses a live Stripe key.
- An order is paid only when a signed Stripe webhook says so, never because the browser came back.
- The admin area needs the header that `swag.nix` adds behind the login. Keep the check in `src/hooks.server.ts` on the matched route, not on the typed path.
- Amounts are integers in Rappen (`src/lib/money.ts`).
- Do not claim what others built. New software or a new provider goes into `src/lib/credits.ts` with its checked licence.
- npm packages are devDependencies: Vite bundles them, the image has only Node.

## Check

```bash
nix develop -c npm test && nix develop -c npm run check
nix fmt && nix flake check      # neo-plugin-instances: fails on names that skip plugin.name; also builds the image and starts the app
```

Then run it on a Neo VM or host: `$NEO/docs/PLUGIN-DEVELOPMENT.md` → Development loop and Verify on the host.
