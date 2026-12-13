import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwt, openAPI } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/tables";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/send-email";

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
  socialProviders: {
    github: {
      clientId: env.githubClientId,
      clientSecret: env.githubClientSecret,
    },
    google: {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail(
        user.email,
        "Confirm your LN1 email",
        `<p>Welcome to LN1!</p><p><a href="${url}">Confirm your email</a></p>`
      );
    },
  },
  // The JWT plugin's /token route would hand out session JWTs signed with the MCP access-token key.
  disabledPaths: ["/token"],
  plugins: [
    openAPI({ disableDefaultReference: true }),
    jwt({ disableSettingJwtHeader: true }),
    // OAuth provider for MCP clients. Login and consent pages live in apps/app.
    mcp({
      loginPage: "/signin",
      consentPage: "/consent",
      resource: env.mcpUrl,
      // Claude Code and most MCP clients still register themselves via DCR.
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      refreshTokenReuseInterval: 0,
    }),
  ],
  advanced: {
    // X-Forwarded-For arrives as "client, traefik, ..." (Traefik and the Next.js rewrite
    // each add a hop). Trust private Docker hops so the client IP is the first public one.
    ipAddress: {
      trustedProxies: ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"],
    },
  },
  // BETTER_AUTH_URL, BETTER_AUTH_SECRET and BETTER_AUTH_TRUSTED_ORIGINS are read from env.
});
