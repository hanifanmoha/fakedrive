import { NextResponse } from "next/server";
import { cleanupAllExpired, TTL_MS } from "@/lib/mongo";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const deletedCount = await cleanupAllExpired();
    return NextResponse.json({
      deletedCount,
      olderThanMs: TTL_MS,
    });
  } catch {
    return NextResponse.json({ error: "Cleanup failed" }, { status: 500 });
  }
}
