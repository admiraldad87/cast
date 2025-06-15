{pkgs}: {
  deps = [
    pkgs.alsa-lib
    pkgs.nss
    pkgs.gtk3
    pkgs.chromium
    pkgs.xvfb-run
    pkgs.lsof
    pkgs.jq
    pkgs.sqlite-interactive
    pkgs.postgresql
  ];
}
