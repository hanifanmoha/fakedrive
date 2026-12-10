import { MongoClient, Collection } from "mongodb";

export interface ItemDoc {
  _id: string;
  driveId: string;
  type: "text" | "image" | "file";
  content: string; // text or Base64
  filename?: string;
  mimeType?: string;
  size?: number;
  createdAt: Date;
}

export const MAX_ITEMS = 10;
export const TTL_MS = 60 * 60 * 1000;
const configuredFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB);
export const MAX_FILE_SIZE_MB =
  Number.isFinite(configuredFileSizeMb) && configuredFileSizeMb > 0
    ? configuredFileSizeMb
    : 5;
export const MAX_FILE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/fakedrive";

type Db = { items: Collection<ItemDoc> };
const g = globalThis as unknown as { _mongo?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!g._mongo) {
    const p = (async () => {
      const client = await new MongoClient(uri).connect();
      const db = client.db();
      const items = db.collection<ItemDoc>("fakedrive_items");
      await items.createIndex({ driveId: 1, createdAt: 1 });
      await items.createIndex({ createdAt: 1 });
      return { items };
    })();
    p.catch(() => {
      if (g._mongo === p) g._mongo = undefined;
    });
    g._mongo = p;
  }
  return g._mongo;
}

export function normalizeId(id: string): string | null {
  const v = id.toLowerCase();
  return /^[a-z0-9]{8}$/.test(v) ? v : null;
}

/** Removes expired items from one drive. */
export async function cleanupExpired(driveId: string) {
  const { items } = await getDb();
  const cutoff = new Date(Date.now() - TTL_MS);
  await items.deleteMany({ driveId, createdAt: { $lt: cutoff } });
}

/** Removes expired items from every drive. */
export async function cleanupAllExpired(): Promise<number> {
  const { items } = await getDb();
  const cutoff = new Date(Date.now() - TTL_MS);
  const result = await items.deleteMany({ createdAt: { $lt: cutoff } });
  return result.deletedCount;
}
