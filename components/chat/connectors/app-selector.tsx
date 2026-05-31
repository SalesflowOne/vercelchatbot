"use client";

import type { App, ListAppsResponse } from "@pipedream/sdk/browser";
import { Loader2, PlugIcon, SearchIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ROWS_PER_PAGE = 5;
const BREAKPOINT_MD = 768;
const BREAKPOINT_SM = 640;

interface AppSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAppSelect?: (app: App) => void;
  onConnectApp?: (app: App) => void;
}

export function AppSelector({
  open,
  onOpenChange,
  onAppSelect,
  onConnectApp,
}: AppSelectorProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [apps, setApps] = useState<App[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(15);
  const [windowWidth, setWindowWidth] = useState(
    typeof window === "undefined" ? 0 : window.innerWidth
  );

  const totalPages = Math.ceil(total / pageSize);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    let columns = 1;
    if (windowWidth >= BREAKPOINT_MD) {
      columns = 3;
    } else if (windowWidth >= BREAKPOINT_SM) {
      columns = 2;
    }
    setPageSize(columns * ROWS_PER_PAGE);
  }, [windowWidth]);

  const fetchInitialApps = useCallback(async () => {
    setLoading(true);
    setError(null);

    const fetchApps = async (
      searchTerm: string,
      pageNum: number,
      size: number
    ): Promise<ListAppsResponse | null> => {
      const params = new URLSearchParams({
        search: searchTerm,
        page: pageNum.toString(),
        pageSize: size.toString(),
      });

      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const response = await fetch(`${base}/api/pipedream/apps?${params}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Failed to load apps: ${response.status}`);
      }

      return (await response.json()) as ListAppsResponse;
    };

    try {
      const res = await fetchApps(search, 1, pageSize);

      if (!res?.data || !Array.isArray(res.data)) {
        setError("Invalid response from server");
        setApps([]);
        setTotal(0);
        return;
      }

      setApps(res.data);
      setTotal(res.pageInfo?.totalCount ?? res.data.length);
      setPage(1);
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Failed to fetch apps"
      );
      setApps([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [search, pageSize]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const timeout = setTimeout(() => {
      fetchInitialApps();
    }, 300);

    return () => clearTimeout(timeout);
  }, [open, fetchInitialApps]);

  const loadMore = async () => {
    if (page >= totalPages || loading) {
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        page: (page + 1).toString(),
        pageSize: pageSize.toString(),
      });
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const response = await fetch(`${base}/api/pipedream/apps?${params}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`Failed to load apps: ${response.status}`);
      }
      const res = (await response.json()) as ListAppsResponse;
      if (res?.data) {
        setApps((prev) => [...prev, ...res.data]);
        setPage((prev) => prev + 1);
      }
    } catch {
      setError("Failed to load more apps");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col gap-0 p-0">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle>Connect an app</DialogTitle>
          <DialogDescription>
            Browse 3,000+ integrations. Connect an account or mention an app in
            chat.
          </DialogDescription>
        </DialogHeader>

        <div className="border-b px-4 py-3">
          <div className="relative">
            <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search apps (Slack, Gmail, Notion…)"
              value={search}
            />
            {search ? (
              <Button
                className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
                onClick={() => setSearch("")}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <XIcon className="size-3.5" />
                <span className="sr-only">Clear search</span>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {error ? <p className="text-destructive text-sm">{error}</p> : null}

          {loading && apps.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : null}

          {!loading && apps.length === 0 && !error ? (
            <p className="py-8 text-center text-muted-foreground text-sm">
              No apps found. Try a different search.
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {apps.map((app) => (
              <div
                className="flex flex-col gap-2 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                key={app.id ?? app.nameSlug}
              >
                <div className="flex items-center gap-2">
                  {app.id ? (
                    <Image
                      alt=""
                      className="size-8 rounded-md bg-muted object-contain p-1"
                      height={32}
                      src={`https://pipedream.com/s.v0/${app.id}/logo/48`}
                      width={32}
                    />
                  ) : (
                    <div className="flex size-8 items-center justify-center rounded-md bg-muted font-medium text-xs">
                      {app.name?.charAt(0) ?? "?"}
                    </div>
                  )}
                  <span className="truncate font-medium text-sm">
                    {app.name}
                  </span>
                </div>
                <div className="flex gap-1">
                  {onAppSelect ? (
                    <Button
                      className="h-7 flex-1 text-xs"
                      onClick={() => {
                        onAppSelect(app);
                        onOpenChange(false);
                      }}
                      size="sm"
                      type="button"
                      variant="secondary"
                    >
                      Use in chat
                    </Button>
                  ) : null}
                  {onConnectApp && app.nameSlug ? (
                    <Button
                      className={cn("h-7 text-xs", onAppSelect && "flex-1")}
                      onClick={() => onConnectApp(app)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <PlugIcon className="size-3" />
                      Connect
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {page < totalPages ? (
            <div className="mt-4 flex justify-center">
              <Button
                disabled={loading}
                onClick={loadMore}
                size="sm"
                type="button"
                variant="outline"
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  "Load more"
                )}
              </Button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
