# FakeDrive

FakeDrive is a small, unauthenticated shared drive for moving text and files
between devices. Each drive has an 8-character, case-insensitive ID. Items are
stored in MongoDB and expire one hour after creation.

## Requirements

- Node.js version from `.nvmrc` (use `nvm install` and `nvm use`)
- Docker Compose

## Run locally

```sh
nvm install
nvm use
docker compose up -d
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root page generates a
default 8-character drive ID the first time it is opened and remembers it in
browser storage. Entering any valid ID opens that drive, whether or not it
currently contains items; there is no separate drive creation step.

To stop MongoDB:

```sh
docker compose down
```

The database is stored in the `mongo_data` Docker volume and remains available
after stopping the container. To delete that volume and its data, explicitly
run `docker compose down -v`.

## Configuration

Copy `.env.example` to `.env.local` and adjust:

| Variable | Default | Description |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://localhost:27017/fakedrive` | MongoDB connection string |
| `MAX_FILE_SIZE_MB` | `5` | Maximum uploaded file size |

Only FakeDrive Item documents are stored in the `fakedrive_items` MongoDB
collection. `driveId` groups items; no separate Drive record is stored.
Uploaded file contents are stored as Base64. Text items are limited to 15 MB
to stay within MongoDB's per-document size limit. Each drive holds at most 10
active items. The server checks capacity before inserting; simultaneous
requests can race and briefly exceed that limit.

## Upgrade stored data

The app automatically migrates the saved default drive ID in browser storage
from prior key names. To update an existing FakeDrive database's item field
from `inboxId` to `driveId`, run this once:

```sh
mongosh "mongodb://localhost:27017/fakedrive" --eval '
const items = db.fakedrive_items;
items.updateMany({ inboxId: { $exists: true } }, { $rename: { inboxId: "driveId" } });
const oldIndex = items.getIndexes().find((index) => index.name === "inboxId_1_createdAt_1");
if (oldIndex) items.dropIndex(oldIndex.name);
items.createIndex({ driveId: 1, createdAt: 1 });
'
```

This keeps existing item IDs and content unchanged.

## Expiration and cleanup

Drive reads and uploads remove expired items from that drive. To trigger a
global cleanup of every item older than one hour, call:

```sh
curl -X POST http://localhost:3000/api/cleanup
```

The response contains the number of deleted items. This endpoint does not run
automatically; it can be called by an operator or an external scheduler. It
only removes items whose creation time is more than one hour old.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/drive/{driveId}` | Read items for any valid ID and clean up expired items |
| `POST` | `/api/drive/{driveId}/items` | Add text JSON or a multipart `file` |
| `GET` | `/api/drive/{driveId}/items/{itemId}` | Preview a file or image |
| `GET` | `/api/drive/{driveId}/items/{itemId}?download=1` | Download a file |
| `DELETE` | `/api/drive/{driveId}/items/{itemId}` | Delete an item |
| `POST` | `/api/cleanup` | Remove expired items from all drives |

## Build and run

```sh
npm run build
npm start
```
