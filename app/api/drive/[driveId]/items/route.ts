import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import {
  cleanupExpired,
  getDb,
  ItemDoc,
  MAX_FILE_BYTES,
  MAX_ITEMS,
  normalizeId,
} from "@/lib/mongo";

export const dynamic = "force-dynamic";

const MAX_TEXT_BYTES = 15 * 1024 * 1024;

const err = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ driveId: string }> },
) {
  const driveId = normalizeId((await params).driveId);
  if (!driveId) return err("Invalid drive ID", 400);

  // Parse and validate before reserving a slot.
  let doc: Omit<ItemDoc, "_id" | "driveId" | "createdAt">;
  try {
    const ctype = req.headers.get("content-type") || "";
    if (ctype.includes("multipart/form-data")) {
      const file = (await req.formData()).get("file");
      if (!(file instanceof File)) return err("Missing file", 400);
      if (file.size > MAX_FILE_BYTES)
        return err(
          `File too large (max ${MAX_FILE_BYTES / 1024 / 1024} MB)`,
          413,
        );
      if (file.size === 0) return err("File is empty", 400);
      const mimeType = file.type || "application/octet-stream";
      doc = {
        type: mimeType.startsWith("image/") ? "image" : "file",
        content: Buffer.from(await file.arrayBuffer()).toString("base64"),
        filename: file.name || "file",
        mimeType,
        size: file.size,
      };
    } else {
      const body = await req.json();
      const text = typeof body?.text === "string" ? body.text : "";
      if (!text.trim()) return err("Text is empty", 400);
      const size = Buffer.byteLength(text);
      if (size > MAX_TEXT_BYTES) return err("Text too large (max 15 MB)", 413);
      doc = { type: "text", content: text, size };
    }
  } catch {
    return err("Invalid request", 400);
  }

  try {
    await cleanupExpired(driveId);
    const { items } = await getDb();
    if ((await items.countDocuments({ driveId })) >= MAX_ITEMS) {
      return err("Drive is full (10/10)", 409);
    }

    const itemId = randomUUID();
    await items.insertOne({
      ...doc,
      _id: itemId,
      driveId,
      createdAt: new Date(),
    });
    return NextResponse.json({ id: itemId }, { status: 201 });
  } catch {
    return err("Database error", 500);
  }
}
