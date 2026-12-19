import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const APP = fileURLToPath(new URL("../public/playground/app.js", import.meta.url));

// The parts of the hosted platform the migrations rely on: its two client roles, the users table, and the session's user id.
const HOST = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  create publication supabase_realtime;
`;

const ADA = "11111111-1111-4111-8111-111111111111";
const BEN = "22222222-2222-4222-8222-222222222222";
const CAT = "33333333-3333-4333-8333-333333333333";

let db: PGlite;

async function as<T>(user: string | null, run: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${user ? "authenticated" : "anon"}; select set_config('request.jwt.claim.sub', '${user ?? ""}', false);`);
  try {
    return await run();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const put = (collection: string, id: string, data: object) =>
  db.query(
    `insert into public.docs (collection, id, data) values ($1, $2, $3::jsonb)
     on conflict (collection, id) do update set data = excluded.data`,
    [collection, id, data],
  );

const drop = async (collection: string, id: string) =>
  (await db.query(`delete from public.docs where collection = $1 and id = $2 returning id`, [collection, id])).rows.length;

const ids = async (collection: string) =>
  (await db.query<{ id: string }>(`select id from public.docs where collection = $1 order by id`, [collection])).rows.map((row) => row.id);

const save = (user: string, state: object) =>
  db.query(
    `insert into public.progress (user_id, state) values ($1, $2::jsonb)
     on conflict (user_id) do update set state = excluded.state`,
    [user, state],
  );

beforeAll(async () => {
  db = new PGlite();
  await db.exec(HOST);
  for (const file of readdirSync(MIGRATIONS).sort()) await db.exec(readFileSync(MIGRATIONS + file, "utf8"));
  await db.exec(`insert into auth.users (id) values ('${ADA}'), ('${BEN}'), ('${CAT}');`);
}, 60_000);

afterAll(() => db.close());

describe("playground database rules", () => {
  it("keeps historical collections alongside the live world", async () => {
    const used = [...new Set([...readFileSync(APP, "utf8").matchAll(/collection\('([a-z]+)'\)/g)].map((match) => match[1]))].sort();
    const { rows } = await db.query<{ def: string }>(
      `select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'docs_collection_known'`,
    );
    const allowed = [...rows[0].def.matchAll(/'([a-z]+)'/g)].map((match) => match[1]).sort();
    expect(used).toEqual(["blocks", "chat", "hits", "pos"]);
    expect(allowed).toEqual([...used, "ah", "pay", "players"].sort());
  });

  it("lets a player write only their own position, hits and chat", async () => {
    for (const name of ["pos", "hits", "chat"]) {
      await as(ADA, () => put(name, ADA, { n: "Ada" }));
      await as(ADA, () => put(name, ADA, { n: "Ada", t: 2 }));
      await expect(as(BEN, () => put(name, ADA, { n: "Ben" }))).rejects.toThrow(/row-level security/);
      await expect(as(BEN, () => put(name, "someone-else", { n: "Ben" }))).rejects.toThrow(/row-level security/);
      expect(await as(BEN, () => drop(name, ADA))).toBe(0);
      expect(await as(BEN, () => ids(name))).toEqual([ADA]);
    }
  });

  it("shares the blocks world: any player can place or replace a block, and none can delete one", async () => {
    await as(ADA, () => put("blocks", "v2_4_5_6", { b: 3, t: 1 }));
    await as(BEN, () => put("blocks", "v2_4_5_6", { b: 0, t: 2 }));
    const { rows } = await db.query<{ data: unknown; owner: string }>(
      `select data, owner from public.docs where collection = 'blocks' and id = 'v2_4_5_6'`,
    );
    expect(rows).toEqual([{ data: { b: 0, t: 2 }, owner: BEN }]);
    await expect(as(ADA, () => put("blocks", "anything", { b: 1 }))).rejects.toThrow(/row-level security/);
    expect(await as(ADA, () => drop("blocks", "v2_4_5_6"))).toBe(0);
  });

  type Account = {
    coins: number; stock: Record<string, number>; version: number;
    listings: { lid: string }[]; challenge: string; a: number; b: number; pts: number;
  };
  const market = (user: string | null, args = "") => as(user, async () =>
    (await db.query<{ account: Account }>(`select public.playground_market(${args}) account`)).rows[0].account);

  it("blocks direct payments, listings, scores and account edits", async () => {
    await expect(as(ADA, () => put("pay", "fake", { to: ADA, amt: 99 }))).rejects.toThrow();
    await expect(as(ADA, () => put("ah", ADA.slice(0,24)+"_1", { s: ADA }))).rejects.toThrow();
    await expect(as(ADA, () => put("players", ADA, { pts: 999 }))).rejects.toThrow();
    await expect(as(ADA, () => db.exec("update public.market_accounts set coins=999"))).rejects.toThrow();
    await expect(market(null)).rejects.toThrow();
  });

  it("escrows stock and transfers once, with no client-supplied settlement", async () => {
    const list = "'list',product=>'apple',amount=>1,cost=>25,expected=>0";
    const seller = await market(ADA, list);
    expect(seller.stock.apple).toBe(1);
    await expect(market(ADA, list)).rejects.toThrow();
    const lid = seller.listings[0].lid;
    const buy = `'buy','${lid}'`;
    expect(await as(BEN, () => drop("ah", lid))).toBe(0);
    await expect(as(BEN, () => db.query("delete from public.market_listings where lid=$1",[lid]))).rejects.toThrow();
    await expect(market(BEN, `'cancel','${lid}'`)).rejects.toThrow();
    await expect(market(ADA, buy)).rejects.toThrow();
    const buyer = await market(BEN, buy + ",cost=>1");
    expect(buyer).toMatchObject({ coins:75, stock:{ apple:3 }, listings:[] });
    await expect(market(CAT, buy)).rejects.toThrow();
    expect((await market(ADA)).coins).toBe(125);
  });

  it("rolls back invalid listings and failed purchases and returns escrow once", async () => {
    const list = "'list',product=>'iron',amount=>1,expected=>0,cost=>";
    await expect(market(CAT,list+"0")).rejects.toThrow();
    const seller = await market(CAT,list+"999");
    const lid = seller.listings[0].lid;
    await expect(market(BEN,`'buy','${lid}'`)).rejects.toThrow(/funds/);
    expect((await market(CAT)).listings).toEqual(seller.listings);
    const cancel = `'cancel','${lid}'`;
    expect(await market(CAT,cancel)).toMatchObject({coins:100,stock:{iron:1},listings:[]});
    await expect(market(CAT,cancel)).rejects.toThrow();
  });

  it("requires the current correct answer and awards fixed points once", async () => {
    const q = await market(ADA);
    const submit = `'score',player=>'Ada',question=>'${q.challenge}',answer=>`;
    await expect(market(ADA,submit+"0")).rejects.toThrow();
    expect((await market(ADA,submit+q.a*q.b)).pts).toBe(10);
    await expect(market(ADA,submit+q.a*q.b)).rejects.toThrow();
    expect((await market(ADA)).pts).toBe(10);
  });

  it("caps daily rewards even after the per-answer cooldown", async () => {
    const q = await market(BEN);
    await db.exec(`update public.market_accounts set daily_count=100, scored_at=now()-interval '1 minute' where uid='${BEN}'`);
    await expect(market(BEN, `'score',player=>'Ben',question=>'${q.challenge}',answer=>${q.a*q.b}`))
      .rejects.toThrow(/Daily limit/);
    expect(await market(BEN)).toMatchObject({ coins: q.coins, pts: q.pts, stock: q.stock });
  });

  it("rolls back both balances and inventory if settlement fails after the transfer", async () => {
    const initial = await market(CAT);
    const sale = await market(CAT, `'list',product=>'apple',amount=>1,cost=>5,expected=>${initial.version}`);
    const buyer = await market(BEN);
    await db.exec(`
      create function fail_sale() returns trigger language plpgsql as $$
      begin raise exception 'settlement failed'; end $$;
      create trigger fail_sale before delete on market_listings for each row execute function fail_sale();
    `);
    try {
      await expect(market(BEN, `'buy','${sale.listings[0].lid}'`)).rejects.toThrow(/settlement failed/);
      expect(await market(BEN)).toEqual(buyer);
      expect(await market(CAT)).toEqual(sale);
    } finally {
      await db.exec("drop trigger fail_sale on market_listings; drop function fail_sale()");
    }
  });

  it("reserves names before scoring and keeps them when an older tab submits", async () => {
    const rename = (user: string | null, name: string) => as(user, () =>
      db.query("select public.set_market_username($1)", [name]));
    await expect(rename(null, "User")).rejects.toThrow();
    await expect(rename(CAT, "x")).rejects.toThrow();
    await rename(CAT, "NewName");
    await expect(rename(BEN, "newname")).rejects.toThrow(/unique/);
    const q = await market(CAT);
    const result = await market(CAT, `'score',player=>'OldName',question=>'${q.challenge}',answer=>${q.a*q.b}`);
    expect(result).toMatchObject({nickname:"NewName",pts:q.pts+10});
    await expect(market(CAT, `'score',player=>'NewName',question=>'${result.challenge}',answer=>${result.a*result.b}`))
      .rejects.toThrow(/cooldown/);
  });

  it("stamps the owner from the session, whatever the client sends", async () => {
    await as(CAT, () =>
      db.query(`insert into public.docs (collection, id, data, owner) values ('chat', $1, '{}', $2)`, [CAT, ADA]),
    );
    const { rows } = await db.query<{ owner: string }>(`select owner from public.docs where collection = 'chat' and id = $1`, [CAT]);
    expect(rows[0].owner).toBe(CAT);
  });

  it("rejects documents that are not small objects in a known collection", async () => {
    await expect(as(ADA, () => put("chat", ADA, { m: "x".repeat(9000) }))).rejects.toThrow(/docs_data_size/);
    await expect(
      as(ADA, () => db.query(`insert into public.docs (collection, id, data) values ('chat', $1, '[]')`, [ADA])),
    ).rejects.toThrow(/docs_data_object/);
    await expect(as(ADA, () => put("secrets", ADA, {}))).rejects.toThrow(/docs_collection_known/);
  });

  it("keeps signed-out visitors out", async () => {
    await expect(as(null, () => ids("players"))).rejects.toThrow(/permission denied/);
    await expect(as(null, () => db.query(`select 1 from public.progress`))).rejects.toThrow(/permission denied/);
  });

  it("keeps saved progress private to its learner", async () => {
    const read = async () => (await db.query<{ state: unknown }>(`select state from public.progress`)).rows.map((row) => row.state);
    await as(ADA, () => save(ADA, { xp: 120 }));
    await as(ADA, () => save(ADA, { xp: 180 }));
    await expect(as(BEN, () => save(ADA, { xp: 0 }))).rejects.toThrow(/row-level security/);
    expect(await as(ADA, read)).toEqual([{ xp: 180 }]);
    expect(await as(BEN, read)).toEqual([]);
  });

  it("publishes document changes for live updates", async () => {
    const { rows } = await db.query<{ tablename: string }>(
      `select tablename from pg_publication_tables where pubname = 'supabase_realtime'`,
    );
    expect(rows.map((row) => row.tablename)).toEqual(["docs"]);
  });
});
