import type { SupabaseClient } from "@supabase/supabase-js";
import { createDocStore, type DocBackend, type DocRow } from "./docstore";

const PAGE_SIZE = 500;

// The database stamps ownership from auth.uid(). Market operations stay on
// their dedicated RPCs and never use this document interface.
export function worldBackend(client: SupabaseClient): DocBackend {
  return {
    waitForSubscription: true,
    async list(collection, limit) {
      const rows: DocRow[] = [];
      while (limit === undefined || rows.length < limit) {
        const size = Math.min(PAGE_SIZE, (limit ?? Infinity) - rows.length);
        let query = client.from("docs").select("id,data").eq("collection", collection)
          .order("id").limit(size);
        if (rows.length) query = query.gt("id", rows[rows.length - 1].id);
        const { data, error } = await query;
        if (error) throw error;
        rows.push(...data);
        if (data.length < size) break;
      }
      return rows;
    },
    async read(collection, id) {
      const { data, error } = await client.from("docs").select("id,data")
        .eq("collection", collection).eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    async write(collection, id, data) {
      const { error } = await client.from("docs").upsert({ collection, id, data },
        { onConflict: "collection,id" });
      if (error) throw error;
    },
    async remove(collection, id) {
      const { error } = await client.from("docs").delete().eq("collection", collection).eq("id", id);
      if (error) throw error;
    },
    watch(collection, change, fail, ready) {
      const channel = client.channel("world-" + collection)
        .on("postgres_changes", {
          event: "*", schema: "public", table: "docs", filter: "collection=eq." + collection,
        }, (event) => {
          // DELETE events may be unfiltered and only contain the primary key.
          if (event.eventType === "DELETE") {
            if (event.old.collection === collection) change({ kind: "remove", id: event.old.id });
          } else if (event.new.collection === collection) {
            change({ kind: "put", row: { id: event.new.id, data: event.new.data } });
          }
        })
        .subscribe((status, error) => {
          if (status === "SUBSCRIBED") ready?.();
          else if (status !== "CLOSED") fail(error ?? new Error(status));
        });
      return () => { void client.removeChannel(channel); };
    },
  };
}

export function connectWorld(client: SupabaseClient) {
  return {
    ...createDocStore(worldBackend(client)),
    // One PostgREST statement removes a mined block and any decoration
    // supported by it, so either both changes persist or neither does.
    async writeBlocks(changes: DocRow[]) {
      const rows = changes.map(({ id, data }) => ({ collection: "blocks", id, data }));
      const { error } = await client.from("docs").upsert(rows, { onConflict: "collection,id" });
      if (error) throw error;
    },
  };
}
