import { env } from "@/lib/env";

/** Sends an email through the Resend HTTP API. Throws when Resend rejects it. */
export async function sendEmail(to: string, subject: string, html: string) {
  // Tests run with the real .env, and their users have made-up addresses.
  if (Bun.env.NODE_ENV === "test") {
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: env.emailFrom, to, subject, html }),
  });
  if (!res.ok) {
    throw new Error(`Resend ${res.status}: ${await res.text()}`);
  }
}
