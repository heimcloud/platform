# Heimcloud Platform

The website, shop, member area and admin of the Heimcloud Verein, a Swiss association that helps people run their own [Neo](https://github.com/madebydamo/neo) homeserver.
This repo is a Neo plugin: add it to a Neo server and the site runs there.

| Area | What it does |
|------|--------------|
| Site | Explains Neo and the association, sells a server kit and the installation of Neo on a computer people send in |
| Checkout | Stripe: cards, TWINT, subscriptions. Orders are marked as paid by a signed webhook |
| Member area | Sign-in by email link. Orders, services, servers, domains, AI key |
| Agent API | Gives a member's server its settings, for [`heimcloud/club`](https://github.com/heimcloud/club). See [docs/AGENT-API.md](docs/AGENT-API.md) |
| AI proxy | OpenAI format, one key and one budget per member |
| Admin | Orders, workshop calendar, open tasks, receipts, books and the yearly finance report |

It is one SvelteKit app with one SQLite file.

## Run it on Neo

In the web UI open **Settings → System → Plugins** and add `github:heimcloud/platform`. Or in `settings.toml`:

```toml
[core.plugins.platform]
url = "github:heimcloud/platform"

[services.platform]
enabled = true
siteUrl = "https://heimcloud.site"
customDomains = ["heimcloud.site", "www.heimcloud.site", "shop.heimcloud.site"]
sessionSecret = "…"            # openssl rand -hex 32; never change it
stripeSecretKey = "sk_live_…"
stripeWebhookSecret = "whsec_…"

[services.platform.smtp]
host = "smtp.example.com"
user = "hallo@heimcloud.site"
password = "…"

[services.platform.verein]
address = """
Street 1
8000 Zürich"""
```

- **The admin area** is at `https://platform.<your domain>/admin`, behind Neo's login page (tinyauth). It works on this address only, not on a custom domain. When tinyauth is off, the admin area stays closed.
- **Postal address:** Swiss law asks online shops to show one. Set it before you take orders.
- **Everything else** has a default or can wait. Each provider without a key turns into a task for an admin.

### A sandbox next to it

Add the plugin a second time with a prefix. It gets its own container, database and address.

```toml
[core.plugins.platform-dev]
url = "github:heimcloud/platform"
prefix = "dev"

[services.dev-platform]
enabled = true
mode = "dev"
subdomain = "dev"
sessionSecret = "…"
stripeSecretKey = "sk_test_…"
stripeWebhookSecret = "whsec_…"
```

The sandbox shows a banner, ignores live Stripe keys and simulates every provider. Nothing is bought.
`/admin/dev` creates test members, servers and payments, also without a Stripe key.

### Stripe

1. Turn on cards and TWINT under *Settings → Payment methods*.
2. Create a webhook for `<siteUrl>/api/stripe/webhook` with these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `charge.refunded`.
3. Copy the signing secret into `stripeWebhookSecret`.

The site creates products and prices during checkout. There is nothing to set up in the Stripe catalogue.

## What an admin does by hand

Not every provider can be automated:

| Provider | Automatic | By hand |
|----------|-----------|---------|
| Stripe | Payments, subscriptions, books | Refunds (in Stripe; the books follow) |
| OpenRouter | Everything | – |
| Hosttech | DNS. Domain orders use the reseller interface, which has not been tested with a real account | Domain orders when it fails or has no login |
| AirVPN | Configuration files | Accounts, devices and ports: AirVPN has no interface for them. Its terms (4.3) forbid resale without written permission. Get that first |
| rsync.net | – | Accounts, from 800 GB. A Neo backup store works without this |
| Migadu | Mailboxes | – |
| Edge servers | With `edgeWebhook` | Otherwise the tunnel entry on each edge |

## Install a customer's box

```bash
nix run github:heimcloud/platform#heimcloud-flash -- --order HC-26-ABC234
```

The script checks the hardware, runs Neo's own `neo bootstrap`, links the box to the member and tests it.
Start the box from a NixOS installer first, and create the pairing token on the order page.
Before you ship it, run the script again with `--hand-over`. It repeats the tests and removes your SSH key from the box, because every key on the box can also open its backups.

## Development

```bash
nix develop
npm ci
npm run dev        # sandbox on http://localhost:5173, admin open
npm test
npm run check
nix fmt && nix flake check   # also builds the image and runs the tests
```

After a change to `package-lock.json`, update `npmDepsHash` in `modules/packages/_platform.nix`:
`nix run nixpkgs#prefetch-npm-deps -- package-lock.json`.

Rules for changes are in [AGENTS.md](AGENTS.md).

## Credits

Heimcloud builds on the work of others. The most important ones are
[Neo](https://github.com/madebydamo/neo) by madebydamo, [NixOS](https://nixos.org), [SvelteKit](https://svelte.dev), [SQLite](https://sqlite.org), [Rathole](https://github.com/rathole-org/rathole), [SWAG](https://github.com/linuxserver/docker-swag) and [Tinyauth](https://github.com/tinyauthapp/tinyauth).
The site lists all projects and providers with their licences at `/credits` (`src/lib/credits.ts`).

## License

[MIT](LICENSE)
