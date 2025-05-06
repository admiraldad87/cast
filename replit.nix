{pkgs}: {
  deps = [
    pkgs.lsof
    pkgs.jq
    pkgs.sqlite-interactive
    pkgs.postgresql
  ];
}
