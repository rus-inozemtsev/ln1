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
  trustedOrigins: required("BETTER_AUTH_TRUSTED_ORIGINS")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
