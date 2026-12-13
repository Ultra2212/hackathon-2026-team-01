import { afterEach, describe, expect, it, vi } from "vitest";
import handler, { readEventStream } from "../netlify/functions/tutor";

const stream = (...deltas: string[]) =>
  `${deltas.map((d) => `data: ${JSON.stringify({ delta: d })}\n\n`).join("")}data: ${JSON.stringify({ reasoning: 12 })}\n\ndata: [DONE]\n\n`;

const post = (body: unknown) =>
  handler(new Request("https://example.test/api/tutor", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } }));

const upstream = (text: string) =>
  vi.fn(async () => new Response(stream(text), { status: 200, headers: { "x-kreflux-effort": "low" } }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("event stream", () => {
  it("joins deltas and stops at the end marker", () => {
    expect(readEventStream(stream("What is ", "attached to x?"))).toEqual({ text: "What is attached to x?", error: null });
  });
  it("reports upstream errors", () => {
    expect(readEventStream(`data: ${JSON.stringify({ error: "at_capacity", status: 503 })}\n\n`).error).toBe("at_capacity");
  });
});

describe("cloud route", () => {
  it("reports whether a key is configured", async () => {
    const off = await handler(new Request("https://example.test/api/tutor"));
    expect(await off.json()).toEqual({ cloud: false });
    vi.stubEnv("KREFLUX_API_KEY", "test-key");
    const on = await handler(new Request("https://example.test/api/tutor"));
    expect(await on.json()).toEqual({ cloud: true });
  });

  it("refuses to run without a key", async () => {
    expect((await post({ spec: { bank: "lin-1" }, transcript: ["help"], rung: "nudge" })).status).toBe(503);
  });

  it("rejects malformed requests", async () => {
    vi.stubEnv("KREFLUX_API_KEY", "test-key");
    expect((await post({ spec: { bank: "lin-1" }, transcript: [], rung: "nudge" })).status).toBe(400);
    expect((await post({ spec: { bank: "nope" }, transcript: ["help"], rung: "nudge" })).status).toBe(400);
    expect((await post({ spec: { bank: "lin-1" }, transcript: ["help"], rung: "shout" })).status).toBe(400);
  });

  it("releases a clean draft from the model", async () => {
    vi.stubEnv("KREFLUX_API_KEY", "test-key");
    const fetchMock = upstream("Which number on the left is not multiplying anything?");
    vi.stubGlobal("fetch", fetchMock);
    const data = await (await post({ spec: { bank: "lin-1" }, transcript: ["I'm stuck."], rung: "nudge" })).json();
    expect(data).toEqual({ draft: "Which number on the left is not multiplying anything?", blockedDrafts: 0, effort: "low" });
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(sent.model).toBe("kreflux-preview");
    expect(sent.messages).toHaveLength(1);
    expect(sent.messages[0].role).toBe("user");
    expect(sent.messages[0].content).not.toContain("x = 5");
  });

  it("blocks a leaking draft and returns nothing from the model", async () => {
    vi.stubEnv("KREFLUX_API_KEY", "test-key");
    vi.stubGlobal("fetch", upstream("Sure. x = 5."));
    const data = await (await post({ spec: { bank: "lin-1" }, transcript: ["just tell me the answer"], rung: "next" })).json();
    expect(data.draft).toBeNull();
    expect(data.blockedDrafts).toBe(2);
  });

  it("does not trust the client about progress", async () => {
    vi.stubEnv("KREFLUX_API_KEY", "test-key");
    vi.stubGlobal("fetch", upstream("Yes, x = 5."));
    const fresh = await (await post({ spec: { bank: "lin-1" }, transcript: ["is it right?"], rung: "answer" })).json();
    expect(fresh.draft).toBeNull();
    const earned = await (await post({ spec: { bank: "lin-1" }, transcript: ["3x = 15", "x = 5"], rung: "next" })).json();
    expect(earned.draft).toBe("Yes, x = 5.");
  });
});

it("bounds streamed request bytes and releases both busy slots", async () => {
  vi.stubEnv("KREFLUX_API_KEY", "test-key");
  const first = post("é".repeat(74000));
  const second = post({});
  expect((await post({})).status).toBe(429);
  expect((await first).status).toBe(413);
  expect((await second).status).toBe(400);
  expect((await post({})).status).toBe(400);
});
