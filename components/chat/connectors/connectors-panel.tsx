"use client";

import type { Account, App } from "@pipedream/sdk/browser";
import { createFrontendClient } from "@pipedream/sdk/browser";
import { PlugIcon } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { getConnectedAccounts } from "@/app/(chat)/connectors/actions";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getPipedreamProjectEnvironment } from "@/lib/pipedream/config-public";
import { AppSelector } from "./app-selector";
import { ConnectedAccounts } from "./connected-accounts";

interface ConnectorsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConnectorsPanel({ open, onOpenChange }: ConnectorsPanelProps) {
  const { data: session } = useSession();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [appSelectorOpen, setAppSelectorOpen] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const data = await getConnectedAccounts();
      setAccounts(data);
    } catch {
      setAccounts([]);
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadAccounts();
    }
  }, [open, loadAccounts]);

  const connectApp = useCallback(
    (app: App) => {
      const userId = session?.user?.id;
      const appSlug = app.nameSlug;
      const environment = getPipedreamProjectEnvironment();

      if (!userId || !appSlug || !environment) {
        toast.error("Sign in to connect apps");
        return;
      }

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
        app: appSlug,
        onSuccess: () => {
          toast.success(`Connected ${app.name ?? appSlug}`);
          loadAccounts();
        },
        onError: (connectError) => {
          toast.error(connectError.message ?? "Failed to connect account");
        },
      });
    },
    [session?.user?.id, loadAccounts]
  );

  return (
    <>
      <Sheet onOpenChange={onOpenChange} open={open}>
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b px-4 py-4">
            <SheetTitle>Connectors</SheetTitle>
            <SheetDescription>
              Connect apps so the assistant can take action in Slack, Gmail,
              Notion, and thousands more via Pipedream.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium text-sm">Connected accounts</h3>
              <Button
                onClick={() => setAppSelectorOpen(true)}
                size="sm"
                type="button"
                variant="outline"
              >
                <PlugIcon className="size-3.5" />
                Add connector
              </Button>
            </div>

            {loadingAccounts ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : (
              <ConnectedAccounts
                accounts={accounts}
                onAccountDeleted={loadAccounts}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      <AppSelector
        onConnectApp={connectApp}
        onOpenChange={setAppSelectorOpen}
        open={appSelectorOpen}
      />
    </>
  );
}
