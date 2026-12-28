# One container on its own network app-<name>; SWAG reaches it as
# http://<name>:3000. The database, receipts and nothing else live in /data.
{...}: {
  neoPlugin.modules.platform = {
    config,
    lib,
    plugin,
    ...
  }: let
    name = plugin.name "platform";
    cfg = config.neo.services.${name};
    inherit (config.neo.core) uid gid;
    ownUrl = lib.neo.publicUrl config cfg;
  in {
    config = lib.mkIf cfg.enabled {
      assertions = lib.neo.requireSecrets name cfg [
        {
          name = "sessionSecret";
          minLength = 32;
        }
      ];

      neo.core.containerDirs.${name} = [
        # Orders, addresses and receipts: only the app user reads them.
        {
          dirPath = cfg.appdata;
          mode = "0700";
        }
      ];

      neo.core.secrets.containerEnv.${name} = {
        SESSION_SECRET = cfg.sessionSecret;
        STRIPE_SECRET_KEY = cfg.stripeSecretKey;
        STRIPE_WEBHOOK_SECRET = cfg.stripeWebhookSecret;
        SMTP_PASSWORD = cfg.smtp.password;
        LLM_UPSTREAM_API_KEY = cfg.llm.apiKey;
        HOSTTECH_DNS_API_TOKEN = cfg.hosttech.dnsApiToken;
        HOSTTECH_RESELLER_PASSWORD = cfg.hosttech.resellerPassword;
        RUSTICAL_PASSWORD = cfg.rustical.password;
        EDGE_WEBHOOK_TOKEN = cfg.edgeWebhook.token;
        MIGADU_API_KEY = cfg.migadu.apiKey;
        REPORTER_TOKEN = cfg.reporter.token;
      };

      virtualisation.oci-containers.containers.${name} = {
        user = "${toString uid}:${toString gid}";
        volumes = ["${cfg.appdata}:/data"];
        environment = {
          PORT = toString cfg.port;
          HOST = "0.0.0.0";
          ORIGIN = cfg.siteUrl;
          BODY_SIZE_LIMIT = "12M";
          TZ = config.neo.core.timeZone;

          PLATFORM_MODE = cfg.mode;
          PLATFORM_DB_PATH = "/data/platform.sqlite";
          SITE_URL = cfg.siteUrl;
          # Form posts are accepted from these addresses only. The admin area is
          # used on the app's own address, visitors come through the custom domains.
          TRUSTED_ORIGINS = lib.concatStringsSep "," (lib.optional (ownUrl != null) ownUrl ++ map (d: "https://${d}") cfg.customDomains);
          ADMIN_AUTH = lib.boolToString cfg.admin.auth;

          STRIPE_PUBLISHABLE_KEY = cfg.stripePublishableKey;
          SMTP_HOST = cfg.smtp.host;
          SMTP_PORT = toString cfg.smtp.port;
          SMTP_USER = cfg.smtp.user;
          SMTP_FROM = cfg.smtp.from;
          LLM_UPSTREAM_URL = cfg.llm.upstreamUrl;
          LLM_DEFAULT_MODEL = cfg.llm.defaultModel;
          LLM_MONTHLY_BUDGET_CHF = toString cfg.llm.monthlyBudgetChf;
          LLM_USD_CHF = toString cfg.llm.usdChf;
          HOSTTECH_API_URL = cfg.hosttech.apiUrl;
          HOSTTECH_RESELLER_USER = cfg.hosttech.resellerUser;
          RUSTICAL_URL = cfg.rustical.url;
          RUSTICAL_USERNAME = cfg.rustical.username;
          RUSTICAL_PERSONAL_CALENDAR = cfg.rustical.personalCalendar;
          RUSTICAL_JOBS_CALENDAR = cfg.rustical.jobsCalendar;
          EDGE_SERVERS_JSON = cfg.edgeServers;
          EDGE_WEBHOOK_URL = cfg.edgeWebhook.url;
          AIRVPN_SERVERS = cfg.airvpn.servers;
          AIRVPN_COUNTRIES = cfg.airvpn.countries;
          BACKUP_STORE_URL = cfg.backupStoreUrl;
          RSYNCNET_HOST = cfg.rsyncnetHost;
          MIGADU_USER = cfg.migadu.user;
          REPORTER_ENDPOINT = cfg.reporter.endpoint;
          VEREIN_NAME = cfg.verein.name;
          # The app turns "\n" back into line breaks.
          VEREIN_ADDRESS = lib.replaceStrings ["\n"] ["\\n"] (lib.removeSuffix "\n" cfg.verein.address);
          VEREIN_EMAIL = cfg.verein.email;
        };
        # The image is read-only for the app; uploads pass through /tmp.
        extraOptions = ["--read-only" "--tmpfs=/tmp" "--cap-drop=ALL" "--security-opt=no-new-privileges"];
      };
    };
  };
}
