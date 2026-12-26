# houston.

Two static frontends in one pnpm workspace:

| Dir     | What                                         | Domain               |
| ------- | -------------------------------------------- | -------------------- |
| `site/` | Astro site, static HTML plus a 3D object     | houstonlabs.co       |
| `app/`  | Vite + React + React Router single-page app  | app.houstonlabs.co   |

The app links to the site through `VITE_SITE_URL`, set in its `.env.development` and `.env.production`.
The site doesn't link to the app yet.

`just install`, then `just dev` runs both. `just --list` shows the rest.

## The site

Product pages, articles and jobs are Markdown files in `site/src/content/`; their frontmatter is
checked against `site/src/content.config.ts`. `site/src/scripts/home.ts` moves the 3D object as the
home page scrolls: `journey.ts` works out each pose, it is written to `$frame`, and `site/src/object/ObjectScene.tsx` draws it with
three.js through React Three Fiber. GSAP runs the timed animations.
Fonts are downloaded from Google at build time and served from our own domain.

The object is one model that flattens into the logo's triangle. Kiln, Sema, Gloss and the logo's blue are
surfaces on it, one file each in `site/src/object/surfaces/`. Ouro is separate: the same model
as one piece of emerald, in `Glass.tsx`. Its shader, `emerald.glsl`, follows light as it bounces around inside the stone.
`Studio.tsx` holds the lights.

UI components come from shadcn: `cd site && pnpm dlx shadcn@latest add <name>` puts one in
`site/src/components/ui/`. Its colours are set in `site/src/styles/theme.css`. In an `.astro` file, style
a link as a button with `buttonVariants`, because `asChild` only works inside a `.tsx` file.

## Hosting

Each app is a Cloudflare Pages project connected to this repo: `houston-site` serves
houstonlabs.co and `houston-app` serves app.houstonlabs.co. Cloudflare builds and deploys
both on every push to `main`, and builds a preview for every PR. The app has no `404.html`,
so Pages serves `index.html` for unknown paths and React Router handles deep links.

`infra/` is the Terraform that creates the two Pages projects, their custom domains, the
DNS records and the redirect from www.houstonlabs.co to houstonlabs.co. `.github/workflows/terraform.yml` runs `plan` on PRs that touch `infra/` and
`apply` on merge to `main`, then starts a build of both projects. State is in S3 (`tf-state-marlin-us-east-1`,
`plabrum-labs/houston/`), reached through the `OIDC_ROLE_ARN` org secret; Cloudflare access
is the `CLOUDFLARE_API_TOKEN` org secret.

`.github/workflows/ci.yml` typechecks and builds both apps on every PR and push to `main`.
