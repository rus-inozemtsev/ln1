import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwt, openAPI } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/tables";
import { emailLayout } from "@/lib/email-layout";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/send-email";
import { InviteService } from "@/modules/invite/service";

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
        emailLayout({
          heading: "Confirm your email",
          paragraphs: [
            `Hi ${user.name}, welcome to LN1!`,
            `Confirm that ${user.email} is your address to finish setting up your account.`,
          ],
          button: { label: "Confirm email", url },
          footnote:
            "If you didn't sign up for LN1, ignore this email: nothing happens without the click.",
        })
      );
    },
  },
  databaseHooks: {
    user: {
      // Verifying the email (or changing it) may make invites to it claimable.
      update: {
        after: (user) => InviteService.claim(user),
      },
      create: {
        // Email sign-ups get the confirmation email instead; GitHub and Google come back via /callback/:id.
        after: async (user, ctx) => {
          await InviteService.claim(user);
          if (!ctx?.path.startsWith("/callback/")) {
            return;
          }
          // A failed email must not fail the sign-up.
          await sendEmail(
            user.email,
            "Welcome to LN1",
            emailLayout({
              heading: "Welcome to LN1",
              paragraphs: [
                `Hi ${user.name}, your account is ready.`,
                "Create an organization, invite your team and start tracking issues, projects and documents in one place.",
              ],
              button: { label: "Open LN1", url: env.appUrl },
              footnote:
                "Need a hand? The docs at ln1.one/docs cover every step.",
            })
          ).catch((error) => console.error("Welcome email failed:", error));
        },
      },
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
