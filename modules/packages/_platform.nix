# The web app as a Node server: $out/share/heimcloud-platform/index.js.
# Vite bundles every npm package except one that SvelteKit leaves out on purpose;
# with that one copied, only Node is needed to run it.
{
  lib,
  buildNpmPackage,
  curl,
  nodejs_22,
  neoCatalog,
}: let
  root = ../..;
  manifest = lib.importJSON (root + "/package.json");
in
  buildNpmPackage {
    pname = manifest.name;
    inherit (manifest) version;
    nodejs = nodejs_22;

    src = lib.fileset.toSource {
      inherit root;
      fileset = lib.fileset.unions [
        (root + "/package.json")
        (root + "/package-lock.json")
        (root + "/tsconfig.json")
        (root + "/vite.config.ts")
        (root + "/src")
        (root + "/static")
        (root + "/tests")
      ];
    };
    npmDepsHash = "sha256-jkasv27QHRINvZzNgiHf9jL2RltwjjFOmwTbAzEDO2U=";

    # Inject the real Neo service catalog and icons from inputs.neo before building/testing.
    postPatch = ''
      mkdir -p src/lib/generated static/images/icons
      cp ${neoCatalog}/services.json src/lib/generated/neo-services.json
      cp -r ${neoCatalog}/icons/. static/images/icons/
    '';

    nativeInstallCheckInputs = [curl];

    # Off for a server that only installs the app; checks.platform-tests turns it on.
    doCheck = false;
    checkPhase = ''
      runHook preCheck
      npm test
      npm run check
      runHook postCheck
    '';

    installPhase = ''
      runHook preInstall
      mkdir -p $out/share
      cp -r build $out/share/heimcloud-platform
      mkdir -p $out/share/heimcloud-platform/node_modules/@opentelemetry
      cp -r node_modules/@opentelemetry/api $out/share/heimcloud-platform/node_modules/@opentelemetry/
      runHook postInstall
    '';

    # Starts the installed copy, away from the build's node_modules: a package
    # that is neither bundled nor copied fails here and not on the server.
    doInstallCheck = true;
    installCheckPhase = ''
      runHook preInstallCheck
      cd $TMPDIR
      PLATFORM_MODE=dev PLATFORM_DB_PATH=$TMPDIR/check/platform.sqlite SITE_URL=http://127.0.0.1:3999 \
        HOST=127.0.0.1 PORT=3999 node $out/share/heimcloud-platform/index.js > server.log 2>&1 &
      server=$!
      for _ in $(seq 60); do
        curl -sf http://127.0.0.1:3999/healthz && break
        sleep 0.5
      done
      curl -sf http://127.0.0.1:3999/ > /dev/null || { cat server.log; exit 1; }
      kill $server
      runHook postInstallCheck
    '';

    meta = {
      description = "Website, shop, member area and admin of the Heimcloud Verein";
      homepage = "https://github.com/heimcloud/platform";
      license = lib.licenses.mit;
      platforms = lib.platforms.linux;
    };
  }
