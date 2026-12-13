import type { openapi } from "@elysiajs/openapi";
import { auth } from "@/lib/auth";

type Documentation = NonNullable<
  NonNullable<Parameters<typeof openapi>[0]>["documentation"]
>;

const schema = await auth.api.generateOpenAPISchema();

// Better Auth paths are relative to its basePath; prefix them and group under one tag.
const paths = Object.fromEntries(
  Object.entries(schema.paths).map(([path, operations]) => [
    `/api/auth${path}`,
    Object.fromEntries(
      Object.entries(operations).map(([method, operation]) => [
        method,
        { ...operation, tags: ["Auth"] },
      ])
    ),
  ])
);

// Better Auth's schema types are looser than Elysia's OpenAPI types, but the JSON is valid.
export const authOpenAPI = {
  paths,
  components: schema.components,
} as Partial<Documentation>;
