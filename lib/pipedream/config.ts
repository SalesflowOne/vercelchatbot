export function isPipedreamConfigured(): boolean {
  return Boolean(
    process.env.PIPEDREAM_CLIENT_ID &&
      process.env.PIPEDREAM_CLIENT_SECRET &&
      process.env.PIPEDREAM_PROJECT_ID &&
      process.env.PIPEDREAM_PROJECT_ENVIRONMENT
  );
}

export function getPipedreamProjectEnvironment():
  | "development"
  | "production"
  | undefined {
  const environment = process.env.PIPEDREAM_PROJECT_ENVIRONMENT;
  if (environment === "development" || environment === "production") {
    return environment;
  }
  return undefined;
}
