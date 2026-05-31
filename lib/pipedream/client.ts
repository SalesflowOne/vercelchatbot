import "server-only";

import { PipedreamClient } from "@pipedream/sdk";
import {
  getPipedreamProjectEnvironment,
  isPipedreamConfigured,
} from "./config";

let pipedreamClient: PipedreamClient | undefined;

export function getPipedreamClient(): PipedreamClient {
  if (!isPipedreamConfigured()) {
    throw new Error("Pipedream is not configured");
  }

  if (!pipedreamClient) {
    pipedreamClient = new PipedreamClient();
  }

  return pipedreamClient;
}

export async function getPipedreamMcpHeaders(externalUserId: string) {
  const accessToken = await getPipedreamClient().rawAccessToken;
  const environment = getPipedreamProjectEnvironment();

  return {
    Authorization: `Bearer ${accessToken}`,
    "x-pd-project-id": process.env.PIPEDREAM_PROJECT_ID ?? "",
    "x-pd-environment": environment ?? "production",
    "x-pd-external-user-id": externalUserId,
    "x-pd-tool-mode": "full-config",
    "x-pd-app-discovery": "true",
  };
}
