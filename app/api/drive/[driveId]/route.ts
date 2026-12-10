import { NextResponse } from "next/server";
import { cleanupExpired, getDb, MAX_ITEMS, normalizeId } from "@/lib/mongo";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ driveId: string }> },
) {
  const driveId = normalizeId((await params).driveId);
  if (!driveId) return NextResponse.json({ error: "Invalid drive ID" }, { status: 400 });

  try {
    await cleanupExpired(driveId);
    const { items } = await getDb();
    const docs = await items.find({ driveId }).sort({ createdAt: -1 }).toArray();
    return NextResponse.json({
      driveId,
      max: MAX_ITEMS,
      items: docs.map((d) => ({
        id: d._id,
        type: d.type,
        content: d.type === "text" ? d.content : undefined,
        filename: d.filename,
        mimeType: d.mimeType,
        size: d.size,
        createdAt: d.createdAt,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
