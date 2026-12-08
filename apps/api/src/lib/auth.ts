import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/tables";
import { initializeUser } from "@/lib/initialize-user";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    autoSignIn: true,
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          await initializeUser(session.userId);
        },
      },
    },
  },
  advanced: {
    // Traefik sets X-Forwarded-For and the Next.js rewrite passes it on to the API.
    ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
  },
  // BETTER_AUTH_URL, BETTER_AUTH_SECRET and BETTER_AUTH_TRUSTED_ORIGINS are read from env.
});
