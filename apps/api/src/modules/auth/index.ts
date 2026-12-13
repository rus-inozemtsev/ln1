import { Elysia } from "elysia";
import { auth } from "@/lib/auth";
import { internalUser } from "@/lib/internal-user";

/**
 * `auth: true` on a route requires a session or an in-process user from `internalUser`
 * (401 otherwise) and gives the handler `user`. Named, so every controller can `.use()` it once.
 */
export const authService = new Elysia({ name: "Auth.Service" }).macro({
  auth: {
    async resolve({ status, request }) {
      const internal = internalUser.get(request);
      if (internal) {
        return { user: internal };
      }
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        return status(401, "Unauthorized");
      }
      return { user: session.user };
    },
  },
});
