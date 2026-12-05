# Settings shared by every OpenBao Agent in compose.yaml (ADR-0006). Each
# agent service loads this file plus its own file with the templates.

vault {
  address = "http://openbao:8200"
}

# Sign in with the role ID and the single-use secret ID that openbao-admin
# wrote for this service
auto_auth {
  method "approle" {
    config = {
      role_id_file_path   = "/approle/role_id"
      secret_id_file_path = "/approle/secret_id"
      # The secret ID works once; deleting the file shows it was used
      remove_secret_id_file_after_reading = true
    }
  }
}

# Render the templates once, then stop: the files are read at container
# start, so nothing has to stay running
exit_after_auth = true

template_config {
  exit_on_retry_failure = true
}
