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
  # The administrator manages BookShelf secrets only: no policies, auth
  # methods or audit devices (ADR-0006)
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
