# OpenBao Agent for the postgres service (compose.yaml, ADR-0006): signs in
# with the bookshelf-postgres role, writes the files postgres needs, exits.
# Shared settings are in common.hcl.

# postgres sets the superuser password and creates the two accounts
# (infra/docker/postgres-init.sh), so it gets all three passwords
template {
  contents    = "{{ with secret \"secret/data/bookshelf/postgres\" }}{{ .Data.data.password }}{{ end }}"
  destination = "/out/postgres_password"
  perms       = "0644" # postgres reads it as its own user
}

template {
  contents    = "{{ with secret \"secret/data/bookshelf/migrator\" }}{{ .Data.data.password }}{{ end }}"
  destination = "/out/migrator_password"
  perms       = "0644"
}

template {
  contents    = "{{ with secret \"secret/data/bookshelf/app\" }}{{ .Data.data.password }}{{ end }}"
  destination = "/out/app_password"
  perms       = "0644"
}
