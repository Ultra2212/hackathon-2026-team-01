import { expect, it } from "vitest";
import { canonEquation, parseTokens, tokenize } from "../src/core/expr";
const parse = (s: string) => parseTokens(tokenize(s, null))!;
it("does not confuse equations in different variables", () => {
  expect(canonEquation(parse("x+1"), parse("2"))).not.toEqual(canonEquation(parse("y+1"), parse("2")));
});
it("preserves equation side symmetry", () => {
  expect(canonEquation(parse("x+1"), parse("2"))).toEqual(canonEquation(parse("2"), parse("x+1")));
});
