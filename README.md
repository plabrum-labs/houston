# houston.

Two static frontends in one pnpm workspace:

| Dir     | What                                         | Domain               |
| ------- | -------------------------------------------- | -------------------- |
| `site/` | Astro landing page, static HTML with no JS   | houstonlabs.co       |
| `app/`  | Vite + React + React Router single-page app  | app.houstonlabs.co   |

Each one links to the other through an env var (`PUBLIC_APP_URL` in `site/`, `VITE_SITE_URL`
in `app/`), set in its `.env.development` and `.env.production`.

`just install`, then `just dev` runs both. `just --list` shows the rest.

## Hosting

Each app is a Cloudflare Pages project connected to this repo: `houston-site` serves
houstonlabs.co and `houston-app` serves app.houstonlabs.co. Cloudflare builds and deploys
both on every push to `main`, and builds a preview for every PR. The app has no `404.html`,
so Pages serves `index.html` for unknown paths and React Router handles deep links.

`infra/` is the Terraform that creates the two Pages projects, their custom domains and the
DNS records. `.github/workflows/terraform.yml` runs `plan` on PRs that touch `infra/` and
`apply` on merge to `main`. State is in S3 (`tf-state-marlin-us-east-1`,
`plabrum-labs/houston/`), reached through the `OIDC_ROLE_ARN` org secret; Cloudflare access
is the `CLOUDFLARE_API_TOKEN` org secret.

`.github/workflows/ci.yml` typechecks and builds both apps on every PR and push to `main`.
