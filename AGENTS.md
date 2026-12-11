# Yil Xtrie

- This portfolio is an Astro server-rendered app using EmDash on Cloudflare Workers. D1 holds CMS records and R2 stores media. Public pages live in `src/pages`, the shared site shell is `src/layouts/Portfolio.astro`, and the seed is `seed/seed.json`.
- Keep the route manifest and existing project slugs compatible. Use `getEmDashEntry` and `getEmDashCollection` for content, and `PortfolioImage.astro` for EmDash media values. Keep public routes usable without client animation or custom cursors.
- For EmDash APIs and schema changes, consult the EmDash skills in `.agents/skills` or the current EmDash documentation.
- Verify with `pnpm typecheck`, `pnpm build`, and the seeded Playwright suite. The migration and deployment commands are in `README.md`.
