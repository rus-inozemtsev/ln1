# Elysia

Overrides and additions to Elysia's [best practice](https://elysiajs.com/essential/best-practice.html) for `apps/api`:

- One folder per domain in `apps/api/src/modules/<domain>/`:
  - `index.ts`: controller
  - `service.ts`: abstract class with static methods, throws `status()`
  - `model.ts`: `t` schemas in one object
- Tests in `apps/api/tests/`.
