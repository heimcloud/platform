# What Neo's assistant needs to operate the site.
{...}: {
  neoPlugin.modules.platform-skills = {
    config,
    lib,
    plugin,
    ...
  }: let
    name = plugin.name "platform";
    cfg = config.neo.services.${name};
  in {
    config.neo.services.${name}.skill.conf = lib.neo.mkServiceSkill {
      service = name;
      inherit config;
      description = "Heimcloud website, shop, member area and admin";
      tags = ["neo" "heimcloud" "shop"];
      title = "Neo · Heimcloud Platform${plugin.label}";
      body = ''
        ## When to Use
        Questions about the Heimcloud site: shop, payments, sign-in links, members' services, the agent API for members' servers, receipts and the finance report.

        ## Architecture notes
        - One container `${name}` (image built by the plugin, port ${toString cfg.port}) on the network `app-${name}`, read-only, running as Neo's app user
        - `/data` is `${cfg.appdata}`: `platform.sqlite` (plus `-wal` and `-shm`), `receipts/<year>/`
        - Mode: `services.${name}.mode` (`prod` = live, `dev` = sandbox). The sandbox simulates every provider and ignores live Stripe keys
        - Public: everything except `/admin` and `/api/admin`. Those two need the login page (tinyauth); SWAG then adds a header the app checks
        - Programs call `/api/stripe/webhook` (Stripe signature), `/api/agent/*` (machine token) and `/v1/*` (member's AI key)

        ## Procedures
        1. Health: `docker-${name}` is active and `GET /healthz` returns 200
        2. Logs are JSON lines: `journalctl -u docker-${name} -o cat | jq 'select(.level=="error")'`
        3. An order stays unpaid: check in Stripe that the webhook points to `<siteUrl>/api/stripe/webhook`, and that `stripeWebhookSecret` belongs to it. Failed events are logged as `webhook failed`; Stripe sends them again
        4. No sign-in mails: check `smtp.host`, `smtp.user` and the password. The log has the reason
        5. A member's service does not start: look at Jobs in the admin area. "Action" means a provider has no API or no key, and an admin must enter the result there

        ## Pitfalls
        - Never change `sessionSecret`: stored VPN and AI keys become unreadable and everyone is signed out
        - Never edit the database while the container runs. Copy it with `sqlite3 platform.sqlite ".backup out.sqlite"`
        - Orders, addresses and receipts are personal data. Do not paste them into chats or logs
        - `/admin` answers 403 when tinyauth is off. That is on purpose
        - `/admin` works on the app's own address only, not on a custom domain

        ## Verification
        - `GET /healthz` returns 200 without a login
        - `GET /admin` without a login leads to the login page
        - `POST /api/stripe/webhook` without a signature returns 400
      '';
    };
  };
}
