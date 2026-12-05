# OpenBao server for the developer machine (compose.yaml, ADR-0006).
# Server mode, not dev mode: data survives restarts and access goes through
# policies, like a real secret store. No TLS: the port is published on
# 127.0.0.1 only and the store holds throwaway development passwords.

ui            = true
disable_mlock = true # Containers lack IPC_LOCK; raft storage recommends it anyway

api_addr     = "http://openbao:8200"
cluster_addr = "http://openbao:8201"

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = true
}

# Integrated storage in the openbao-data volume
storage "raft" {
  path    = "/openbao/file"
  node_id = "openbao-1"
}

# Auto-unseal with a 32-byte key that openbao-keygen creates once in
# .secrets/openbao/ (gitignored). Losing the key makes the data unreadable:
# delete the openbao-data volume too and start over.
seal "static" {
  current_key_id = "bookshelf-dev-1"
  current_key    = "file:///run/secrets/openbao_seal/unseal.key"
}

# Declarative audit device: every request and response, secret values
# HMAC-hashed. OpenBao 2 does not let the API (or self-initialization) enable
# audit devices; only this file can.
audit "file" "file" {
  description = "Audit log in the openbao-logs volume"
  options {
    file_path = "/openbao/logs/audit.log"
  }
}

# Self-initialization: runs once, on the first start with empty storage.
# OpenBao creates a root token for these requests, never returns it, and
# revokes it afterwards. To run it again, delete the openbao-data volume.
initialize "secrets" {
  # Key/value store, version 2: every write keeps the previous versions
  request "mount-kv" {
    operation = "update"
    path      = "sys/mounts/secret"
    data = {
      type    = "kv"
      options = { version = "2" }
    }
  }
}

initialize "auth" {
  # People sign in with a username and password
  request "enable-userpass" {
    operation = "update"
    path      = "sys/auth/userpass"
    data      = { type = "userpass" }
  }

  # Services sign in with a role ID and a secret ID (OpenBao Agent)
  request "enable-approle" {
    operation = "update"
    path      = "sys/auth/approle"
    data      = { type = "approle" }
  }
}

initialize "admin" {
  # The administrator manages BookShelf secrets and hands each service its
  # sign-in credentials (trusted orchestrator). No policies, auth methods,
  # audit devices or role settings (ADR-0006).
  request "policy-bookshelf-admin" {
    operation = "update"
    path      = "sys/policies/acl/bookshelf-admin"
    data = {
      policy = <<-EOT
        path "secret/data/bookshelf/*" {
          capabilities = ["create", "read", "update", "delete", "list"]
        }
        path "secret/metadata/bookshelf/*" {
          capabilities = ["read", "list", "delete"]
        }
        path "secret/metadata/" {
          capabilities = ["list"]
        }

        # Role ID and new secret IDs of the three service roles, nothing else
        # of those roles
        path "auth/approle/role/bookshelf-postgres/role-id" { capabilities = ["read"] }
        path "auth/approle/role/bookshelf-migrate/role-id" { capabilities = ["read"] }
        path "auth/approle/role/bookshelf-api/role-id" { capabilities = ["read"] }
        path "auth/approle/role/bookshelf-postgres/secret-id" { capabilities = ["update"] }
        path "auth/approle/role/bookshelf-migrate/secret-id" { capabilities = ["update"] }
        path "auth/approle/role/bookshelf-api/secret-id" { capabilities = ["update"] }
      EOT
    }
  }

  request "user-admin" {
    operation = "update"
    path      = "auth/userpass/users/admin"
    data = {
      password = {
        eval_type       = "string"
        eval_source     = "env"
        env_var         = "OPENBAO_ADMIN_PASSWORD"
        require_present = true
      }
      token_policies = ["bookshelf-admin"]
    }
  }
}

# One identity per service, each allowed to read only its own secrets.
# OpenBao Agent signs in with the role; the secret ID that openbao-admin
# issues works once and for 10 minutes, the token for 5 minutes: enough to
# render the files, then useless.
initialize "services" {
  # postgres creates the two accounts, so it reads all three passwords
  request "policy-bookshelf-postgres" {
    operation = "update"
    path      = "sys/policies/acl/bookshelf-postgres"
    data = {
      policy = <<-EOT
        path "secret/data/bookshelf/postgres" { capabilities = ["read"] }
        path "secret/data/bookshelf/migrator" { capabilities = ["read"] }
        path "secret/data/bookshelf/app" { capabilities = ["read"] }
      EOT
    }
  }

  request "policy-bookshelf-migrate" {
    operation = "update"
    path      = "sys/policies/acl/bookshelf-migrate"
    data = {
      policy = <<-EOT
        path "secret/data/bookshelf/migrator" { capabilities = ["read"] }
      EOT
    }
  }

  request "policy-bookshelf-api" {
    operation = "update"
    path      = "sys/policies/acl/bookshelf-api"
    data = {
      policy = <<-EOT
        path "secret/data/bookshelf/app" { capabilities = ["read"] }
      EOT
    }
  }

  request "role-bookshelf-postgres" {
    operation = "update"
    path      = "auth/approle/role/bookshelf-postgres"
    data = {
      token_policies     = ["bookshelf-postgres"]
      token_ttl          = "5m"
      token_max_ttl      = "5m"
      secret_id_ttl      = "10m"
      secret_id_num_uses = 1
    }
  }

  request "role-bookshelf-migrate" {
    operation = "update"
    path      = "auth/approle/role/bookshelf-migrate"
    data = {
      token_policies     = ["bookshelf-migrate"]
      token_ttl          = "5m"
      token_max_ttl      = "5m"
      secret_id_ttl      = "10m"
      secret_id_num_uses = 1
    }
  }

  request "role-bookshelf-api" {
    operation = "update"
    path      = "auth/approle/role/bookshelf-api"
    data = {
      token_policies     = ["bookshelf-api"]
      token_ttl          = "5m"
      token_max_ttl      = "5m"
      secret_id_ttl      = "10m"
      secret_id_num_uses = 1
    }
  }
}
