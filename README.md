# Yil Xtrie

Astro portfolio with EmDash, Cloudflare Workers, D1, and R2. This is the replacement for the published Framer portfolio.

## Local development

1. Run `pnpm install --frozen-lockfile` and `pnpm dev`.
2. Open [EmDash local setup](http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin) once. It creates a local admin and imports the portfolio into local D1 and R2. The initial media import can take several minutes. Wait for setup to finish before testing the site. This endpoint is development-only.
3. Visit [the portfolio](http://localhost:4321/) or [EmDash admin](http://localhost:4321/_emdash/admin). The Pages and Projects collections manage public copy and media. Navigation, contact email, and footer socials use CMS menus.
4. Run `pnpm typecheck`, `pnpm build`, and `pnpm exec emdash seed seed/seed.json --validate`. With the dev server running and seeded, run `pnpm exec playwright install chromium webkit` followed by `pnpm exec playwright test`. Run `node --test tests/contact-service.test.mjs` for provider contract tests.

## Source archive

- `src/data/framer.json` records live route paths, titles, metadata, visible copy, and media. `src/data/framer-projects.json` holds the 24 source CMS records.
- `.migration/framer` contains local HTML snapshots, the published sitemap, a public DNS snapshot, and original media with SHA-256 hashes. Preserve this directory outside the source repository as a migration backup. `.migration/screenshots` contains visual comparisons produced by `node scripts/capture-visuals.mjs`.
- To regenerate the model, run `node scripts/capture-framer.mjs .migration/framer` then `node scripts/build-seed.mjs`. `node scripts/archive-media.mjs` validates or downloads missing media. The seed anchors each record to its original page key or project slug.
- EmDash downloads the seed media into R2 during setup. If the Framer CDN is unavailable, publish the archived files at a temporary public HTTPS directory and set `FRAMER_MEDIA_ARCHIVE_URL` to that directory before regenerating the seed. Files must retain the names from the archive manifest. Remove that temporary origin after the media import is verified. Keep a D1 export and R2 backup before rerunning migrations. Seed regeneration changes the initial import, and a deploy preserves existing CMS edits.

## Staging and production

1. Confirm the Framer expiry and export the complete registrar DNS zone, including records that public DNS discovery cannot enumerate. Sign in with `pnpm exec wrangler login` and use the Cloudflare account that will own the site zone.
2. Provision separate preview and production D1/R2 resources using the names in `wrangler.jsonc`. In PowerShell, set `$env:CLOUDFLARE_ENV = 'preview'`, run `pnpm build`, then `pnpm exec wrangler deploy` to deploy the generated preview Worker config. Confirm the deployed Worker name is `yilxtrie-preview`. Use `pnpm exec wrangler deploy --dry-run` after a build to inspect the environment before uploading.
3. Set Worker variables or secrets using the matching environment. See `.dev.vars.example`. Use a real Turnstile widget for the tested hostname and a Resend sender address on a verified domain. Check the DNS records needed to verify the sender. The form displays the email link until the widget is configured.
4. Open `/_emdash/admin` on the preview host, create the owner account, and choose to import the bundled content. Verify both collections, 24 published projects, R2 media upload and retrieval, and draft preview and publish. Send a test inquiry from staging and verify receipt and reply-to. Run the browser suite with `PLAYWRIGHT_BASE_URL` set to staging. Keep staging out of search indexes using EmDash's staging setting.
5. Build production with `CLOUDFLARE_ENV` cleared and deploy the Worker to its `workers.dev` URL. Set the production secrets and complete production setup with the same seed. Verify the production routes and assets before attaching the domain. Copy all active DNS records to Cloudflare and validate mail and domain verification before nameserver changes. Point the custom domain to the Worker only after the site checks pass. Preserve the old Framer records for rollback while Framer still serves the domain.
6. Verify published URLs, TLS, canonical tags, sitemap, 404 status, contact delivery, and Worker logs after switching the domain. Configure the official production URL and take the site out of staging in EmDash. Keep the previous working Worker version and D1/R2 backups. Recheck delivery and Worker errors the following day.
7. The cursor effect is off by default. After the cutover, test with `CURSOR_SWARM=true` on staging. Enable it in production only after checking mouse, touch, keyboard, and reduced-motion behavior.

[EmDash Cloudflare deployment](https://docs.emdashcms.com/deployment/cloudflare/) · [Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) · [Resend email API](https://resend.com/docs/api-reference/emails/send-email)
