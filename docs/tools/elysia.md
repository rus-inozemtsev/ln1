# Elysia

Overrides and additions to Elysia's [best practice](https://elysiajs.com/essential/best-practice.html) for `apps/api`:

- One folder per domain in `apps/api/src/modules/<domain>/`:
  - `index.ts`: controller
  - `service.ts`: abstract class with static methods, throws `status()`
  - `model.ts`: `t` schemas in one object
- Tests in `apps/api/tests/`.

## Eden Treaty

`apps/app` calls the API through Eden Treaty, typed by `Api` from `apps/api/src/modules`:

- The app's `@/*` alias falls back to `apps/api/src/*`, so the API's own `@/` imports resolve when the app type-checks:
  - A file name in both trees resolves to the app's copy, so don't duplicate API files in the app: import the API's (the app uses `lib/status-colors.ts`, `lib/auth.ts` types and `modules/annotation/model.ts` types this way; Turbopack follows the fallback too).
  - The app's Docker build copies `apps/api` for `next build`'s type check.
- No optional path params (`/:id?`): Eden cannot type them. Declare two routes.
- A `t.Union` of `t.Literal`s built with `.map` loses its literal types in Eden: cast the array to a tuple. Not `t.UnionEnum`: it fills a missing optional value with the first member.
- `parseDate` is off: Eden would turn any date-like string, user text included, into a `Date`. Dates arrive as ISO strings, which the `Json` type in `apps/app/lib/api.ts` reflects.
- SWR keys are the request URL (`/api` + the route's `~path` + query): build them with `apiKey(route)` for `mutate`, never as strings.
- better-auth routes (`/api/auth/*`) are not in `Api`: they keep plain `fetch`.
