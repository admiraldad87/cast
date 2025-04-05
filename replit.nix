{pkgs}: {
  deps = [
    pkgs.esbuild
    pkgs.jq
    pkgs.sqlite-interactive
    pkgs.postgresql
  ];
}
