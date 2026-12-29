# The container image, built with Neo's nix2container (../../packages/_image.nix).
{inputs, ...}: {
  neoPlugin.modules.platform-image = {
    config,
    lib,
    pkgs,
    plugin,
    nix2container,
    ...
  }: let
    name = plugin.name "platform";
    cfg = config.neo.services.${name};
    neoCatalog = pkgs.callPackage ../../packages/_neo-catalog.nix {
      inherit (inputs) neo nixpkgs;
    };
  in {
    config = lib.mkIf cfg.enabled {
      neo.core.containerImages.${name} = pkgs.callPackage ../../packages/_image.nix {
        inherit name nix2container;
        platform = pkgs.callPackage ../../packages/_platform.nix {inherit neoCatalog;};
      };
    };
  };
}
