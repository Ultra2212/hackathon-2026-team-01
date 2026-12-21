import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { connectWorld, worldBackend } from "../src/playground/world";

function fixture() {
  const requests: Request[] = [];
  const client = createClient("https://example.test", "test-key", {
    auth: { persistSession: false },
    global: { fetch: async (input, init) => {
      const request = new Request(input, init);
      requests.push(request);
      if (request.method === "POST") return new Response(null, { status: 201 });
      const url = new URL(request.url);
      const rows = url.searchParams.has("id") ? [{ id: "z", data: { b: 2 } }] :
        Array.from({ length: 500 }, (_, i) => ({ id: String(i).padStart(3, "0"), data: { b: 1 } }));
      return Response.json(rows);
    } },
  });
  return { client, requests };
}

it("pages through shared blocks and writes using the composite key", async () => {
  const { client, requests } = fixture();
  const backend = worldBackend(client);
  const rows = await backend.list("blocks");
  expect(rows).toHaveLength(501);
  expect(new URL(requests[1].url).searchParams.get("id")).toBe("gt.499");
  await backend.write("blocks", "v2_1_2_3", { b: 4 });
  expect(new URL(requests[2].url).searchParams.get("on_conflict")).toBe("collection,id");
  expect(await requests[2].json()).toEqual({ collection: "blocks", id: "v2_1_2_3", data: { b: 4 } });
});

it("subscribes before reading, merges early changes and resyncs after reconnect", async () => {
  const { client, requests } = fixture();
  let status!: (s: string) => void;
  let event!: (data: object) => void;
  const channel = client.channel("test");
  vi.spyOn(client, "channel").mockReturnValue(channel);
  vi.spyOn(channel, "on").mockImplementation((_type, _filter, fn) => {
    event = fn as typeof event;
    return channel;
  });
  vi.spyOn(channel, "subscribe").mockImplementation((fn) => {
    status = fn as typeof status;
    return channel;
  });
  const remove = vi.spyOn(client, "removeChannel").mockResolvedValue("ok");
  const seen: number[] = [];
  const stop = connectWorld(client).collection("blocks").onSnapshot(snapshot => {
    seen.push(Number(snapshot.docs[0].data()?.b));
  });
  expect(requests).toHaveLength(0);
  status("SUBSCRIBED");
  event({ eventType: "UPDATE", new: { collection: "blocks", id: "000", data: { b: 5 } } });
  await vi.waitFor(() => expect(seen).toEqual([5]));
  event({ eventType: "DELETE", old: { collection: "pos", id: "000" } });
  expect(seen).toEqual([5]);
  status("SUBSCRIBED");
  await vi.waitFor(() => expect(seen).toEqual([5, 1]));
  stop();
  expect(remove).toHaveBeenCalledWith(channel);
});

it("writes a mined block and its decoration in one request", async () => {
  const { client, requests } = fixture();
  const changes = [
    { id: "v2_1_2_3", data: { b: 0 } },
    { id: "v2_1_3_3", data: { b: 0 } },
  ];
  await connectWorld(client).writeBlocks(changes);
  expect(requests).toHaveLength(1);
  expect(await requests[0].json()).toEqual(changes.map(row => ({ collection: "blocks", ...row })));
});
