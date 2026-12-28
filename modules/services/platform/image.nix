# The container image, built with Neo's nix2container (../../packages/_image.nix).
{...}: {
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
  in {
    config = lib.mkIf cfg.enabled {
      neo.core.containerImages.${name} = pkgs.callPackage ../../packages/_image.nix {
        inherit name nix2container;
        platform = pkgs.callPackage ../../packages/_platform.nix {};
      };
    };
  };
}
