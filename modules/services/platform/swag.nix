# The vhost. Everything is public except the admin area, which is behind the
# login page (tinyauth).
#
# Behind the login SWAG adds a header with a value only SWAG and the app know
# (the hash of the session secret). The app refuses every admin request without
# it, so a gap in this file, or a login page that is off, closes the admin area
# instead of opening it.
{...}: {
  neoPlugin.modules.platform-swag = {
    config,
    lib,
    plugin,
    ...
  }: let
    name = plugin.name "platform";
    cfg = config.neo.services.${name};
    gated = cfg.admin.auth && config.neo.services.tinyauth.enabled && lib.neo.isSet cfg.sessionSecret;
    # The login helpers read auth.enabled; the admin area has its own switch.
    adminCfg = cfg // {auth = cfg.auth // {enabled = cfg.admin.auth;};};
    pass = lib.neo.secrets.swagSnippet config "${name}-admin" ''
      proxy_set_header X-Platform-Admin "${lib.neo.secrets.sha256 cfg.sessionSecret}";
    '';
    upstream = extra:
      lib.neo.swagUpstream {
        app = name;
        inherit (cfg) port;
        inherit extra;
      };
  in {
    config = lib.mkMerge [
      {
        neo.services.${name}.proxyConf = lib.mkDefault (lib.neo.mkSubdomainProxyConf {
          inherit config cfg;
          upstream = name;
          inherit (cfg) port;
          # Photos of receipts and of RMA parcels.
          maxBodySize = "12M";
          extraLocations =
            # With "Require login" on for the whole site this is already there.
            lib.optionalString (!cfg.auth.enabled) (lib.neo.authLocations config adminCfg)
            + ''

              location ~ ^/(admin|api/admin)(/|$) {
                ${upstream (lib.optionalString gated "${pass.include}\n")}
                ${lib.neo.authBlock config adminCfg}
              }

              # AI answers arrive word by word. The header also reaches the extra
              # hop a custom domain takes through SWAG.
              location ^~ /v1/ {
                ${upstream ''
                proxy_buffering off;
                proxy_pass_header X-Accel-Buffering;
              ''}
                ${lib.neo.authBlock config cfg}
              }
            '';
        });
      }
      (lib.mkIf (cfg.enabled && gated) {
        neo.core.secrets.templates = pass.templates;
      })
    ];
  };
}
