import { equationNotice } from "../src/core/problems";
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
