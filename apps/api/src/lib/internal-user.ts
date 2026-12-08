/**
 * Users of requests built in-process (e.g. by MCP tools) and passed to an Elysia app's
 * `handle()`. Keyed by the Request object itself, so an incoming HTTP request can never
 * carry an entry.
 */
export const internalUser = new WeakMap<Request, { id: string }>();
