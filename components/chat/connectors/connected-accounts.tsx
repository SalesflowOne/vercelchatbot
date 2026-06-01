"use client";

import type { Account } from "@pipedream/sdk/browser";
import { Loader2, Trash2Icon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { deleteConnectedAccount } from "@/app/(chat)/connectors/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface ConnectedAccountsProps {
  accounts: Account[];
  onAccountDeleted?: () => void;
}

export function ConnectedAccounts({
  accounts,
  onAccountDeleted,
}: ConnectedAccountsProps) {
  const [accountToDelete, setAccountToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!accountToDelete) {
      return;
    }

    try {
      setIsDeleting(accountToDelete);
      await deleteConnectedAccount(accountToDelete);
      onAccountDeleted?.();
    } catch {
      setError("Failed to delete account. Please try again.");
    } finally {
      setIsDeleting(null);
      setAccountToDelete(null);
    }
  };

  if (error) {
    return <p className="text-destructive text-sm">{error}</p>;
  }

  if (!accounts.length) {
    return (
      <p className="text-muted-foreground text-sm">
        No connected accounts yet. Connect an app to let the assistant use it on
        your behalf.
      </p>
    );
  }

  const sortedAccounts = [...accounts].sort((a, b) => {
    const appCompare = (a.app?.name ?? "").localeCompare(b.app?.name ?? "");
    if (appCompare !== 0) {
      return appCompare;
    }
    return (a.name ?? "").localeCompare(b.name ?? "");
  });

  return (
    <>
      <div className="flex flex-col gap-2">
        {sortedAccounts.map((account) => (
          <div
            className="flex items-start justify-between gap-3 rounded-lg border p-3"
            key={account.id}
          >
            <div className="flex min-w-0 items-start gap-3">
              {account.app?.imgSrc ? (
                <Image
                  alt=""
                  className="size-10 shrink-0 rounded-md bg-muted object-contain p-1.5"
                  height={40}
                  src={account.app.imgSrc}
                  width={40}
                />
              ) : (
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted font-medium">
                  {account.app?.name?.charAt(0).toUpperCase() ?? "?"}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-medium text-sm">
                  {account.app?.name}
                </p>
                <p className="truncate text-muted-foreground text-xs">
                  {account.name ?? "Connected account"}
                </p>
              </div>
            </div>
            <Button
              aria-label="Delete connected account"
              className="shrink-0"
              onClick={() => setAccountToDelete(account.id)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Trash2Icon className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <AlertDialog
        onOpenChange={(isOpen) => !isOpen && setAccountToDelete(null)}
        open={Boolean(accountToDelete)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete connected account?</AlertDialogTitle>
            <AlertDialogDescription>
              The assistant will no longer be able to use this account. You can
              reconnect it anytime.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={Boolean(isDeleting)}
              onClick={handleDelete}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
