import { describe, expect, it, vi } from "vitest";
import { createDocStore, type DocBackend, type DocChange, type DocData, type QuerySnapshot } from "../src/playground/docstore";

function entry<K, V>(map: Map<K, V>, key: K, make: () => V): V {
  let value = map.get(key);
  if (value === undefined) {
    value = make();
    map.set(key, value);
  }
  return value;
}

function memoryBackend(seed: Record<string, Record<string, DocData>> = {}) {
  const tables = new Map(Object.entries(seed).map(([name, docs]) => [name, new Map(Object.entries(docs))]));
  const watchers = new Map<string, Set<(change: DocChange) => void>>();
  const table = (name: string) => entry(tables, name, () => new Map<string, DocData>());
  const push = (name: string, change: DocChange) => watchers.get(name)?.forEach((notify) => notify(change));
  const limits: Array<number | undefined> = [];
  let stops = 0;

  const backend: DocBackend = {
    async list(name, limit) {
      limits.push(limit);
      return [...table(name)].slice(0, limit).map(([id, data]) => ({ id, data }));
    },
    async read(name, id) {
      const data = table(name).get(id);
      return data ? { id, data } : null;
    },
    async write(name, id, data) {
      table(name).set(id, data);
      push(name, { kind: "put", row: { id, data } });
    },
    async remove(name, id) {
      if (table(name).delete(id)) push(name, { kind: "remove", id });
    },
    watch(name, onChange) {
      const listeners = entry(watchers, name, () => new Set<(change: DocChange) => void>());
      listeners.add(onChange);
      return () => {
        stops += 1;
        listeners.delete(onChange);
      };
    },
  };
  return { backend, push, limits, stops: () => stops };
}

const view = (snapshot: QuerySnapshot) => Object.fromEntries(snapshot.docs.map((doc) => [doc.id, doc.data()]));
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("playground document store", () => {
  it("writes, reads and deletes one document", async () => {
    const { backend } = memoryBackend();
    const ref = createDocStore(backend).collection("players").doc("u1");
    expect((await ref.get()).exists).toBe(false);
    await ref.set({ name: "Ada", pts: 40 });
    const saved = await ref.get();
    expect([saved.exists, saved.id, saved.data()]).toEqual([true, "u1", { name: "Ada", pts: 40 }]);
    await ref.delete();
    expect((await ref.get()).exists).toBe(false);
  });

  it("delivers the current documents first, marked as coming from the server", async () => {
    const { backend, limits } = memoryBackend({ players: { u1: { pts: 10 }, u2: { pts: 25 } } });
    const seen: QuerySnapshot[] = [];
    createDocStore(backend).collection("players").limit(1000).onSnapshot((snapshot) => seen.push(snapshot));
    await settle();
    expect(seen.map(view)).toEqual([{ u1: { pts: 10 }, u2: { pts: 25 } }]);
    expect(seen[0].docs.every((doc) => doc.exists)).toBe(true);
    expect(seen[0].metadata.fromCache).toBe(false);
    expect(limits).toEqual([1000]);
  });

  it("sends the whole collection again after each change", async () => {
    const { backend } = memoryBackend({ pos: { u1: { x: 1 } } });
    const store = createDocStore(backend);
    const seen: QuerySnapshot[] = [];
    store.collection("pos").onSnapshot((snapshot) => seen.push(snapshot));
    await settle();
    await store.collection("pos").doc("u2").set({ x: 5 });
    await store.collection("pos").doc("u1").delete();
    expect(seen.map(view)).toEqual([{ u1: { x: 1 } }, { u1: { x: 1 }, u2: { x: 5 } }, { u2: { x: 5 } }]);
  });

  it("keeps a change that arrives before the first listing", async () => {
    const { backend, push } = memoryBackend({ blocks: { v2_1_1_1: { b: 3 } } });
    const seen: QuerySnapshot[] = [];
    createDocStore(backend).collection("blocks").onSnapshot((snapshot) => seen.push(snapshot));
    push("blocks", { kind: "put", row: { id: "v2_2_2_2", data: { b: 7 } } });
    expect(seen).toHaveLength(0);
    await settle();
    expect(seen.map(view)).toEqual([{ v2_1_1_1: { b: 3 }, v2_2_2_2: { b: 7 } }]);
  });

  it("stays quiet after the listener is removed", async () => {
    const { backend, push, stops } = memoryBackend({ chat: { u1: { m: [] } } });
    const next = vi.fn();
    const stop = createDocStore(backend).collection("chat").onSnapshot(next);
    await settle();
    stop();
    push("chat", { kind: "remove", id: "u1" });
    expect(next).toHaveBeenCalledTimes(1);
    expect(stops()).toBe(1);
  });

  it("reports a failed listing to the error callback", async () => {
    const { backend } = memoryBackend();
    backend.list = () => Promise.reject(new Error("offline"));
    const next = vi.fn();
    const fail = vi.fn();
    const stop = createDocStore(backend).collection("players").onSnapshot(next, fail);
    await settle();
    stop();
    expect(next).not.toHaveBeenCalled();
    expect(fail).toHaveBeenCalledWith(expect.objectContaining({ message: "offline" }));
  });

  it("turns a write the backend refuses into a rejected promise", async () => {
    const { backend } = memoryBackend();
    backend.write = () => {
      throw new Error("denied");
    };
    await expect(createDocStore(backend).collection("chat").doc("u1").set({ m: [] })).rejects.toThrow("denied");
  });

  it("hands out copies, so a reader cannot change what is stored", async () => {
    const { backend } = memoryBackend({ players: { u1: { pts: 10 } } });
    const ref = createDocStore(backend).collection("players").doc("u1");
    const copy = (await ref.get()).data();
    if (copy) copy.pts = 999;
    expect((await ref.get()).data()).toEqual({ pts: 10 });
  });

  it("keeps live snapshots within the requested limit", async () => {
    const { backend } = memoryBackend({ players: { u1: { pts: 10 } } });
    const store = createDocStore(backend);
    const seen: QuerySnapshot[] = [];
    const stop = store.collection("players").limit(1).onSnapshot(s => seen.push(s));
    await settle();
    await store.collection("players").doc("u2").set({ pts: 20 });
    expect(seen.map(s => s.docs.length)).toEqual([1, 1]);
    await store.collection("players").doc("u1").delete();
    expect(view(seen[seen.length - 1]!)).toEqual({ u2: { pts: 20 } });
    stop();
  });
  it("refills a limited snapshot from rows present before subscription", async () => {
    const { backend } = memoryBackend({ players: { a: {}, b: { pts: 3 } } });
    const store = createDocStore(backend);
    const seen: QuerySnapshot[] = [];
    const stop = store.collection("players").limit(1).onSnapshot(s => seen.push(s));
    await settle();
    await store.collection("players").doc("a").delete();
    expect(seen.map(view)).toEqual([{ a: {} }, { b: { pts: 3 } }]);
    stop();
  });
});

it("retries a failed snapshot without emitting a partial world and cancels on stop", async () => {
  vi.useFakeTimers();
  try {
    const { backend, push } = memoryBackend({ blocks: { existing: { b: 1 } } });
    const list = vi.spyOn(backend, "list").mockRejectedValueOnce(new Error("offline"));
    const snapshots: QuerySnapshot[] = [];
    const blocks = createDocStore(backend).collection("blocks");
    const stop = blocks.onSnapshot(s => snapshots.push(s));
    push("blocks", { kind: "put", row: { id: "early", data: { b: 2 } } });
    await vi.advanceTimersByTimeAsync(100);
    push("blocks", { kind: "put", row: { id: "later", data: { b: 3 } } });
    expect(snapshots).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(400);
    expect(snapshots.map(view)).toEqual([{ existing: { b: 1 }, early: { b: 2 }, later: { b: 3 } }]);
    stop();
    list.mockRejectedValueOnce(new Error("offline"));
    const cancel = blocks.onSnapshot(vi.fn());
    await vi.advanceTimersByTimeAsync(1);
    cancel();
    await vi.advanceTimersByTimeAsync(1000);
    expect(list).toHaveBeenCalledTimes(3);
  } finally {
    vi.useRealTimers();
  }
});
