function required(name: string): string {
  const value = Bun.env[name];
  if (!value) {
    console.error(`${name} is not set. Define it in apps/api/.env.`);
    process.exit(1);
  }
  return value;
}

export const env = {
  port: Number(required("PORT")),
  mcpUrl: required("MCP_URL"),
  resendApiKey: required("RESEND_API_KEY"),
  emailFrom: required("EMAIL_FROM"),
  // Origin of the web app, for links to its pages.
  appUrl: new URL(required("BETTER_AUTH_URL")).origin,
  botToken: required("BOT_TOKEN"),
  botApiSecret: required("BOT_API_SECRET"),
  trustedOrigins: required("BETTER_AUTH_TRUSTED_ORIGINS")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
