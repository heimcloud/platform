# Packages, checks and the development shell. Files that start with "_" are
# plain functions: import-tree skips them, and the service modules use them too.
{inputs, ...}: {
  perSystem = {
    pkgs,
    nix2container,
    ...
  }: let
    neoCatalog = pkgs.callPackage ./_neo-catalog.nix {
      inherit (inputs) neo nixpkgs;
    };
    platform = pkgs.callPackage ./_platform.nix {inherit neoCatalog;};
    image = pkgs.callPackage ./_image.nix {
      inherit nix2container platform;
      name = "platform";
    };
  in {
    packages = {
      default = platform;
      inherit platform image;
      neo-catalog = neoCatalog;
      heimcloud-flash = pkgs.callPackage ./_flash.nix {};
    };

    checks = {
      platform-image = image;
      platform-tests = platform.overrideAttrs {
        pname = "heimcloud-platform-tests";
        doCheck = true;
      };
      heimcloud-flash = pkgs.callPackage ./_flash.nix {};
    };

    devShells.default = pkgs.mkShell {
      packages = with pkgs; [nodejs_22 sqlite python3 pkg-config gcc shellcheck];
      shellHook = ''
        if [ -f package.json ]; then
          mkdir -p src/lib/generated static/images/icons
          cp -f ${neoCatalog}/services.json src/lib/generated/neo-services.json
          rm -rf static/images/icons/*
          cp -r ${neoCatalog}/icons/. static/images/icons/
          chmod -R u+w src/lib/generated static/images/icons
        fi
      '';
    };
  };
}
