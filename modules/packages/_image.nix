# The container image: the app and Node, nothing else. `name` is the Docker
# repository and differs per plugin copy. `platform` is the result of _platform.nix.
{
  lib,
  nodejs-slim_22,
  nix2container,
  platform,
  name,
}:
nix2container.buildImage {
  inherit name;
  config = {
    Cmd = [(lib.getExe nodejs-slim_22) "${platform}/share/heimcloud-platform/index.js"];
    # default.nix sets Neo's app user instead, which owns the data directory.
    User = "65534:65534";
    Env = [
      "NODE_ENV=production"
      "NODE_OPTIONS=--disable-warning=ExperimentalWarning"
      "PLATFORM_VERSION=${platform.version}"
    ];
    ExposedPorts."3000/tcp" = {};
    Labels = {
      "org.opencontainers.image.title" = "Heimcloud Platform";
      "org.opencontainers.image.source" = "https://github.com/heimcloud/platform";
      "org.opencontainers.image.licenses" = "MIT";
    };
  };
}
