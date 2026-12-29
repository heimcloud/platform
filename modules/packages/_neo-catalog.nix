# Extracts the real built-in service catalog and icons directly from inputs.neo.
# Re-evaluated automatically whenever inputs.neo updates (including via
# inputs.neo.follows on a Neo homeserver).
{
  lib,
  pkgs,
  neo,
  nixpkgs,
}: let
  sys = nixpkgs.lib.nixosSystem {
    system = pkgs.stdenv.hostPlatform.system;
    specialArgs.lib = neo.lib;
    modules = [neo.nixosModules.default];
  };

  svcs = sys.config.neo.services;
  active = builtins.filter (n: (svcs.${n}.meta.deprecated or null) == null) (builtins.attrNames svcs);

  extOf = p: let
    base = builtins.baseNameOf (toString p);
    m = builtins.match ".*\\.([A-Za-z0-9]+)$" base;
  in
    if m == null
    then "svg"
    else lib.toLower (builtins.head m);

  firstLine = s: let
    m = builtins.match "[[:space:]]*([^\n]*).*" s;
  in
    if m == null
    then ""
    else builtins.head m;

  entries =
    map (n: let
      m = svcs.${n}.meta or {};
      rawIcon = m.icon or null;
      hasPathIcon = builtins.isPath rawIcon;
      iconFile =
        if hasPathIcon
        then "${n}.${extOf rawIcon}"
        else null;
      tagline =
        if (m.tagline or "") != ""
        then m.tagline
        else firstLine (m.description or "");
      lic = m.license or null;
    in {
      id = n;
      category =
        if (m.category or "") != ""
        then m.category
        else "Other";
      inherit tagline;
      description = lib.trim (m.description or "");
      replaces = m.replaces or [];
      projectUrl = m.projectUrl or null;
      githubUrl = m.githubUrl or null;
      rank = m.rank or null;
      license =
        if lic == null
        then null
        else {
          spdx = lic.spdx or "";
          url = lic.url or "";
          openSource = lic.openSource or true;
          note = lic.note or "";
        };
      icon =
        if iconFile != null
        then "/images/icons/${iconFile}"
        else "/images/neo-logo.svg";
      _iconSrc =
        if hasPathIcon
        then rawIcon
        else null;
      _iconFile = iconFile;
    })
    active;

  # Ranked entries first (asc), then alphabetical by id.
  sorted = lib.sort (a: b:
    if a.rank != null && b.rank != null
    then
      if a.rank != b.rank
      then a.rank < b.rank
      else a.id < b.id
    else if a.rank != null
    then true
    else if b.rank != null
    then false
    else a.id < b.id)
  entries;

  json = builtins.toJSON (map (e: builtins.removeAttrs e ["_iconSrc" "_iconFile"]) sorted);
  copyIcons =
    lib.concatMapStringsSep "\n" (
      e:
        lib.optionalString (e._iconSrc != null)
        "cp ${e._iconSrc} $out/icons/${lib.escapeShellArg e._iconFile}"
    )
    sorted;
in
  pkgs.runCommand "neo-catalog" {} ''
    mkdir -p $out/icons
    cat > $out/services.json <<'EOF'
    ${json}
    EOF
    ${copyIcons}
  ''
