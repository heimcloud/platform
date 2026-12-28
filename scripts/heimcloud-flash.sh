#!/usr/bin/env bash
# Installs Neo on a customer's box, links it to the member's account and tests it.
#
# The installation itself is Neo's own `neo bootstrap` (github:madebydamo/neo),
# which uses nixos-anywhere and Disko. This script adds the checks before and
# after it, and the Heimcloud Club plugin with the pairing token.
set -euo pipefail

SITE="https://heimcloud.site"
NEO_FLAKE="github:madebydamo/neo"
CLUB_FLAKE="github:heimcloud/club"
ORDER=""
HOST=""
KEY="$HOME/.ssh/id_ed25519"
WORK="${XDG_STATE_HOME:-$HOME/.local/state}/heimcloud-flash"
QA_ONLY=false
HAND_OVER=false

usage() {
  cat <<'EOF'
Usage: heimcloud-flash --order <ID> [options]

  --order ID      Order number from the admin area, e.g. HC-26-ABC234
  --host ADDRESS  Box on the workbench: root@192.168.1.50 (asked when missing)
  --key FILE      Your ssh-ed25519 private key (default ~/.ssh/id_ed25519)
  --site URL      Heimcloud site the box belongs to (default https://heimcloud.site)
  --work DIR      Where configurations and test reports are kept
  --qa-only       Only test a box that is already installed
  --hand-over     Test again, then remove your SSH key from the box. Do this last

Before you start:
  1. Start the box from a NixOS installer stick and connect it by cable.
  2. Create a pairing token on the order page. The script asks for it.

The script asks before it erases the disk. After a failure, run it again with
the same order number: earlier answers are kept.
EOF
}

die() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}
step() { printf '\n== %s ==\n' "$*"; }
need_value() { [[ $# -ge 2 && -n "$2" ]] || die "$1 needs a value"; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --order) need_value "$@"; ORDER="$2"; shift 2 ;;
    --host) need_value "$@"; HOST="$2"; shift 2 ;;
    --key) need_value "$@"; KEY="$2"; shift 2 ;;
    --site) need_value "$@"; SITE="${2%/}"; shift 2 ;;
    --work) need_value "$@"; WORK="$2"; shift 2 ;;
    --qa-only) QA_ONLY=true; shift ;;
    --hand-over) QA_ONLY=true; HAND_OVER=true; shift ;;
    -h | --help) usage; exit 0 ;;
    *) usage >&2; die "unknown option: $1" ;;
  esac
done

[[ -n "$ORDER" ]] || { usage >&2; die "--order is missing"; }
[[ "$ORDER" =~ ^HC-[0-9]{2}-[A-Z0-9]{4,12}$ ]] || die "'$ORDER' is not an order number such as HC-26-ABC234"
[[ "$SITE" =~ ^https:// ]] || die "--site must start with https://"
[[ -r "$KEY" && -r "$KEY.pub" ]] || die "no key pair at $KEY (create one: ssh-keygen -t ed25519)"
for tool in nix ssh curl jq awk; do
  command -v "$tool" >/dev/null || die "'$tool' is not installed"
done

if [[ -z "$HOST" ]]; then
  read -rp "Address of the box ([root@]IP): " HOST
fi
[[ "$HOST" =~ ^([a-z_][a-z0-9_-]*@)?[A-Za-z0-9.:-]+$ && "$HOST" != -* ]] || die "'$HOST' is not an address such as root@192.168.1.50"
[[ "$HOST" == *@* ]] || HOST="root@$HOST"
ADDRESS="${HOST#*@}"

umask 077 # The folder holds a pairing token and password hashes.
DIR="$WORK/$ORDER"
REPORT="$WORK/$ORDER-test.txt"
mkdir -p "$WORK"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# The installer and the installed system have different host keys, so each phase
# has its own list and never touches ~/.ssh/known_hosts.
remote() { # remote <phase> <login> <command>
  ssh -n -i "$KEY" -o BatchMode=yes -o ConnectTimeout=10 -o StrictHostKeyChecking=accept-new \
    -o "UserKnownHostsFile=$TMP/known_hosts.$1" "$2" "$3"
}
neo() { nix run --extra-experimental-features "nix-command flakes" "$NEO_FLAKE#neo" -- "$@"; }

check_hardware() {
  step "1/5 Check the hardware"
  remote installer "$HOST" true || die "cannot log in as $HOST with $KEY"
  local facts arch ram disk_gb problems=0
  # Expanded on the box, not here.
  # shellcheck disable=SC2016
  facts="$(remote installer "$HOST" '
    echo "arch=$(uname -m)"
    echo "ram_mb=$(awk "/^MemTotal/ {print int(\$2/1024)}" /proc/meminfo)"
    echo "cpu=$(sed -n "s/^model name[[:space:]]*: //p" /proc/cpuinfo | head -n1)"
    if [ -d /sys/firmware/efi ]; then echo "firmware=UEFI"; else echo "firmware=BIOS"; fi
    echo "largest_disk_gb=$(lsblk -bdno SIZE,TYPE | awk "\$2==\"disk\" && \$1>m {m=\$1} END {print int(m/1000000000)}")"
    for n in /sys/class/net/e*; do [ -e "$n" ] && echo "ethernet=${n##*/} $(cat "$n/speed" 2>/dev/null || echo "?") Mbit/s"; done
    true
  ')"
  printf '%s\n' "$facts" | sed 's/^/  /'
  arch="$(awk -F= '$1=="arch" {print $2}' <<<"$facts")"
  ram="$(awk -F= '$1=="ram_mb" {print $2}' <<<"$facts")"
  disk_gb="$(awk -F= '$1=="largest_disk_gb" {print $2}' <<<"$facts")"
  # The limits on the site, with room for memory the graphics chip takes.
  [[ "$arch" == x86_64 ]] || { echo "  ! Neo needs an x86-64 processor."; problems=1; }
  [[ "${ram:-0}" -ge 3500 ]] || { echo "  ! Less than 4 GB of RAM."; problems=1; }
  [[ "${disk_gb:-0}" -ge 60 ]] || { echo "  ! No disk of 64 GB or more."; problems=1; }
  grep -q '^ethernet=' <<<"$facts" || { echo "  ! No Ethernet port found."; problems=1; }
  [[ $problems -eq 0 ]] || die "this box does not meet the requirements. Contact the member before you go on."
}

write_config() {
  step "2/5 Create the configuration"
  cat <<'EOF'
Neo's own wizard asks for name, domain, logins and disk.
Use the member's domain from the order. When it asks for a login, choose a
start password for the member and write it on the welcome sheet.
Nothing is installed yet.
EOF
  # Members get their tunnel through the club, so no edge is asked for here.
  neo bootstrap "$DIR" --host "$HOST" --key "$KEY" --public true --no-install
  [[ -f "$DIR/settings.toml" ]] || die "the wizard wrote no configuration"
}

link_club() {
  step "3/5 Link the box to the member"
  local token
  read -rsp "Pairing token from the order page (not shown): " token
  echo
  [[ "$token" =~ ^hc_pair_[A-Za-z0-9_-]{16,}$ ]] || die "this is not a pairing token (it starts with hc_pair_)"
  # On stdin, so the token never appears in the list of processes.
  jq -n --arg url "$CLUB_FLAKE" --arg site "$SITE" --rawfile token <(printf '%s' "$token") '[
    {set: {path: ["core", "plugins", "club", "url"], value: $url}},
    {set: {path: ["services", "club", "enabled"], value: true}},
    {set: {path: ["services", "club", "apiUrl"], value: $site}},
    {set: {path: ["services", "club", "pairingToken"], value: $token}}
  ]' | neo --config-path "$DIR" settings patch
}

install_neo() {
  step "4/5 Install"
  local answer
  echo "This erases the disk of $ADDRESS."
  read -rp "Type the order number to go on: " answer
  [[ "$answer" == "$ORDER" ]] || die "stopped, nothing was erased"
  neo bootstrap "$DIR" --host "$HOST" --key "$KEY" --public true --defaults
}

FAILED=0
check() { # check <name> <command on the box>
  local out
  if out="$(remote system "homeserver@$ADDRESS" "$2" 2>&1)"; then
    printf 'ok      %s\n' "$1"
  else
    printf 'FAILED  %s\n' "$1"
    FAILED=$((FAILED + 1))
  fi
  [[ -z "$out" ]] || printf '%s\n' "$out" | head -n 12 | sed 's/^/          /'
}

test_box() {
  step "5/5 Test"
  local _
  for _ in $(seq 60); do
    remote system "homeserver@$ADDRESS" true 2>/dev/null && break
    sleep 5
  done
  remote system "homeserver@$ADDRESS" true || die "the box does not answer as homeserver@$ADDRESS"
  # The commands are expanded on the box.
  # shellcheck disable=SC2016
  {
    printf 'Heimcloud test report\nOrder %s, %s\n\n' "$ORDER" "$(date '+%Y-%m-%d %H:%M')"
    check "Neo version" 'cat /run/current-system/nixos-version'
    check "No failed services" 'f=$(systemctl --failed --no-legend --plain); echo "$f"; [ -z "$f" ]'
    check "Internet" 'curl -fsS -m 15 -o /dev/null https://cache.nixos.org/nix-cache-info'
    check "Ethernet link" 'for n in /sys/class/net/e*; do [ "$(cat "$n/carrier" 2>/dev/null)" = 1 ] && echo "${n##*/} $(cat "$n/speed") Mbit/s" && ok=1; done; [ -n "${ok:-}" ]'
    check "Disk space" 'df -h --output=target,size,avail / /nix 2>/dev/null; [ "$(df --output=pcent / | tail -n1 | tr -dc 0-9)" -lt 80 ]'
    check "Disk speed (512 MB)" 'f=$(mktemp -p "$HOME"); dd if=/dev/urandom of="$f" bs=4M count=128 conv=fsync 2>&1 | tail -n1; r=$?; rm -f "$f"; exit $r'
    check "No disk errors in the log" 'e=$(journalctl -k -b --no-pager -g "I/O error|critical medium error|Uncorrectable" 2>/dev/null | grep -v "^--"); echo "$e"; [ -z "$e" ]'
    check "Temperature below 85 °C under load" 'n=$(nproc); for _ in $(seq "$n"); do timeout 45 sh -c "while :; do :; done" & done; sleep 42; m=0; for t in /sys/class/thermal/thermal_zone*/temp; do v=$(cat "$t" 2>/dev/null || echo 0); [ "$v" -gt "$m" ] && m=$v; done; wait; echo "$((m / 1000)) °C"; [ "$m" -gt 0 ] && [ "$m" -lt 85000 ]'
    check "Clock is synchronised" 'timedatectl show -p NTPSynchronized --value | grep -qx yes'
    check "Linked to the club" 'out=$(club-sync-now 2>&1); r=$?; printf "%s\n" "$out" | tail -n 4; exit $r'
    printf '\n%s\n' "$([[ $FAILED -eq 0 ]] && echo 'All tests passed.' || echo "$FAILED test(s) failed.")"
  } > >(tee "$REPORT") 2>&1
  # The process substitution may still be writing.
  wait "$!" 2>/dev/null || true
  echo "Report: $REPORT"
}

# Every key in core.ssh.authorizedKeys can log in and open the encrypted backups.
# The site promises that Heimcloud cannot, so ours leaves before the box does.
hand_over() {
  step "Hand over"
  local out
  remote system "homeserver@$ADDRESS" \
    'echo "[{\"set\":{\"path\":[\"core\",\"ssh\",\"authorizedKeys\"],\"value\":[]}}]" | neo settings patch && neo activate'
  if out="$(remote system "homeserver@$ADDRESS" true 2>&1)"; then
    die "your key still opens the box. Do not ship it"
  fi
  grep -q "Permission denied" <<<"$out" || die "cannot tell whether your key was removed: $out"
  echo "Your key no longer opens the box."
}

if ! $QA_ONLY; then
  check_hardware
  write_config
  link_club
  install_neo
fi
test_box
[[ $FAILED -eq 0 ]] || die "do not ship this box yet. After the repair: heimcloud-flash --order $ORDER --host $ADDRESS --qa-only"
if ! $HAND_OVER; then
  cat <<EOF

All tests passed. The box still has your SSH key, so do not ship it yet.
Restart it once, then run: heimcloud-flash --order $ORDER --host $ADDRESS --hand-over
EOF
  exit 0
fi
hand_over
cat <<EOF

The box is ready.
  1. Print the welcome sheet and write the user name and start password on it.
  2. Set the order to "shipped" with the tracking number: $SITE/admin/orders/$ORDER
  3. Delete $DIR. It holds the member's password hashes.
EOF
