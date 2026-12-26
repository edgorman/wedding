# The Gmail account gift claims are mailed from, as JSON: {"address", "password", "to": []}
# (docs/getting-started.md). Terraform writes an empty one; the real version is added by hand, so it
# never reaches the state.
resource "google_secret_manager_secret" "gift_mail" {
  project   = var.gcp_project_id
  secret_id = "gift-mail-${var.environment}"

  replication {
    auto {}
  }
}

resource "google_secret_manager_secret_version" "gift_mail" {
  secret                 = google_secret_manager_secret.gift_mail.id
  secret_data_wo         = "{}"
  secret_data_wo_version = "1"
}

resource "google_secret_manager_secret_iam_member" "gift_mail_runtime" {
  for_each = var.services

  project   = var.gcp_project_id
  secret_id = google_secret_manager_secret.gift_mail.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime[each.key].email}"
}
