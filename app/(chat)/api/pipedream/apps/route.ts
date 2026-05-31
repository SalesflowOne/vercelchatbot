import { NextResponse } from "next/server";
import { auth } from "@/app/(auth)/auth";
import { getPipedreamClient } from "@/lib/pipedream/client";
import { isPipedreamConfigured } from "@/lib/pipedream/config";

export async function GET(request: Request) {
  if (!isPipedreamConfigured()) {
    return NextResponse.json(
      { error: "Pipedream is not configured" },
      { status: 503 }
    );
  }

  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") ?? "";
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10)
  );
  const pageSize = Math.max(
    1,
    Number.parseInt(searchParams.get("pageSize") ?? "15", 10)
  );
  const limit = Math.min(page * pageSize, 100);

  const response = await getPipedreamClient().apps.list({
    limit,
    q: search.trim(),
    sortKey: "featured_weight",
    sortDirection: "desc",
  });

  return NextResponse.json(response);
}
