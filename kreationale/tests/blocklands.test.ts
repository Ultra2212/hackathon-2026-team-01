import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

// The playground is a classic script. Run its actual input and commit handlers
// with a deterministic target and no animation loop.
const script = readFileSync(new URL("../public/playground/app.js", import.meta.url), "utf8");
function section(start: string, end: string) {
  const i = script.indexOf(start);
  const j = script.indexOf(end, i);
  if (i < 0 || j < 0) throw new Error("Blocklands handler not found");
  return script.slice(i, j);
}

function game() {
  const stack = { id: 7, n: 1 };
  const BL = {
    net: true, syncing: new Set(), uid: "me", tJoin: 1, hitSeen: {}, mdown: true,
    en: 60, sel: 0, sl: [stack], W: [0], edits: {}, p: { x: 10 },
  };
  const writeBlocks = vi.fn().mockResolvedValue(undefined);
  const location = { hash: "#blocks" };
  const document = { hidden: false, addEventListener: vi.fn() };
  const bHurt = vi.fn(), bKnock = vi.fn(), bAdd = vi.fn(), bWear = vi.fn();
  const actions = runInNewContext(
    section("function bReceiveHit(", "function bPush(") +
    section("function bPlace(", "const bDay=") +
    "({ bReceiveHit, bPlace, bMineStep })", {
      BL, location, document, LB: { db: { writeBlocks } },
      bHurt, bKnock, bAdd, bWear, bIdx: () => 0, bTier: () => 1, bEnLv: () => 0,
      bHeld: () => stack, bVillAt: () => null, bInfo: () => ({ kind: "block", tool: true }),
      bPick: () => ({ x: 1, y: 1, z: 1, px: 1, py: 1, pz: 2, b: 1 }),
      bReach: () => true, bSolid: () => false, bGet: () => 0,
      BT: [null, { h: 1 }, { deco: true }, {}, {}, {}, {}, {}], BW: 20, BD: 20, BH: 20,
      toast: vi.fn(), bSave: vi.fn(), bHud: vi.fn(), sfx: vi.fn(),
    });
  return { BL, actions, writeBlocks, location, document, bHurt, bKnock, bAdd, bWear };
}

it("ignores offscreen hits and their replays while accepting fresh in-game hits", () => {
  const { actions, location, document, bHurt, bKnock } = game();
  const hit = { to: "me", t: Date.now(), dmg: 6, kx: 1, ky: 1 };
  location.hash = "#home";
  actions.bReceiveHit("other", hit);
  location.hash = "#blocks";
  actions.bReceiveHit("other", hit);
  document.hidden = true;
  actions.bReceiveHit("other", { ...hit, t: hit.t + 1 });
  expect(bHurt).not.toHaveBeenCalled();
  expect(bKnock).not.toHaveBeenCalled();
  document.hidden = false;
  actions.bReceiveHit("other", { ...hit, t: hit.t + 2 });
  expect(bHurt).toHaveBeenCalledTimes(1);
});

it("keeps inventory, tool durability, energy and terrain intact on rejected edits", async () => {
  const { actions, BL, writeBlocks, bAdd, bWear } = game();
  writeBlocks.mockRejectedValue(new Error("offline"));
  await actions.bPlace();
  BL.mdown = true;
  await actions.bMineStep(10);
  expect(writeBlocks).toHaveBeenCalledTimes(2);
  expect(BL).toMatchObject({ en: 60, sl: [{ id: 7, n: 1 }], W: [0], edits: {}, editPending: false });
  expect(bAdd).not.toHaveBeenCalled();
  expect(bWear).not.toHaveBeenCalled();
});

it("charges the original stack once after confirmation even if selection changes", async () => {
  const { actions, BL, writeBlocks } = game();
  const pending = actions.bPlace();
  actions.bPlace();
  BL.sel = 1;
  expect(BL.sl[0].n).toBe(1);
  await pending;
  expect(writeBlocks).toHaveBeenCalledTimes(1);
  expect(BL).toMatchObject({ en: 59, sl: [null], W: [7] });
});
