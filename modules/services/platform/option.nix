# Settings of the Heimcloud site. The app reads them as environment variables
# (default.nix); every provider without a key falls back to "an admin does it".
{...}: {
  neoPlugin.modules.platform-option = {
    config,
    lib,
    plugin,
    ...
  }:
    with lib;
    with {inherit (lib.neo) mkOption mkEnableOption mkSecretOption;}; let
      name = plugin.name "platform";
      cfg = config.neo.services.${name};
      inherit (lib.neo.ui) mkUi mkGroup groups icons;

      group = id: label: description: icon: rank: mkGroup {inherit id label description icon rank;};
      payments = group "payments" "Payments" "Stripe takes cards and TWINT and tells the site when an order is paid." icons.key 20;
      email = group "email" "Email" "The mail server that sends sign-in links, order mails and reminders." icons.mail 30;
      ai = group "ai" "AI proxy" "The AI provider behind the members' AI plan." icons.sparkles 40;
      domains = group "domains" "Domains" "The Hosttech reseller account for domain orders and DNS." icons.globe 50;
      calendar = group "calendar" "Workshop calendar" "The CalDAV calendar that shows when there is time to build servers." icons.wrench 60;
      providers = group "providers" "Tunnel, VPN, backup and mail" "Where the members' services come from." icons.shield 70;
      verein = group "verein" "Association" "Who runs the shop. Shown on receipts, in the legal notice and in the finance report." icons.folder 80;

      str = default: rank: label: description:
        mkOption {
          type = types.str;
          inherit default rank description;
          ui = mkUi {inherit label;};
        };
      secret = rank: label: description:
        mkSecretOption {
          type = types.nullOr types.str;
          default = null;
          inherit rank description;
          ui = mkUi {inherit label;};
        };
      section = group: rank: label: description: options:
        mkOption {
          type = types.submodule {inherit options;};
          default = {};
          inherit rank description;
          ui = mkUi {inherit group label;};
        };
      inGroup = group: option: option // {ui = option.ui // {inherit group;};};
    in {
      options.neo.services.${name} = mkOption {
        type = types.submodule {
          options =
            {
              enabled = mkEnableOption "the Heimcloud website, shop and member area${plugin.label}" {rank = 0;};
              port = mkOption {
                type = types.port;
                internal = true;
                default = 3000;
                description = "Port the site listens on inside its Docker network";
              };
              mode = mkOption {
                type = types.enum ["prod" "dev"];
                default = "prod";
                rank = 10;
                description = "Live takes real payments and works with the real providers. Sandbox shows a banner, accepts only Stripe test keys and simulates every provider, so nothing is ever bought.";
                ui = mkUi {
                  label = "Environment mode";
                  choiceLabels = {
                    prod = "Live";
                    dev = "Sandbox";
                  };
                  summary = true;
                };
              };
              siteUrl = lib.neo.mkInheritedOption {
                type = types.str;
                from = "services.${name}.subdomain";
                fromLabel = "Subdomain";
                default = let
                  url = lib.neo.publicUrl config cfg;
                in
                  if url == null
                  then "http://localhost:3000"
                  else url;
                rank = 11;
                description = "The web address visitors use, e.g. https://heimcloud.site. Links in emails, the return from Stripe and the members' servers use it. To use a domain of its own, also list it under Custom domains.";
                ui = mkUi {label = "Web address";};
              };
              sessionSecret = mkSecretOption {
                type = types.nullOr types.str;
                default = null;
                rank = 12;
                # Also seals stored keys (VPN, AI) in the database, and its hash opens the admin area.
                description = "Protects sign-ins and the keys stored for members. Generate it once and keep it: with a new value everyone has to sign in again and stored VPN keys cannot be read any more.";
                helper = lib.neo.helpers.randomToken;
                ui = mkUi {label = "Session secret";};
              };
              admin = section null 13 "Admin area" "Who can open the admin area." {
                auth = mkOption {
                  type = types.bool;
                  default = true;
                  rank = 0;
                  description = "Ask for the login page account of this server before /admin opens. Shop visitors and members never see that login. Turning this off opens orders, member data and finances to everyone who can reach the site.";
                  ui = mkUi {label = "Admin needs the login page";};
                };
              };

              stripeSecretKey = inGroup payments (secret 20 "Stripe secret key" "From dashboard.stripe.com → Developers → API keys. Starts with sk_live_ or rk_live_; for the sandbox with sk_test_. The sandbox ignores a live key. Without a key the shop shows its prices but takes no orders.");
              stripePublishableKey = inGroup payments (str "" 21 "Stripe publishable key" "From the same page. Starts with pk_live_ or pk_test_.");
              stripeWebhookSecret = inGroup payments (secret 22 "Stripe webhook secret" "Starts with whsec_. Create a webhook in Stripe for <web address>/api/stripe/webhook and copy its signing secret. Without it no order is ever marked as paid.");

              smtp = section email 30 "Mail server" "Without a mail server members cannot receive their sign-in link." {
                host = str "" 0 "Server" "For example smtp.example.com.";
                port = mkOption {
                  type = types.port;
                  default = 587;
                  rank = 10;
                  description = "587 for STARTTLS, 465 for TLS.";
                  ui = mkUi {label = "Port";};
                };
                user = str "" 20 "User name" "Login of the mailbox that sends.";
                password = secret 30 "Password" "Password of that mailbox.";
                from = str "Heimcloud <hallo@heimcloud.site>" 40 "Sender" "Name and address people see as the sender.";
              };

              llm = section ai 40 "AI provider" "Members reach it through the site with their own key; they never see this one." {
                upstreamUrl = str "https://openrouter.ai/api/v1" 0 "Provider address" "An OpenAI-compatible address. OpenRouter also reports what each request costs.";
                apiKey = secret 10 "API key" "Key of the provider. Without it the AI plan answers with an error.";
                defaultModel = str "heimcloud-smart" 20 "Default model" "The model members' assistants use: heimcloud-smart, heimcloud-fast or heimcloud-coder.";
                monthlyBudgetChf = mkOption {
                  type = types.numbers.positive;
                  default = 3.80;
                  rank = 30;
                  description = "What one member's use may cost at the provider per month, in CHF. After that the proxy stops until the next month or a top-up.";
                  ui = mkUi {label = "Budget per member and month (CHF)";};
                };
                usdChf = mkOption {
                  type = types.numbers.positive;
                  default = 0.90;
                  rank = 40;
                  description = "The provider bills in US dollars. This is how many CHF one dollar costs; a slightly high value is the safe side.";
                  ui = mkUi {
                    label = "CHF per US dollar";
                    group = groups.advanced;
                  };
                };
              };

              hosttech = section domains 50 "Hosttech" "Without these keys each domain order becomes a task for an admin." {
                apiUrl = str "https://ns1.hosttech.eu/public/api?wsdl" 0 "Reseller API address" "Address of the interface that registers domains.";
                dnsApiToken = secret 10 "DNS API token" "From the Hosttech DNS console. Used to point a member's domain to their server.";
                resellerUser = str "" 20 "Reseller user name" "Login of the reseller account.";
                resellerPassword = secret 30 "Reseller password" "Password of the reseller account.";
              };

              rustical = section calendar 60 "Calendar server" "Without it the site offers build dates from the opening hours only." {
                url = str "" 0 "Address" "CalDAV address, e.g. https://rustical.example.com.";
                username = str "" 10 "User name" "Calendar account.";
                password = secret 20 "App password" "An app token from the calendar server.";
                personalCalendar = str "personal" 30 "Personal calendar" "Only read, to find busy times. Its entries are never shown to customers.";
                jobsCalendar = str "heimcloud" 40 "Build calendar" "Builds and repairs are written here.";
              };

              edgeServers = mkOption {
                type = types.str;
                default = ''[{"id":"neohq","host":"151.241.217.226","ipv4":"151.241.217.226","port":2223}]'';
                rank = 70;
                description = "The servers with a public address that members' tunnels connect to, as a JSON list. A member's server connects to all of them.";
                ui = mkUi {
                  label = "Edge servers";
                  group = providers;
                };
              };
              edgeWebhook = section providers 71 "Edge activation" "Called when a member's tunnel is added or removed. Without it an admin adds the tunnel to the edge servers by hand." {
                url = str "" 0 "Address" "HTTPS address that receives the change.";
                token = secret 10 "Token" "Sent along so the edge knows the call is genuine.";
              };
              airvpn = section providers 72 "AirVPN" "An admin buys each member's VPN account at airvpn.org; this is where members' servers connect." {
                servers = str "switzerland" 0 "Servers for new configurations" "Server, country or continent as the AirVPN config generator names it.";
                countries = str "Switzerland" 10 "Country in the server settings" "Country name written to the member's Neo.";
              };
              backupStoreUrl = inGroup providers (str "" 73 "Backup store address" "Address of a Neo backup store for members' backups. Empty: rsync.net is used and an admin creates each account.");
              rsyncnetHost = inGroup providers (str "" 74 "rsync.net host" "Host name of the rsync.net account, e.g. zh1234.rsync.net.");
              migadu = section providers 75 "Migadu" "Mailboxes for members' domains. Without it an admin creates each mailbox." {
                user = str "" 0 "User name" "Email address of the Migadu admin.";
                apiKey = secret 10 "API key" "From admin.migadu.com → My account → API keys.";
              };
              reporter = section providers 76 "Problem reports" "Where members' servers report problems when the member allows it." {
                endpoint = str "https://ops.heimcloud.site/api/incidents" 0 "Address" "Address that receives the reports.";
                token = secret 10 "Token" "Given to members' servers. Without it they report nothing.";
              };

              verein = section verein 80 "Association" "Name and contact of the association." {
                name = str "Heimcloud Verein" 0 "Name" "Full name of the association.";
                address = mkOption {
                  type = types.lines;
                  default = "";
                  rank = 10;
                  description = "Postal address, one line per row. Swiss law asks online shops to show it. Mail-in devices are sent here.";
                  ui = mkUi {label = "Postal address";};
                };
                email = str "hallo@heimcloud.site" 20 "Contact email" "Shown on the site and in mails.";
              };
            }
            // lib.neo.mkReverseProxyOptions {
              subdomain = name;
              # The shop is public; swag.nix puts only the admin area behind the login page.
              auth = {
                enabled = false;
                # If someone turns the login on for the whole site, programs still get through.
                publicPaths = ["^/healthz$" "^/api/stripe/webhook$" "^/api/agent/" "^/v1/"];
              };
            }
            # null: the image is built by this plugin (image.nix).
            // lib.neo.mkContainerDefinitions {
              ${name} = null;
            }
            // lib.neo.mkAppdata "${config.neo.core.volumes.appdata}/${name}"
            // lib.neo.mkServiceMeta {
              category = "Utilities";
              icon = ./icon.svg;
              tagline = "The Heimcloud website, shop and member area${plugin.label}";
              description = ''
                People read about Neo and the association, order a server kit, or send in their own computer for installation.
                Members sign in with an email link, see their orders and services, and connect their server with a pairing code.
                Admins handle orders, builds, receipts and the yearly finance report at /admin.
              '';
              notes = ''
                One container with a SQLite database; database and receipts are in appdata/${name}.
                Only /admin and /api/admin ask for the login page account. Open the admin area on this app's own address, not on a custom domain: the login page works only there.
                Turn on tinyauth, or the admin area stays closed.
                To run a sandbox next to the live site, add the plugin a second time with the prefix "dev" and set its mode to Sandbox.
                Built with SvelteKit, Svelte, Stripe's library, prom-client and Nodemailer. The site lists all projects and providers it relies on under /credits.
              '';
              ownLogin = "Heimcloud accounts";
              # The site forbids other pages to embed it, so nobody can overlay the checkout.
              iframeCompatible = false;
              githubUrl = "https://github.com/heimcloud/platform";
              license = {
                spdx = "MIT";
                url = "https://github.com/heimcloud/platform/blob/main/LICENSE";
              };
            }
            // lib.neo.mkSkillOptions {};
        };
        default = {};
        description = "Heimcloud website, shop and member area";
      };
    };
}
