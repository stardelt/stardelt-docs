---
name: change-frontend
description: Change Nova's React frontend and its Playwright suite the way this repository does: shadcn only through nova/frontend/scripts/ui-add.sh, API types from the contract, visual baselines on purpose.
when_to_use: A change in nova/frontend — a page, a component, an api.ts call, a nav entry, or an e2e spec.
---

# Change the frontend

Full recipe: `CONTRIBUTING.md` in stardelt/stardelt, "Add a screen".

## Stack

- React 19, Vite and Tailwind CSS 4. Tailwind is configured in CSS — `@theme inline` in
  `nova/frontend/src/index.css`; there is no `tailwind.config` file. Four themes (`dark`, `graphite`,
  `silver`, `light`) are chosen through `<html data-theme="…">` (`nova/frontend/src/theme.ts`).
- Icons are `nova/frontend/src/components/Icon.tsx`. App code imports nothing from lucide;
  `ui-add.sh` rewrites the generated imports to `Icon`.

## Components

- `nova/frontend/src/components/ui/` is generated, never hand-edited. Add one with
  `bash nova/frontend/scripts/ui-add.sh <component>` (pinned shadcn 4.23.1). Rerun it and diff
  before review. The script rewrites a lucide import to `Icon`, and the tokens `bg-accent` and
  `text-accent-foreground` to `bg-bg-soft` and `text-text`; an icon it cannot map fails the run, so
  add the name to `Icon.tsx` and to `ICONS` in `nova/frontend/scripts/ui-add-rewrite.mjs` first.

## API types

- Every call is in `nova/frontend/src/api.ts` (`jget`, `jpost`, `jput`, `jdel`). After a backend
  route changes, `npm run api:types` rewrites `nova/frontend/src/api-schema.d.ts` from
  `nova/openapi/nova.json`; commit it with the `api.ts` change.

## Checks

- `npm run build` is `tsc --noEmit && vite build`. There is no unit-test runner: Playwright is the
  suite.
- `npm run e2e` runs every spec in `nova/frontend/e2e` (83 today); one spec runs with
  `npx playwright test <name>`. The suite starts the real backend in `NOVA_AUTH_MODE=dev` with
  `KUBECONFIG=/dev/null` and no cluster, so every spec stubs `/api/**` with `page.route`; a spec that
  needs data stubs it. Locators are `getByRole` wherever a role exists (1,329 of 2,527 today); a
  `title=` is not an accessible name.
- Visual baselines: `npx playwright test visual` compares twelve screens in two themes. Run
  `npm run build` first, because the suite serves `dist/`. `--update-snapshots` is for a change you
  mean; the changed PNGs go in the PR body with the reason, and any other changed baseline is a
  regression to fix.
- `npm run lint:vocab` checks user-facing vocabulary. When a screen's copy is quoted from a docs page,
  the `check-docs-facts` skill in `stardelt-docs` applies.

## A new page

Add the route in `nova/frontend/src/App.tsx` and the entry in `nova/frontend/src/nav.ts`. That one
list drives the sidebar and the command palette, so the palette picks the page up without a second
change.
