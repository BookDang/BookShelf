# OpenBao Agent for the api service (compose.yaml, ADR-0006): signs in with
# the bookshelf-api role, writes the bookshelf_app password, exits. Shared
# settings are in common.hcl.

template {
  contents    = "{{ with secret \"secret/data/bookshelf/app\" }}{{ .Data.data.password }}{{ end }}"
  destination = "/out/password"
  perms       = "0644" # The app image runs as the node user
}
