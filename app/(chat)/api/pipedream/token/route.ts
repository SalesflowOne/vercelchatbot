import { NextResponse } from "next/server";
import { auth } from "@/app/(auth)/auth";
import { getPipedreamClient } from "@/lib/pipedream/client";
import { isPipedreamConfigured } from "@/lib/pipedream/config";

export async function POST() {
  if (!isPipedreamConfigured()) {
    return NextResponse.json(
      { error: "Pipedream is not configured" },
      { status: 503 }
    );
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = await getPipedreamClient().tokens.create({
    externalUserId: session.user.id,
  });

  return NextResponse.json(token);
}
