terraform {
  required_version = ">= 1.6.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }

  # Backend config is passed with -backend-config flags in .github/workflows/terraform.yml.
  # The gha-terraform-labs OIDC role can only read and write under plabrum-labs/ in the bucket.
  backend "s3" {}
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

data "cloudflare_zone" "houstonlabs" {
  account_id = var.cloudflare_account_id
  name       = "houstonlabs.co"
}

module "site" {
  source = "./modules/cloudflare_pages"

  account_id        = var.cloudflare_account_id
  name              = "houston-site"
  production_branch = var.production_branch
  github_owner      = var.github_owner
  github_repo_name  = var.github_repo_name
  root_directory    = "site"
  build_command     = "cd .. && pnpm install --frozen-lockfile && pnpm --filter houston-site build"
  destination_dir   = "dist"
  production_env    = local.build_env
  preview_env       = local.build_env

  domains = ["houstonlabs.co"]
}

module "app" {
  source = "./modules/cloudflare_pages"

  account_id        = var.cloudflare_account_id
  name              = "houston-app"
  production_branch = var.production_branch
  github_owner      = var.github_owner
  github_repo_name  = var.github_repo_name
  root_directory    = "app"
  build_command     = "cd .. && pnpm install --frozen-lockfile && pnpm --filter houston-app build"
  destination_dir   = "dist"
  production_env    = local.build_env
  preview_env       = local.build_env

  domains = ["app.houstonlabs.co"]
}

locals {
  build_env = {
    NODE_VERSION = "24"
    # Pages would otherwise run npm install in the app's own folder before our pnpm install.
    SKIP_DEPENDENCY_INSTALL = "true"
  }
}

# Pages only creates the custom domain's DNS record in the dashboard flow, not through the API.
resource "cloudflare_record" "site" {
  zone_id = data.cloudflare_zone.houstonlabs.id
  name    = "houstonlabs.co"
  type    = "CNAME"
  content = module.site.subdomain
  ttl     = 1 # automatic; required when proxied
  proxied = true
}

resource "cloudflare_record" "app" {
  zone_id = data.cloudflare_zone.houstonlabs.id
  name    = "app"
  type    = "CNAME"
  content = module.app.subdomain
  ttl     = 1 # automatic; required when proxied
  proxied = true
}

output "deployment_urls" {
  description = "API endpoints that start a production build of each Pages project"
  value = [
    for name in [module.site.project_name, module.app.project_name] :
    "https://api.cloudflare.com/client/v4/accounts/${var.cloudflare_account_id}/pages/projects/${name}/deployments"
  ]
}

output "site_subdomain" {
  value = module.site.subdomain
}

output "app_subdomain" {
  value = module.app.subdomain
}
