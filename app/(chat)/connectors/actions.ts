"use server";

import type { Account } from "@pipedream/sdk/browser";
import { auth } from "@/app/(auth)/auth";
import { getPipedreamClient } from "@/lib/pipedream/client";
import { isPipedreamConfigured } from "@/lib/pipedream/config";

export async function getConnectedAccounts(): Promise<Account[]> {
  if (!isPipedreamConfigured()) {
    return [];
  }

  const session = await auth();
  const externalUserId = session?.user?.id;
  if (!externalUserId) {
    return [];
  }

  try {
    const response = await getPipedreamClient().accounts.list({
      externalUserId,
    });

    if (response?.data && Array.isArray(response.data)) {
      return response.data;
    }

    return [];
  } catch {
    return [];
  }
}

export async function deleteConnectedAccount(accountId: string): Promise<void> {
  if (!isPipedreamConfigured()) {
    throw new Error("Pipedream is not configured");
  }

  const session = await auth();
  const externalUserId = session?.user?.id;
  if (!externalUserId) {
    throw new Error("User not authenticated");
  }

  const pd = getPipedreamClient();
  const accounts = await pd.accounts.list({ externalUserId });
  const accountBelongsToUser = accounts?.data?.some(
    (account) => account.id === accountId
  );

  if (!accountBelongsToUser) {
    throw new Error("Account not found or not owned by user");
  }

  await pd.accounts.delete(accountId);
}

export async function getConnectedAccountById(
  accountId: string
): Promise<Account | null> {
  if (!isPipedreamConfigured()) {
    return null;
  }

  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  try {
    const account = await getPipedreamClient().accounts.retrieve(accountId);
    if (account && account.externalId === session.user.id) {
      return account;
    }
    return null;
  } catch {
    return null;
  }
}
