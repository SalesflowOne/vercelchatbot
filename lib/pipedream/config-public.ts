export function getPipedreamProjectEnvironment():
  | "development"
  | "production"
  | undefined {
  const environment = process.env.NEXT_PUBLIC_PIPEDREAM_PROJECT_ENVIRONMENT;

  if (environment === "development" || environment === "production") {
    return environment;
  }

  return undefined;
}

export function isPipedreamEnabledInBrowser(): boolean {
  return Boolean(getPipedreamProjectEnvironment());
}
