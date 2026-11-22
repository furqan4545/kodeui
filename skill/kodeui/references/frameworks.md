# Framework notes

## Next.js, app router
- The add script puts `'use client'` at the top of every component file that uses hooks, so a
  server component (a `page.tsx` without `'use client'`) can render them directly.
- State and refs that drive a component (hover state for Bloom Wall, the text of an input) must
  live in a client component. Put the interactive section in its own file that starts with
  `'use client'` (e.g. `components/hero.tsx`) and render that from the page.
- A finer split also works: keep the markup in the server page and only make the stateful
  wrapper a client component. Client components such as `Glass` can be used straight from a
  server page with string props (`<Glass step={4} kind="text" as="h1">…</Glass>`), but a server
  file can't pass a component as a prop (`as={LaunchChip}`) or a function (`onMouseEnter`): do
  those inside a `'use client'` file.
- Global CSS imports from component files are allowed in the app router, so the components'
  `import './x.css'` lines just work.
- Import alias: most projects map `@/*` to `./*` or `./src/*` in `tsconfig.json`; check `paths`.

## Next.js, pages router
- Next only allows global CSS imports in `pages/_app`. For each copied folder, delete the
  `import './x.css';` line from its `.tsx` file and add `import '@/components/kodeui/<folder>/<x>.css';`
  (or a relative path) to `pages/_app.tsx`. The add script prints a warning when it sees this.
- Components using browser APIs only run them in effects, so SSR is safe.

## JavaScript-only projects
- Vite, Remix and React Router compile `.tsx` without TypeScript installed, so the files work as
  they are.
- Next.js refuses `.tsx` files until TypeScript is installed: add `typescript`, `@types/react`
  and `@types/node` as dev dependencies (Next writes a `tsconfig.json` on the next run and keeps
  `allowJs`, so the user's `.js` files keep working). Ask before converting their project; if they
  say no, convert the copied files to `.jsx` / `.js` by removing the type annotations only.

## Vite, Remix / React Router 7, CRA
- CSS side-effect imports work as they are. Nothing else to do.

## Astro
- Use the components inside a React island: `<Hero client:load />` from a `.tsx` component file.
  `@astrojs/react` must be installed.

## Tailwind, CSS modules, styled-components
- KodeUI ships plain CSS with `ku-` class names and `--ku-*` variables; Tailwind's preflight does
  not override it. Use Tailwind for the user's own layout around the components; don't rewrite
  the components in Tailwind.

## Server rendering in general
- No component touches `window` or `document` while rendering. Canvas, audio and speech start in
  effects, so they are safe with SSR and hydrate cleanly.
