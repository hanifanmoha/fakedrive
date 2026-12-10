import { NextResponse } from "next/server";
import { cleanupExpired, getDb, normalizeId } from "@/lib/mongo";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ driveId: string; itemId: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { driveId: rawDriveId, itemId } = await params;
  const driveId = normalizeId(rawDriveId);
  if (!driveId) return NextResponse.json({ error: "Invalid drive ID" }, { status: 400 });

  await cleanupExpired(driveId);
  const { items } = await getDb();
  const doc = await items.findOne({ driveId, _id: itemId });
  if (!doc || doc.type === "text")
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const download = new URL(req.url).searchParams.has("download");
  const name = encodeURIComponent(doc.filename || "file");
  return new Response(Buffer.from(doc.content, "base64"), {
    headers: {
      "Content-Type": doc.mimeType || "application/octet-stream",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${name}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
      "Cache-Control": "private, max-age=300",
    },
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { driveId: rawDriveId, itemId } = await params;
  const driveId = normalizeId(rawDriveId);
  if (!driveId) return NextResponse.json({ error: "Invalid drive ID" }, { status: 400 });

  await cleanupExpired(driveId);
  const { items } = await getDb();
  await items.deleteOne({ driveId, _id: itemId });
  return NextResponse.json({ ok: true });
}
