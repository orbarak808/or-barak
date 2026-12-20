/**
 * Takes are never lost: while a take records, its samples go to IndexedDB
 * every few seconds; when it ends, the finished WAV waits there until the
 * dev server has saved it to disk. After a reload or a crash the room
 * restores whatever is still here.
 */

const DB = "recording-room";
const VERSION = 1;

export type PendingTake = {
  id: string;
  /** "<collection>/<piece>" */
  piece: string;
  scene: number;
  wav: Blob;
  /** The marks JSON the server stores beside the WAV */
  marks: string;
  createdAt: number;
};

type LiveTake = {
  id: string;
  piece: string;
  scene: number;
  sampleRate: number;
  device?: string;
  recordedAt: string;
  marks: { id: string; text: string; frame: number }[];
};

type Chunk = { take: string; seq: number; data: Float32Array };

let opening: Promise<IDBDatabase> | null = null;

function db() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, VERSION);
    request.onupgradeneeded = () => {
      const d = request.result;
      d.createObjectStore("pending", { keyPath: "id" });
      d.createObjectStore("live", { keyPath: "id" });
      d.createObjectStore("chunks", { keyPath: ["take", "seq"] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}

function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function all<T>(request: IDBRequest) {
  return new Promise<T[]>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}

export async function putPending(take: PendingTake) {
  const tx = (await db()).transaction("pending", "readwrite");
  tx.objectStore("pending").put(take);
  await done(tx);
}

export async function listPending(piece: string) {
  const tx = (await db()).transaction("pending", "readonly");
  const list = await all<PendingTake>(tx.objectStore("pending").getAll());
  return list.filter((t) => t.piece === piece).sort((a, b) => a.createdAt - b.createdAt);
}

export async function deletePending(id: string) {
  const tx = (await db()).transaction("pending", "readwrite");
  tx.objectStore("pending").delete(id);
  await done(tx);
}

// --- a take while it records ---

export async function liveStart(take: LiveTake) {
  const tx = (await db()).transaction("live", "readwrite");
  tx.objectStore("live").put(take);
  await done(tx);
}

export async function liveMarks(id: string, marks: LiveTake["marks"]) {
  const tx = (await db()).transaction("live", "readwrite");
  const store = tx.objectStore("live");
  const request = store.get(id);
  request.onsuccess = () => {
    if (request.result) store.put({ ...(request.result as LiveTake), marks });
  };
  await done(tx);
}

export async function liveChunk(take: string, seq: number, data: Float32Array) {
  const tx = (await db()).transaction("chunks", "readwrite");
  tx.objectStore("chunks").put({ take, seq, data } satisfies Chunk);
  await done(tx);
}

/** Forgets a live take (its finished WAV is in `pending` by now) */
export async function liveEnd(id: string) {
  const tx = (await db()).transaction(["live", "chunks"], "readwrite");
  tx.objectStore("live").delete(id);
  tx.objectStore("chunks").delete(IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]));
  await done(tx);
}

/** Takes that were still recording when the page went away */
export async function recoverLive(piece: string) {
  const d = await db();
  const tx = d.transaction(["live", "chunks"], "readonly");
  const lives = (await all<LiveTake>(tx.objectStore("live").getAll())).filter((t) => t.piece === piece);
  const out: { take: LiveTake; samples: Float32Array }[] = [];
  for (const take of lives) {
    const read = d.transaction("chunks", "readonly");
    const chunks = await all<Chunk>(
      read.objectStore("chunks").getAll(IDBKeyRange.bound([take.id, 0], [take.id, Number.MAX_SAFE_INTEGER]))
    );
    const length = chunks.reduce((n, c) => n + c.data.length, 0);
    const samples = new Float32Array(length);
    let at = 0;
    for (const chunk of chunks.sort((a, b) => a.seq - b.seq)) {
      samples.set(chunk.data, at);
      at += chunk.data.length;
    }
    out.push({ take, samples });
  }
  return out;
}
