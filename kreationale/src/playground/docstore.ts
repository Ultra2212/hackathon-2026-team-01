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
  watch(collection: string, onChange: (change: DocChange) => void, onError: (error: unknown) => void): () => void;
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
      let early: DocChange[] | null = [];
      let open = true;

      const apply = (change: DocChange) => {
        if (change.kind === "put") rows.set(change.row.id, change.row.data);
        else rows.delete(change.id);
      };
      const emit = () => {
        if (open) next({ docs: [...rows].slice(0, cap).map(([id, data]) => found(id, data)), metadata: { fromCache: false } });
      };
      const report = (error: unknown) => {
        if (open) fail(error);
      };

      const stop = backend.watch(
        name,
        (change) => {
          if (early) {
            early.push(change);
            return;
          }
          apply(change);
          emit();
        },
        report,
      );

      backend.list(name, cap).then((listed) => {
        for (const row of listed) rows.set(row.id, row.data);
        for (const change of early ?? []) apply(change);
        early = null;
        emit();
      }, report);

      return () => {
        open = false;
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
