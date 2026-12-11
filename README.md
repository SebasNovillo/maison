# Maison

A responsive portfolio site for a fictional contemporary French restaurant in Chicago. Reservations are a local demonstration.

Built with Next.js App Router, React, strict TypeScript, Tailwind CSS, GSAP and ScrollTrigger, @gsap/react, Motion, Lenis and Lucide. ESLint and Playwright cover code quality and browser checks.

## Local development

Use Node 22.13+ on the 22.x line or Node 24 LTS and npm. The first compilation needs Google Fonts access.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. To run production locally, stop development, run `npm run build`, then `npm start`.

## Verification

Run `npm run lint` and `npm run typecheck`. With the production server running, use `npx playwright install chromium --only-shell` followed by `npm test`. Set MAISON_URL to override http://127.0.0.1:3000. Full-page screenshots go to artifacts/.
