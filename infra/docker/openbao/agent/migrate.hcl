# OpenBao Agent for the migrate service (compose.yaml, ADR-0006): signs in
# with the bookshelf-migrate role, writes the bookshelf_migrator password,
# exits. Shared settings are in common.hcl.

template {
  contents    = "{{ with secret \"secret/data/bookshelf/migrator\" }}{{ .Data.data.password }}{{ end }}"
  destination = "/out/password"
  perms       = "0644" # The app image runs as the node user
}
