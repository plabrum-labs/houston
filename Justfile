# Houston Justfile — https://just.systems

default:
    @just --list

# Install dependencies for both apps
install:
    pnpm install

# Run the site (localhost:4321) and the app (localhost:5173) together
dev:
    pnpm -r --parallel dev

# Run only the Astro landing site
dev-site:
    pnpm --filter houston-site dev

# Run only the Vite app
dev-app:
    pnpm --filter houston-app dev

# Build both apps into site/dist and app/dist
build:
    pnpm -r build

# Type-check both apps
check:
    pnpm -r check
