"use client";

import { createFrontendClient } from "@pipedream/sdk/browser";
import { PlugIcon } from "lucide-react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useMemo, useState } from "react";
import { getConnectedAccountById } from "@/app/(chat)/connectors/actions";
import { Button } from "@/components/ui/button";
import { getPipedreamProjectEnvironment } from "@/lib/pipedream/config-public";

const CONNECT_LINK_REGEX =
  /https:\/\/pipedream\.com\/_static\/connect\.html[^\s]*/;

function extractConnectParams(output: unknown): {
  token?: string;
  app?: string;
  appId?: string;
} {
  const text = extractOutputText(output);
  if (!text) {
    return {};
  }

  const linkMatch = text.match(CONNECT_LINK_REGEX);
  if (!linkMatch) {
    return {};
  }

  const params = new URL(linkMatch[0]).searchParams;
  return {
    token: params.get("token") ?? undefined,
    app: params.get("app") ?? undefined,
  };
}

function extractOutputText(output: unknown): string | undefined {
  if (!output || typeof output !== "object") {
    return undefined;
  }

  const record = output as Record<string, unknown>;
  const content = record.content;
  if (!Array.isArray(content) || content.length === 0) {
    return undefined;
  }

  const first = content[0];
  if (!first || typeof first !== "object") {
    return undefined;
  }

  const text = (first as Record<string, unknown>).text;
  return typeof text === "string" ? text : undefined;
}

function extractAppId(output: unknown): string | undefined {
  if (!output || typeof output !== "object") {
    return undefined;
  }

  const record = output as Record<string, unknown>;
  const content = record.content;
  if (!Array.isArray(content) || content.length === 0) {
    return undefined;
  }

  const first = content[0];
  if (!first || typeof first !== "object") {
    return undefined;
  }

  const hashid = (first as Record<string, unknown>).hashid;
  return typeof hashid === "string" ? hashid : undefined;
}

export function PipedreamToolOutput({ output }: { output: unknown }) {
  const { data: session } = useSession();
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const connectParams = useMemo(() => extractConnectParams(output), [output]);
  const appId = useMemo(() => extractAppId(output), [output]);
  const outputText = useMemo(() => extractOutputText(output), [output]);

  if (!connectParams.app || !connectParams.token) {
    if (!outputText) {
      return (
        <pre className="overflow-auto rounded-md bg-muted p-3 text-xs">
          {JSON.stringify(output, null, 2)}
        </pre>
      );
    }

    return <p className="whitespace-pre-wrap text-sm">{outputText}</p>;
  }

  const userId = session?.user?.id;
  const environment = getPipedreamProjectEnvironment();

  const connectAccount = () => {
    if (!userId || !environment || !connectParams.app || !connectParams.token) {
      return;
    }

    setIsConnecting(true);

    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const client = createFrontendClient({
      projectEnvironment: environment,
      externalUserId: userId,
      tokenCallback: async () => {
        const response = await fetch(`${base}/api/pipedream/token`, {
          method: "POST",
        });
        if (!response.ok) {
          throw new Error("Failed to create connect token");
        }
        return response.json();
      },
    });

    client.connectAccount({
      app: connectParams.app,
      token: connectParams.token,
      onSuccess: async ({ id: accountId }) => {
        setIsConnected(true);
        await getConnectedAccountById(accountId);
        setIsConnecting(false);
      },
      onError: () => {
        setIsConnecting(false);
      },
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
      <div className="flex items-center gap-3">
        {appId ? (
          <Image
            alt=""
            className="size-10 rounded-md bg-background object-contain p-1.5"
            height={40}
            src={`https://pipedream.com/s.v0/${appId}/logo/48`}
            width={40}
          />
        ) : null}
        <div>
          <p className="font-medium text-sm">Connect your account</p>
          <p className="text-muted-foreground text-xs">
            This action needs access to {connectParams.app}. Connect to
            continue.
          </p>
        </div>
      </div>
      <Button
        disabled={isConnecting || isConnected || !userId}
        onClick={connectAccount}
        size="sm"
        type="button"
      >
        <PlugIcon className="size-3.5" />
        {isConnected
          ? "Connected"
          : isConnecting
            ? "Connecting…"
            : "Connect account"}
      </Button>
    </div>
  );
}
