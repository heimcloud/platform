# Metrics, dashboard and alerts (neo.monitoring). The app exports the standard
# neo_app_* metrics and heimcloud_jobs_waiting.
{...}: {
  neoPlugin.modules.platform-monitoring = {
    config,
    lib,
    plugin,
    ...
  }: let
    name = plugin.name "platform";
    cfg = config.neo.services.${name};
    label = "Heimcloud Platform${plugin.label}";
  in {
    config = lib.mkIf cfg.enabled {
      virtualisation.oci-containers.containers.${name}.environment =
        lib.mkIf config.neo.monitoring.collecting {NEO_METRICS_PORT = "9464";};

      neo.monitoring.apps.${name} = {
        metrics.main = {
          container = name;
          port = 9464;
        };
        uptimePath = "/healthz";

        dashboards.overview = {
          title = label;
          description = "Orders, sign-ins, AI use, background jobs and errors of the Heimcloud site.";
          time = "now-7d";
          panels = with lib.neo.grafana;
            [
              (runningStat {
                service = name;
                description = "The site answers.";
              })
              (stat {
                title = "Jobs for an admin";
                w = 4;
                h = 4;
                description = "Jobs that wait for a person or have failed. See Jobs in the admin area.";
                targets = [(pq "max(heimcloud_jobs_waiting{${appSelector name}})" "")];
                thresholds = redAt 1;
              })
            ]
            ++ app.features {service = name;}
            ++ app.logins {service = name;}
            ++ app.llm {service = name;}
            ++ app.jobs {service = name;}
            ++ app.web {service = name;}
            ++ app.errors {
              service = name;
              containers = [name];
            };
        };

        alerts =
          lib.neo.monitoring.appAlerts {
            service = name;
            inherit label;
            containers = [name];
            llm = true;
            logins = true;
            jobs.hourly_care = 3 * 3600;
          }
          // {
            jobs-waiting = {
              title = "${label}: jobs wait for an admin";
              expr = "max by (host) (heimcloud_jobs_waiting{${lib.neo.grafana.alertSelector name}})";
              above = 0;
              for = "12h";
              summary = "${label} on {{ $labels.host }} has {{ printf \"%.0f\" $values.B.Value }} jobs that wait for a person. Open Jobs in its admin area.";
            };
          };
      };
    };
  };
}
