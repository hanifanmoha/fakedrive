"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getDefaultDriveId, isValidId } from "@/lib/client";
import Topbar from "../Topbar";

interface Item {
  id: string;
  type: "text" | "image" | "file";
  content?: string;
  filename?: string;
  mimeType?: string;
  size?: number;
  createdAt: string;
}

const MAX = 10;
const TTL_MS = 60 * 60 * 1000;

function fmtSize(n = 0) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function timeLeft(createdAt: string) {
  const ms = new Date(createdAt).getTime() + TTL_MS - Date.now();
  return `${Math.max(1, Math.ceil(ms / 60000))} min left`;
}

export default function DriveView({
  driveId,
  valid,
  maxFileSizeMb,
}: {
  driveId: string;
  valid: boolean;
  maxFileSizeMb: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState("");
  const [goto, setGoto] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const api = `/api/drive/${driveId}`;

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setItems(data.items);
      setLoaded(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [api]);

  useEffect(() => {
    if (!valid) return;
    refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [valid, refresh]);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 1500);
  };

  async function send(init: RequestInit) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${api}/items`, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      await refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const sendText = async (t: string) => {
    if (!t.trim()) return;
    const ok = await send({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: t }),
    });
    if (ok) setText("");
  };

  const sendFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      if (!(await send({ method: "POST", body: fd }))) break;
    }
  };

  async function remove(id: string) {
    try {
      const res = await fetch(`${api}/items/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete item");
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function goToDefaultDrive() {
    router.push(`/${getDefaultDriveId()}`);
  }

  async function copy(value: string, msg = "Copied") {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    flash(msg);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) sendFiles(e.dataTransfer.files);
    else {
      const t = e.dataTransfer.getData("text/plain");
      if (t) sendText(t);
    }
  }

  function onPaste(e: React.ClipboardEvent) {
    if (e.clipboardData.files.length) {
      e.preventDefault();
      sendFiles(e.clipboardData.files);
    }
  }

  function openDrive(e: React.FormEvent) {
    e.preventDefault();
    const id = goto.trim();
    if (!isValidId(id)) {
      setError("Drive ID must be 8 letters/numbers");
      return;
    }
    router.push(`/${id.toLowerCase()}`);
  }

  if (!valid) {
    return (
      <>
        <Topbar />
        <main className="wrap">
          <h1 style={{ margin: 0, fontSize: 24 }}>Invalid drive ID</h1>
          <p style={{ margin: 0, color: "var(--fg-muted)" }}>Drive IDs must be 8 letters or numbers.</p>
          {error && <div className="error">{error}</div>}
          <div className="row">
            <button className="primary" onClick={goToDefaultDrive}>Go to my drive</button>
          </div>
        </main>
      </>
    );
  }

  const full = items.length >= MAX;

  return (
    <>
    <Topbar
      driveId={driveId}
      right={
        <button className="sm ghost" onClick={goToDefaultDrive}>
          My drive
        </button>
      }
    />
    <main className="wrap">
      <section className="hero">
        <div>
          <div className="label">Drive</div>
          <h1 className="id">{driveId}</h1>
        </div>
        <div className="count">
          <div className="label">Items</div>
          <strong>
            {items.length}/{MAX}
          </strong>
          <div className={`meter${full ? " full" : ""}`}>
            <span style={{ width: `${(items.length / MAX) * 100}%` }} />
          </div>
        </div>
      </section>

      <div className="row">
        <button
          className="primary"
          onClick={() => copy(`${location.origin}/${driveId}`, "URL copied")}
        >
          Copy URL
        </button>
        <button onClick={refresh}>Refresh</button>
      </div>

      <form className="row" onSubmit={openDrive}>
        <input
          value={goto}
          onChange={(e) => setGoto(e.target.value)}
          placeholder="Open another drive ID"
          maxLength={8}
          autoCapitalize="none"
        />
        <button type="submit">Open</button>
      </form>

      <div
        className={`drop${dragging ? " active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <aside className="input-notes" role="note" aria-label="Important information">
          <p>Items are removed after 1 hour and cannot be recovered.</p>
          <p>Maximum 10 items. Files can be up to {maxFileSizeMb} MB each.</p>
          <p>This drive is not secure. Do not send sensitive information.</p>
        </aside>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={onPaste}
          placeholder="Type or paste text, or drop files here"
          rows={4}
        />
        <div className="row">
          <button
            className="primary"
            disabled={busy || full || !text.trim()}
            onClick={() => sendText(text)}
          >
            Add text
          </button>
          <button disabled={busy || full} onClick={() => fileRef.current?.click()}>
            Choose files
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) sendFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {full && <div className="note">Drive is full. Delete an item to add more.</div>}

      <h2 className="section-title">
        Files &amp; text
        <span className="label" style={{ textTransform: "none", letterSpacing: 0 }}>
          Auto-refreshes
        </span>
      </h2>

      <ul className="items">
        {loaded && items.length === 0 && <li className="empty">Nothing here yet. Items expire after 1 hour.</li>}
        {items.map((it) => (
          <li key={it.id}>
            <div className="meta">
              <span className="meta-main">
                <span className="badge">{it.type}</span>
                {it.filename && <span className="filename">{it.filename}</span>}
                <span>{fmtSize(it.size)}</span>
              </span>
              <span className="time">{timeLeft(it.createdAt)}</span>
            </div>
            {it.type === "text" && <pre>{it.content}</pre>}
            {it.type === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${api}/items/${it.id}`} alt={it.filename} />
            )}
            <div className="row">
              {it.type === "text" && (
                <button className="sm" onClick={() => copy(it.content || "")}>Copy</button>
              )}
              {it.type !== "text" && (
                <a className="btn sm" href={`${api}/items/${it.id}?download=1`}>
                  Download
                </a>
              )}
              <button className="sm danger" onClick={() => remove(it.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
    </>
  );
}
