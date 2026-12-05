# baby-registry

Baby shower & gender reveal wishlist — a small React SPA + Express API. Guests
can claim gifts (buy-and-bring or PayNow chip-in with admin verification) and
drop a Team Boy / Team Girl guess while gifting, which feeds the on-page
Gender Reveal Tree. There is no RSVP or attendance tracking anywhere.

```
client/   React SPA (Vite)          → deployable to GitHub Pages
server/   Express API + JSON store  → ships as a Docker image
Dockerfile multi-stage build of both
```

## Local development

Node ≥ 20 (the runtime image is node:24-alpine).

```sh
npm ci && npm --prefix client ci
npm run dev        # vite on :5173, API on :3000 (proxied in vite.config.mjs)
```

## Checks & hooks

- `npm run lint` — ESLint flat config (`eslint.config.mjs`)
- `npm test` — Vitest (`client/src/lib/helpers.test.js`, `server/src/store.test.mjs`)
- `npm run check` — both
- NixOS / devenv users: `devenv up` gives a shell with node 22 and pre-commit;
  hooks (eslint, vitest, actionlint, gitleaks, hygiene checks) install on shell
  entry via cachix/git-hooks.nix, and `devenv test` runs them all.

## Deployment topology

Two independent artifacts:

1. **Frontend — GitHub Pages** at `https://chanelandnicholas.com`:
   `.github/workflows/pages.yml` builds `client/dist` and deploys it. The
   one-time repo setup is done: Pages enabled with source "GitHub Actions",
   custom domain registered, DNS pointing the apex at GitHub's Pages IPs
   (A/AAAA records; `www.` uses a CNAME — see `.github/workflows/pages.yml`).
   The SPA calls the API same-origin by default; set the repo variable
   `VITE_API_BASE` to the API's public origin when frontend and backend are
   split across hosts (the homelab deployment does exactly this).

2. **Backend — Docker image** at `ghcr.io/extrange/baby-registry`:
   `.github/workflows/docker-image.yml` builds on every push to `main`
   (`sha-…` + `latest` tags) using the root `Dockerfile`. The homelab
   repository will consume it as a compose service under `core/`, with
   bind-mounted `server/data` (store.json) and `server/uploads`.

## Notes

- `server/data/store.json` is untracked — the app seeds itself on first boot
  from `seedItems()` in `server/src/store.mjs`. Admin default password is
  `admin123`; change it in Event Settings after first login.
- Prices are internal only (PayNow caps + admin exports). Nothing monetary or
  RSVP-related ever reaches the public payload — see `server/src/store.test.mjs`.
