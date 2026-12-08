import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { openAPI } from "better-auth/plugins";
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
  plugins: [openAPI({ disableDefaultReference: true })],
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
    // X-Forwarded-For arrives as "client, traefik, ..." (Traefik and the Next.js rewrite
    // each add a hop). Trust private Docker hops so the client IP is the first public one.
    ipAddress: { trustedProxies: ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"] },
  },
  // BETTER_AUTH_URL, BETTER_AUTH_SECRET and BETTER_AUTH_TRUSTED_ORIGINS are read from env.
});
