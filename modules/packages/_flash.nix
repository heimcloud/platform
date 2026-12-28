# heimcloud-flash with its tools. writeShellApplication runs shellcheck on it.
{
  writeShellApplication,
  curl,
  gawk,
  git,
  jq,
  openssh,
}:
writeShellApplication {
  name = "heimcloud-flash";
  runtimeInputs = [curl gawk git jq openssh];
  text = builtins.readFile ../../scripts/heimcloud-flash.sh;
}
