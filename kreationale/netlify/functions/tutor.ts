/**
 * Cloud route. Drafts a tutor reply with kreflux-preview and screens it with
 * KreGuard before anything is returned.
 *
 * The browser sends the problem and the student's messages, never a claimed
 * state. Progress is replayed here from the transcript, so a client cannot
 * talk the server into opening the key.
 *
 * Environment: KREFLUX_API_KEY (required), KREFLUX_API_URL (optional).
 */
import type { Config } from "@netlify/functions";
import { BANK, problemFromText } from "../../src/core/problems";
import { openSession, systemPrompt, takeTurn, type Drafter } from "../../src/core/tutor";
import { RUNGS, type Rung } from "../../src/core/types";

const DEFAULT_URL = "https://kreflux.com/api/v1/chat";
const EFFORTS = ["auto", "low", "medium", "max"] as const;
type Effort = (typeof EFFORTS)[number];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** Collects the answer text from a Kreflux event stream. Reasoning and heartbeat events are ignored. */
export function readEventStream(raw: string): { text: string; error: string | null } {
  let text = "";
  for (const block of raw.split(/\r?\n\r?\n/)) {
    for (const line of block.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") return { text, error: null };
      try {
        const event = JSON.parse(payload) as { delta?: unknown; error?: unknown };
        if (typeof event.error === "string") return { text, error: event.error };
        if (typeof event.delta === "string") text += event.delta;
      } catch {
        continue;
      }
    }
  }
  return { text, error: null };
}

interface Request_ {
  spec: { bank: string } | { text: string };
  transcript: string[];
  rung: Rung;
  effort: Effort;
}

function parseRequest(body: unknown): Request_ | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const spec = b.spec as Record<string, unknown> | undefined;
  if (!spec || typeof spec !== "object") return null;
  const cleanSpec =
    typeof spec.bank === "string" && spec.bank.length <= 40 ? { bank: spec.bank }
    : typeof spec.text === "string" && spec.text.length <= 80 ? { text: spec.text }
    : null;
  const transcript = b.transcript;
  if (!cleanSpec || !Array.isArray(transcript) || transcript.length === 0 || transcript.length > 60) return null;
  if (!transcript.every((m) => typeof m === "string" && m.length > 0 && m.length <= 600)) return null;
  if (typeof b.rung !== "string" || !RUNGS.includes(b.rung as Rung)) return null;
  const effort = EFFORTS.includes(b.effort as Effort) ? (b.effort as Effort) : "auto";
  return { spec: cleanSpec, transcript: transcript as string[], rung: b.rung as Rung, effort };
}

function krefluxDrafter(apiKey: string, effort: Effort, meta: { effort: string | null }): Drafter {
  return {
    name: "kreflux-preview",
    async draft(input) {
      const prompt = [
        systemPrompt(input.pub, input.done, input.rung, input.label, input.attempt),
        input.feedback ? `Your previous draft was rejected: ${input.feedback} Write a reply that reveals less.` : "",
        `Student: ${input.message}`,
        "Write the tutor's reply and nothing else. Keep it under sixty words.",
      ].filter(Boolean).join("\n\n");
      const response = await fetch(process.env.KREFLUX_API_URL ?? DEFAULT_URL, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ model: "kreflux-preview", effort, messages: [{ role: "user", content: prompt }] }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) return null;
      meta.effort = response.headers.get("x-kreflux-effort");
      const { text, error } = readEventStream(await response.text());
      return error ? null : text;
    },
  };
}

let activeRequests = 0;
const MAX_ACTIVE_REQUESTS = 2;

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return handleRequest(req);
  if (activeRequests >= MAX_ACTIVE_REQUESTS) return json({ error: "busy" }, 429);
  activeRequests++;
  try { return await handleRequest(req); } finally { activeRequests--; }
}

async function handleRequest(req: Request): Promise<Response> {
  const apiKey = process.env.KREFLUX_API_KEY;
  if (req.method === "GET") return json({ cloud: Boolean(apiKey) });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!apiKey) return json({ error: "cloud_not_configured" }, 503);

  let body: unknown;
  try {
    const reader = req.body?.getReader();
    if (!reader) return json({ error: "invalid_json" }, 400);
    const decoder = new TextDecoder();
    let raw = "", size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 144 * 1024) {
        // A stalled sender must not hold a slot while cancellation completes.
        void reader.cancel().catch(() => {});
        return json({ error: "request_too_large" }, 413);
      }
      raw += decoder.decode(value, {stream: true});
    }
    body = JSON.parse(raw + decoder.decode());
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const input = parseRequest(body);
  if (!input) return json({ error: "invalid_request" }, 400);

  const problem = "bank" in input.spec
    ? (BANK.find((entry) => entry.id === (input.spec as { bank: string }).bank)?.build() ?? null)
    : problemFromText(input.spec.text);
  if (!problem) return json({ error: "unknown_problem" }, 400);

  const session = openSession(problem);
  const earlier = input.transcript.slice(0, -1);
  for (const message of earlier) await takeTurn(session, message, "nudge");

  const meta = { effort: null as string | null };
  const result = await takeTurn(session, input.transcript[input.transcript.length - 1]!, input.rung, krefluxDrafter(apiKey, input.effort, meta));
  const fromModel = result.trace.released.source === "kreflux-preview";
  return json({
    draft: fromModel ? result.reply : null,
    blockedDrafts: result.trace.drafts.filter((d) => !d.verdict.ok && d.source === "kreflux-preview").length,
    effort: meta.effort,
  });
}

export const config: Config = { path: "/api/tutor" };
