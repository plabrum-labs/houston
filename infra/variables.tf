variable "cloudflare_api_token" {
  description = "Cloudflare API token with Account: Cloudflare Pages Edit and Zone: DNS Edit, Single Redirect Edit and Zone Read on houstonlabs.co"
  type        = string
  sensitive   = true
}

variable "cloudflare_account_id" {
  type    = string
  default = "42ea0d21baf84d2a10e66a9ff0a421cc"
}

variable "github_owner" {
  type    = string
  default = "plabrum-labs"
}

variable "github_repo_name" {
  type    = string
  default = "houston"
}

variable "production_branch" {
  type    = string
  default = "main"
}
