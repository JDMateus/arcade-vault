# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault: an online platform for playing games and competing for the highest score. Currently the unmodified `create-next-app` scaffold (`app/page.tsx`, `app/layout.tsx` still hold template content).

Development follows Spec Driven Design using the `/spec` and `/spec-impl` skills from `Klerith/fernando-skills` (install with `npx skills@latest add Klerith/fernando-skills`). The `references/` directory is reserved for reference material and is currently empty.

## Commands

- `npm run dev`: dev server (Turbopack) at http://localhost:3000
- `npm run build`: production build (also type-checks)
- `npm run lint`: ESLint 10 flat config (`eslint-config-next` core-web-vitals + typescript)
- No test runner is configured yet.

## Stack and configuration

- Next.js 16.5 (App Router only, `app/` at the repo root, no `src/`), React 19.3, TypeScript strict. APIs differ from older Next.js; check `node_modules/next/dist/docs/` before writing Next.js code.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, so caching/dynamic-rendering rules follow the Cache Components model (`"use cache"`, Suspense boundaries for dynamic data) rather than legacy route segment config.
- Tailwind CSS v4 is wired through a Turbopack loader rule (`@tailwindcss/turbopack`) in `next.config.ts`, not PostCSS; there is no `postcss.config` or `tailwind.config`. Theme tokens live in `app/globals.css` via `@theme inline`.
- Route prop types use Next's generated global helpers (e.g. `LayoutProps<"/">`, `PageProps<...>`), generated into `.next/types`.
- Import alias: `@/*` maps to the repo root.
