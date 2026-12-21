export type DocData = Record<string, unknown>;

export interface DocRow {
  id: string;
  data: DocData;
}

export type DocChange = { kind: "put"; row: DocRow } | { kind: "remove"; id: string };

export interface DocBackend {
  list(collection: string, limit?: number): Promise<DocRow[]>;
  read(collection: string, id: string): Promise<DocRow | null>;
  write(collection: string, id: string, data: DocData): Promise<void>;
  remove(collection: string, id: string): Promise<void>;
  waitForSubscription?: boolean;
  watch(collection: string, onChange: (change: DocChange) => void, onError: (error: unknown) => void, onReady?: () => void): () => void;
}

export interface DocSnapshot {
  id: string;
  exists: boolean;
  data(): DocData | undefined;
}

export interface QuerySnapshot {
  docs: DocSnapshot[];
  metadata: { fromCache: boolean };
}

export interface DocRef {
  set(data: DocData): Promise<void>;
  get(): Promise<DocSnapshot>;
  delete(): Promise<void>;
}

export interface Query {
  limit(count: number): Query;
  onSnapshot(next: (snapshot: QuerySnapshot) => void, fail?: (error: unknown) => void): () => void;
}

export interface CollectionRef extends Query {
  doc(id: string): DocRef;
}

export interface DocStore {
  collection(name: string): CollectionRef;
}

const found = (id: string, data: DocData): DocSnapshot => ({ id, exists: true, data: () => ({ ...data }) });
const missing = (id: string): DocSnapshot => ({ id, exists: false, data: () => undefined });

function query(backend: DocBackend, name: string, cap?: number): Query {
  return {
    limit: (count) => query(backend, name, count),
    onSnapshot(next, fail = () => {}) {
      const rows = new Map<string, DocData>();
      // Changes that arrive before the first listing are held, so the listing cannot overwrite them.
      let early: Map<string, DocChange> | null = new Map();
      let open = true;

      const apply = (change: DocChange) => {
        if (change.kind === "put") {
          if (cap === undefined || rows.size < cap || rows.has(change.row.id)) rows.set(change.row.id, change.row.data);
        }
        else rows.delete(change.id);
      };
      const emit = () => {
        if (open) next({ docs: [...rows].slice(0, cap).map(([id, data]) => found(id, data)), metadata: { fromCache: false } });
      };
      const report = (error: unknown) => {
        if (open) fail(error);
      };

      // Refill from the backend after a deletion, keeping at most cap rows.
      let generation = 0;
      let retry: ReturnType<typeof setTimeout> | undefined;
      let delay = 500;
      const load = () => {
        if (!open) return;
        clearTimeout(retry);
        const current = ++generation;
        early ??= new Map();
        backend.list(name, cap).then((listed) => {
          if (!open || current !== generation) return;
          delay = 500;
          rows.clear();
          for (const row of listed) apply({ kind: "put", row });
          const wasFull = rows.size === cap;
          for (const change of early?.values() ?? []) apply(change);
          early = null;
          if (wasFull && rows.size !== cap) load();
          else emit();
        }, (error) => {
          if (!open || current !== generation) return;
          // Keep buffering until a full snapshot succeeds. A live update on
          // its own cannot make the collection complete.
          retry = setTimeout(load, delay);
          delay = Math.min(30000, delay * 2);
          report(error);
        });
      };

      const stop = backend.watch(
        name,
        (change) => {
          if (early) {
            const id = change.kind === "put" ? change.row.id : change.id;
            early.set(id, change);
            return;
          }
          if (change.kind === "remove" && rows.size === cap && rows.has(change.id)) {
            load();
            return;
          }
          apply(change);
          emit();
        },
        report,
        load,
      );

      if (!backend.waitForSubscription) load();

      return () => {
        open = false;
        clearTimeout(retry);
        stop();
      };
    },
  };
}

export function createDocStore(backend: DocBackend): DocStore {
  return {
    collection: (name) => ({
      ...query(backend, name),
      doc: (id) => ({
        async set(data) {
          await backend.write(name, id, data);
        },
        async get() {
          const row = await backend.read(name, id);
          return row ? found(row.id, row.data) : missing(id);
        },
        async delete() {
          await backend.remove(name, id);
        },
      }),
    }),
  };
}
