import { hashNum, seal } from "../src/core/seal";
import { equationNotice, problemFromText } from "../src/core/problems";
import { expect, it } from "vitest";
import { canonEquation, parseTokens, tokenize } from "../src/core/expr";
const parse = (s: string) => parseTokens(tokenize(s, null))!;
it("does not confuse equations in different variables", () => {
  expect(canonEquation(parse("x+1"), parse("2"))).not.toEqual(canonEquation(parse("y+1"), parse("2")));
});
it("preserves equation side symmetry", () => {
  expect(canonEquation(parse("x+1"), parse("2"))).toEqual(canonEquation(parse("2"), parse("x+1")));
});


it("distinguishes identities from contradictions and finite roots", () => {
  expect(equationNotice("Solve 2(x + 3) = 2x + 6")).toMatch(/infinitely many/);
  expect(equationNotice("x^2 = x*x")).toMatch(/infinitely many/);
  expect(equationNotice("x + 1 = x + 2")).toMatch(/no real/);
  expect(equationNotice("x = y")).toBeNull();
  expect(equationNotice("x = 3")).toBeNull();
});

it("recognizes a repeated decimal root without hiding a negative discriminant", () => {
  expect(equationNotice("x^2+1.4x+0.49=0")).toContain("x = -0.7");
  expect(equationNotice("x^2+1.4x+0.490001=0")).toMatch(/no real/);
});

it("preserves tiny coefficients while allowing cancellation of decimal roundoff", () => {
  expect(equationNotice("x+0.0000000000001=x")).toMatch(/no real/);
  expect(equationNotice("0.0000000000001x^2=0")).toContain("x = 0");
  expect(equationNotice("0.1x+0.2x=0.3x")).toMatch(/infinitely many/);
});

it("keeps small nonzero values in displayed work and grading", () => {
  expect(problemFromText("0.00123x = 1")?.statement).toContain("0.00123x");
  const p = problemFromText("0.00001x = 1")!;
  expect(p.statement).toContain("0.00001x");
  expect(p.steps.at(-1)?.phrase).toBe("Divide both sides by 0.00001");
  expect(p.answerText).toBe("x = 100000");
  const tiny = problemFromText("x+0.0000000000001=0")!;
  expect(tiny.answerText).toContain("0.0000000000001");
  const { key } = seal(tiny);
  expect(key.answers).toContain(hashNum(key.salt, -1e-13));
  expect(key.answers).not.toContain(hashNum(key.salt, 0));
  expect(problemFromText("x^2-1.00000000001=0")).toBeNull();
  expect(problemFromText("0.1x+0.2x=0.3x+1")).toBeNull();
});

it.each([
  ["x + 0.3 = 0.30001", "0.00001"],
  ["x + 0.3 = 0.1 + 0.2", "0"],
  ["0.0001x + 1 = 1.0000000001", "0.000001"],
  ["0.00001x + 0.3 = 0.3000000001", "0.00001"],
])("preserves the equation and grades the exact decimal answer for %s", async (input, answer) => {
  const { openSession, takeTurn } = await import("../src/core/tutor");
  const problem = problemFromText(input)!;
  expect(problem.statement).toBe(`Solve ${input}.`);
  expect(problem.answerText).toBe(`x = ${answer}`);
  const session = openSession(problem);
  await takeTurn(session, problem.answerText, "nudge");
  expect(session.solved).toBe(true);
});
