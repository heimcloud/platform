# Packages, checks and the development shell. Files that start with "_" are
# plain functions: import-tree skips them, and the service modules use them too.
{...}: {
  perSystem = {
    pkgs,
    nix2container,
    ...
  }: let
    platform = pkgs.callPackage ./_platform.nix {};
    image = pkgs.callPackage ./_image.nix {
      inherit nix2container platform;
      name = "platform";
    };
  in {
    packages = {
      default = platform;
      inherit platform image;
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
    };
  };
}
