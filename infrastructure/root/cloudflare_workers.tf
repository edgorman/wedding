resource "cloudflare_worker" "frontend" {
  for_each = toset(var.environments)

  account_id = var.cloudflare_account_id
  name       = "${var.app_name}-${each.key}"

  subdomain = {
    enabled          = true
    previews_enabled = false
  }
}

# A domain only attaches to a deployed Worker, so each starts on a placeholder that the first CI deploy replaces.
resource "cloudflare_worker_version" "placeholder" {
  for_each = cloudflare_worker.frontend

  account_id         = var.cloudflare_account_id
  worker_id          = each.value.id
  compatibility_date = "2026-11-01"
  main_module        = "index.js"

  modules = [{
    name           = "index.js"
    content_type   = "application/javascript+module"
    content_base64 = base64encode("export default { fetch: () => new Response('Not deployed yet', { status: 503 }) }")
  }]
}

resource "cloudflare_workers_deployment" "placeholder" {
  for_each = cloudflare_worker.frontend

  account_id  = var.cloudflare_account_id
  script_name = each.value.name
  strategy    = "percentage"
  versions    = [{ percentage = 100, version_id = cloudflare_worker_version.placeholder[each.key].id }]
}

resource "cloudflare_workers_custom_domain" "frontend" {
  for_each = var.frontend_hostnames

  account_id = var.cloudflare_account_id
  zone_name  = var.cloudflare_zone
  hostname   = each.value
  service    = cloudflare_worker.frontend[each.key].name

  depends_on = [cloudflare_workers_deployment.placeholder]
}

locals {
  frontend_hosts = {
    for k, worker in cloudflare_worker.frontend :
    k => lookup(var.frontend_hostnames, k, trimsuffix(replace(worker.subdomain.url, "https://", ""), "/"))
  }
}
