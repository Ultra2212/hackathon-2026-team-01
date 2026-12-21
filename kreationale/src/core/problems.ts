import Decimal from "decimal.js";
/**
 * Problem builders. Each one solves a problem by a fixed strategy and records
 * every step, so the tutor has a hint ladder and KreGuard has a key to seal.
 */
import {
  canonNum, decimalDifference, roundDecimal, evalConst, evalPoly, fmt, parseTokens, reduceOnce, show, solve, toFraction, tokenize,
  type Node, type Tok,
} from "./expr";
import { extract } from "./extract";
import { hintsFor, REFLECT } from "./hints";
import { normalizeText } from "./text";
import type { Family, Op, Problem, Step, StepHints, Twin } from "./types";

const MINUS = "\u2212";
const r9 = roundDecimal;

function parseMath(text: string): { nodes: Node[]; variable: string | null } | null {
  const toks = tokenize(normalizeText(text), null);
  if (toks.length === 0 || toks.some((t) => t.t === "break")) return null;
  const sides: Tok[][] = [[]];
  for (const t of toks) {
    if (t.t === "op" && t.v === "=") sides.push([]);
    else sides[sides.length - 1]!.push(t);
  }
  const nodes = sides.map(parseTokens);
  if (nodes.some((n) => n === null)) return null;
  const names = new Set(toks.flatMap((t) => (t.t === "var" ? [t.v] : [])));
  if (names.size > 1) return null;
  return { nodes: nodes as Node[], variable: [...names][0] ?? null };
}

function literalsOf(text: string, variable: string | null): number[] {
  return extract(text, variable).values.filter((v) => v.kind !== "expr").map((v) => v.value);
}

function makeStep(op: Op, operand: number | null, phrase: string, shown: string, hints: StepHints, forms?: string[], values: number[] = []): Step {
  return { move: { op, operand }, phrase, show: shown, forms: forms ?? [shown], values, hints };
}

const twinOf = (p: Problem): Twin => ({
  statement: p.statement,
  lines: p.steps.map((s) => `${s.phrase}: ${s.show}.`),
});

/** Fills in the numbers each step introduces and clears the final step, whose result is the answer. */
function finalize(p: Problem): Problem {
  const seen = new Set(literalsOf(p.statement, p.variable).map(canonNum));
  p.steps.forEach((step, i) => {
    if (i === p.steps.length - 1) return;
    const fresh = [...step.values, ...literalsOf(step.show, p.variable).filter((v) => !seen.has(canonNum(v)))];
    step.values = [...new Map(fresh.filter((v) => v !== 0).map((v) => [canonNum(v), v])).values()];
    step.values.forEach((v) => seen.add(canonNum(v)));
  });
  return p;
}

function coefTerm(a: number, v: string): string {
  if (a === 1) return v;
  if (a === -1) return `${MINUS}${v}`;
  const sign = a < 0 ? MINUS : "";
  const abs = Math.abs(a);
  if (Number.isInteger(abs)) return `${sign}${abs}${v}`;
  const frac = toFraction(abs, 50);
  if (frac && frac[0] === 1) return `${sign}${v}/${frac[1]}`;
  if (frac) return `${sign}${frac[0]}${v}/${frac[1]}`;
  return `${sign}${fmt(abs)}${v}`;
}

function linSide(a: number, b: number, v: string): string {
  if (a === 0) return fmt(b);
  if (b === 0) return coefTerm(a, v);
  return `${coefTerm(a, v)} ${b < 0 ? MINUS : "+"} ${fmt(Math.abs(b))}`;
}

function isSimpleSide(n: Node): boolean {
  const terms: Node[] = [];
  const collect = (m: Node) => {
    if (m.k === "bin" && (m.op === "+" || m.op === "-")) {
      collect(m.a);
      collect(m.b);
    } else terms.push(m);
  };
  collect(n);
  let vars = 0;
  let consts = 0;
  const isCoefVar = (m: Node) => m.k === "var" || (m.k === "bin" && m.op === "*" && m.a.k === "num" && m.b.k === "var");
  for (const term of terms) {
    const core = term.k === "neg" ? term.a : term;
    if (core.k === "num") consts++;
    else if (isCoefVar(core)) vars++;
    else if (core.k === "bin" && core.op === "/" && core.b.k === "num" && isCoefVar(core.a)) vars++;
    else if (core.k === "bin" && core.op === "/" && core.a.k === "num" && core.b.k === "num") consts++;
    else return false;
  }
  return vars <= 1 && consts <= 1;
}

interface BuildOptions {
  id?: string;
  twins?: boolean;
}

const LINEAR_TWINS: Record<string, string[]> = {
  plain: ["4v + 5 = 29", "6v + 9 = 51", "8v + 3 = 91", "7v + 11 = 95", "9v + 13 = 148", "12v + 17 = 233"],
  minus: ["4v - 5 = 19", "6v - 9 = 33", "8v - 3 = 85", "7v - 11 = 73", "9v - 13 = 122", "12v - 17 = 199"],
  grouped: ["4(v + 2) = 36", "6(v + 5) = 48", "9(v + 1) = 63", "7(v + 11) = 161", "12(v + 13) = 336", "11(v + 4) = 198"],
  both: ["9v + 4 = 5v + 28", "8v + 1 = 3v + 36", "11v + 6 = 4v + 69", "13v + 7 = 6v + 91", "15v + 2 = 4v + 167", "17v + 9 = 5v + 225"],
  over: ["v/6 + 4 = 9", "v/8 + 7 = 10", "v/5 + 9 = 16", "v/11 + 13 = 17", "v/12 + 14 = 19", "v/7 + 15 = 21"],
};

export function buildLinear(equation: string, opts: BuildOptions = {}): Problem | null {
  const parsed = parseMath(equation);
  if (!parsed || parsed.nodes.length !== 2 || !parsed.variable) return null;
  const [l, r] = parsed.nodes as [Node, Node];
  const pl = evalPoly(l);
  const pr = evalPoly(r);
  if (!pl || !pr || pl.c[2] !== 0 || pr.c[2] !== 0) return null;
  const v = parsed.variable;
  let a1 = pl.c[1];
  let b1 = pl.c[0];
  let a2 = pr.c[1];
  let b2 = pr.c[0];
  const roots = solve(pl, pr);
  if (roots === "all" || !roots.length) return null;

  const statement = `Solve ${show(l)} = ${show(r)}.`;
  const equationNow = () => `${linSide(a1, b1, v)} = ${linSide(a2, b2, v)}`;
  const steps: Step[] = [];

  if (!isSimpleSide(l) || !isSimpleSide(r)) {
    steps.push(makeStep("simplify", null, "Expand and combine like terms", equationNow(), hintsFor("simplify", { v })));
  }
  if (a1 !== 0 && a2 !== 0) {
    const fromLeft = a1 < a2;
    const k = fromLeft ? a1 : a2;
    if (fromLeft) {
      a2 = decimalDifference(a2, a1);
      a1 = 0;
    } else {
      a1 = decimalDifference(a1, a2);
      a2 = 0;
    }
    const op: Op = k > 0 ? "subtract_var" : "add_var";
    const term = coefTerm(Math.abs(k), v);
    const phrase = k > 0 ? `Subtract ${term} from both sides` : `Add ${term} to both sides`;
    steps.push(makeStep(op, Math.abs(k), phrase, equationNow(), hintsFor(op, { v, term })));
  }

  const onLeft = a1 !== 0;
  let A = onLeft ? a1 : a2;
  let B = onLeft ? b1 : b2;
  let C = onLeft ? b2 : b1;
  const sync = () => {
    if (onLeft) [a1, b1, b2] = [A, B, C];
    else [a2, b2, b1] = [A, B, C];
  };

  if (B !== 0) {
    const k = Math.abs(B);
    const op: Op = B > 0 ? "subtract" : "add";
    C = decimalDifference(C, B);
    B = 0;
    sync();
    const phrase = op === "subtract" ? `Subtract ${fmt(k)} from both sides` : `Add ${fmt(k)} to both sides`;
    steps.push(makeStep(op, k, phrase, equationNow(), hintsFor(op, { v, k: fmt(k) })));
  }
  if (A !== 1) {
    const frac = toFraction(Math.abs(A), 50);
    const unit = !!frac && frac[0] === 1 && frac[1] > 1;
    const op: Op = unit || A === -1 ? "multiply" : "divide";
    const k = unit ? (A < 0 ? -frac![1] : frac![1]) : A;
    C = (op === "multiply" ? new Decimal(C).times(k) : new Decimal(C).div(A)).toNumber();
    A = 1;
    sync();
    const phrase = op === "divide" ? `Divide both sides by ${fmt(k)}` : `Multiply both sides by ${fmt(k)}`;
    steps.push(makeStep(op, k, phrase, equationNow(), hintsFor(op, { v, k: fmt(k) })));
  }
  if (steps.length === 0 || !Number.isFinite(C)) return null;

  const ops = steps.map((s) => s.move.op);
  const shape = ops.includes("simplify") ? "grouped"
    : ops.includes("subtract_var") || ops.includes("add_var") ? "both"
    : ops[ops.length - 1] === "multiply" ? "over"
    : ops.includes("add") ? "minus" : "plain";
  const twins = opts.twins === false ? [] : LINEAR_TWINS[shape]!
    .map((eq) => buildLinear(eq.replace(/v/g, v), { twins: false }))
    .filter((p): p is Problem => p !== null)
    .map(twinOf);

  return finalize({
    id: opts.id ?? `linear:${equation}`,
    family: "linear",
    statement,
    variable: v,
    steps,
    answers: [C],
    answerText: `${v} = ${fmt(C)}`,
    twins,
    reflect: REFLECT.linear,
  });
}

const QUADRATIC_TWINS = ["v^2 - 7v + 6 = 0", "v^2 - 3v - 10 = 0", "v^2 - 11v + 24 = 0", "v^2 + 11v + 28 = 0", "v^2 - 13v + 22 = 0", "v^2 + 5v - 36 = 0"];

export function buildQuadratic(equation: string, opts: BuildOptions = {}): Problem | null {
  const parsed = parseMath(equation);
  if (!parsed || parsed.nodes.length !== 2 || !parsed.variable) return null;
  const [l, r] = parsed.nodes as [Node, Node];
  const pl = evalPoly(l);
  const pr = evalPoly(r);
  if (!pl || !pr) return null;
  const lead = pl.c[2] - pr.c[2];
  if (Math.abs(lead) !== 1) return null;
  const b = (pl.c[1] - pr.c[1]) / lead;
  const c = (pl.c[0] - pr.c[0]) / lead;
  if (!Number.isInteger(b) || !Number.isInteger(c)) return null;
  const solutions = solve(pl, pr);
  if (solutions === "all") return null;
  const roots = solutions.map(r9).sort((x, y) => x - y);
  if (roots.length !== 2 || !roots.every(Number.isInteger)) return null;
  const v = parsed.variable;
  const [r1, r2] = roots as [number, number];

  const signed = (n: number, tail: string) => (n === 0 ? "" : ` ${n < 0 ? MINUS : "+"} ${Math.abs(n) === 1 && tail ? "" : Math.abs(n)}${tail}`);
  const standard = `${v}\u00B2${signed(b, v)}${signed(c, "")} = 0`;
  const factor = (root: number) => (root === 0 ? v : `(${v} ${root > 0 ? MINUS : "+"} ${Math.abs(root)})`);
  const factored = `${factor(r1)}${factor(r2)} = 0`;
  const answerText = `${v} = ${fmt(r1)} or ${v} = ${fmt(r2)}`;

  const steps: Step[] = [];
  const alreadyStandard = pr.c.every((x) => x === 0) && lead === 1;
  if (!alreadyStandard) {
    steps.push(makeStep("standard_form", null, "Move every term to one side", standard, hintsFor("standard_form")));
  }
  steps.push(makeStep("factor", null, "Factor the left side", factored, hintsFor("factor", { v, b: fmt(b), c: fmt(c) })));
  steps.push(makeStep("zero_product", null, "Set each bracket equal to zero", answerText, hintsFor("zero_product")));

  const twins = opts.twins === false ? [] : QUADRATIC_TWINS
    .map((eq) => buildQuadratic(eq.replace(/v/g, v), { twins: false }))
    .filter((p): p is Problem => p !== null)
    .map(twinOf);

  return finalize({
    id: opts.id ?? `quadratic:${equation}`,
    family: "quadratic",
    statement: `Solve ${show(l)} = ${show(r)}.`,
    variable: v,
    steps,
    answers: [r1, r2],
    answerText,
    twins,
    reflect: REFLECT.quadratic,
  });
}

function shiftNumbers(n: Node, deltas: number[], counter: { i: number }): Node {
  switch (n.k) {
    case "num": {
      const d = deltas[counter.i++ % deltas.length]!;
      return { k: "num", v: n.v + d };
    }
    case "var":
      return n;
    case "bin":
      return n.op === "^"
        ? { ...n, a: shiftNumbers(n.a, deltas, counter) }
        : { ...n, a: shiftNumbers(n.a, deltas, counter), b: shiftNumbers(n.b, deltas, counter) };
    default:
      return { ...n, a: shiftNumbers(n.a, deltas, counter) };
  }
}

interface ArithmeticOptions extends BuildOptions {
  statement?: string;
  family?: Family;
  unit?: string;
  lead?: Step;
}

export function buildArithmetic(expression: string, opts: ArithmeticOptions = {}): Problem | null {
  const parsed = parseMath(expression);
  if (!parsed || parsed.nodes.length !== 1 || parsed.variable) return null;
  const root = parsed.nodes[0]!;
  let node = root;
  const steps: Step[] = opts.lead ? [opts.lead] : [];
  const subs: Node[] = [];
  for (let guard = 0; guard < 8; guard++) {
    const red = reduceOnce(node);
    if (!red) break;
    if (!Number.isFinite(red.value)) return null;
    node = red.node;
    subs.push(red.sub);
    steps.push(makeStep("evaluate", null, `Work out ${show(red.sub)}`, show(node), hintsFor("evaluate", { sub: show(red.sub) }), [show(node)], [red.value]));
  }
  const answer = evalConst(node);
  const count = subs.length;
  if (answer === null || reduceOnce(node) !== null || count < 2 || count > 6) return null;
  const lastSub = subs[count - 1]!;
  steps[steps.length - 1]!.hints = hintsFor(lastSub.k === "sqrt" ? "evaluate_root" : "evaluate_last");

  const family = opts.family ?? "arithmetic";
  let twins: Twin[] = [];
  if (opts.twins !== false && family === "arithmetic") {
    const wholeSteps = steps.every((s) => s.values.every(Number.isInteger));
    for (const deltas of [[1, 2, 1, 3], [2, 1, 3, 1], [3, 2, 2, 1], [1, 1, 2, 2], [4, 3, 1, 2]]) {
      const candidate = buildArithmetic(show(shiftNumbers(root, deltas, { i: 0 })), { twins: false });
      if (!candidate) continue;
      if (wholeSteps && !candidate.steps.every((s) => s.values.every(Number.isInteger) ) ) continue;
      if (!Number.isInteger(candidate.answers[0]!) && Number.isInteger(answer)) continue;
      twins.push(twinOf(candidate));
      if (twins.length === 5) break;
    }
    if (twins.length === 0) {
      twins = ["2 + 3 * (9 - 4)", "(7 + 5) * 2 - 4", "13 + 6 * (17 - 11)", "(19 + 14) * 3 - 23"]
        .map((e) => buildArithmetic(e, { twins: false }))
        .filter((p): p is Problem => p !== null)
        .map(twinOf);
    }
  }

  return finalize({
    id: opts.id ?? `arithmetic:${expression}`,
    family,
    statement: opts.statement ?? `Evaluate ${show(root)}.`,
    variable: null,
    steps,
    answers: [answer],
    answerText: fmt(answer),
    unit: opts.unit,
    twins,
    reflect: REFLECT[family],
  });
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

const FRACTION_TWINS: [number, number, number, number, 1 | -1][] = [
  [1, 2, 1, 3, 1], [2, 5, 1, 4, 1], [1, 6, 2, 9, 1], [3, 7, 2, 5, 1], [4, 11, 1, 2, 1],
  [3, 4, 1, 6, -1], [5, 6, 1, 4, -1], [7, 8, 1, 3, -1], [6, 7, 2, 5, -1], [9, 11, 1, 2, -1],
];

export function buildFractions(a: number, b: number, c: number, d: number, sign: 1 | -1, opts: BuildOptions = {}): Problem | null {
  if (![a, b, c, d].every((n) => Number.isInteger(n) && n > 0) || b === d) return null;
  const L = (b * d) / gcd(b, d);
  const m1 = L / b;
  const m2 = L / d;
  const top1 = a * m1;
  const top2 = c * m2;
  const top = top1 + sign * top2;
  if (top <= 0) return null;
  const g = gcd(top, L);
  const symbol = sign === 1 ? "+" : MINUS;
  const verb = sign === 1 ? "add" : "subtract";
  const converted = `${top1}/${L} ${symbol} ${top2}/${L}`;
  const combined = `${top}/${L}`;
  const reduced = L / g === 1 ? `${top / g}` : `${top / g}/${L / g}`;

  const steps: Step[] = [
    makeStep("common_denominator", L, `Use ${L} as the common denominator`, `${L}`, hintsFor("common_denominator", { L: `${L}` }), [], [L]),
    makeStep("convert", L, `Rewrite both fractions over ${L}`, converted, hintsFor("convert", { L: `${L}`, m1: `${m1}`, m2: `${m2}` }), [converted], [top1, top2]),
    makeStep("combine", null, `${verb === "add" ? "Add" : "Subtract"} the numerators`, g === 1 ? reduced : combined, hintsFor("combine", { verb }), [combined], [top]),
  ];
  if (g > 1) {
    steps.push(makeStep("reduce", g, `Divide top and bottom by ${g}`, reduced, hintsFor("reduce", { g: `${g}` })));
  }

  const twins = opts.twins === false ? [] : FRACTION_TWINS
    .filter((t) => t[4] === sign && !(t[0] === a && t[1] === b))
    .map((t) => buildFractions(t[0], t[1], t[2], t[3], t[4], { twins: false }))
    .filter((p): p is Problem => p !== null)
    .map(twinOf);

  return finalize({
    id: opts.id ?? `fractions:${a}/${b}${sign === 1 ? "+" : "-"}${c}/${d}`,
    family: "fractions",
    statement: `Work out ${a}/${b} ${symbol} ${c}/${d}.`,
    variable: null,
    steps,
    answers: [top / L],
    answerText: reduced,
    twins,
    reflect: REFLECT.fractions,
  });
}

export function buildPercentOf(p: number, M: number, opts: BuildOptions = {}): Problem | null {
  if (!(p > 0) || !(M > 0)) return null;
  const decimal = r9(p / 100);
  const answer = r9(decimal * M);
  const steps: Step[] = [
    makeStep("divide", null, `Write ${fmt(p)}% as a decimal`, fmt(decimal), hintsFor("percent_decimal", { p: fmt(p) }), [], [decimal]),
    makeStep("multiply", M, `Multiply the decimal by ${fmt(M)}`, fmt(answer), hintsFor("percent_of", { M: fmt(M) })),
  ];
  const twins = opts.twins === false ? [] : ([[20, 45], [30, 70], [15, 120], [35, 260], [65, 140]] as const)
    .filter(([tp, tm]) => tp !== p && tm !== M)
    .map(([tp, tm]) => buildPercentOf(tp, tm, { twins: false }))
    .filter((x): x is Problem => x !== null)
    .map(twinOf);
  return finalize({
    id: opts.id ?? `percent:${p}of${M}`,
    family: "percent",
    statement: `What is ${fmt(p)}% of ${fmt(M)}?`,
    variable: null,
    steps,
    answers: [answer],
    answerText: fmt(answer),
    twins,
    reflect: REFLECT.percent,
  });
}

export function buildPercentWhat(A: number, B: number, opts: BuildOptions = {}): Problem | null {
  if (!(A > 0) || !(B > 0)) return null;
  const decimal = r9(A / B);
  const answer = r9(decimal * 100);
  const steps: Step[] = [
    makeStep("divide", B, `Divide ${fmt(A)} by ${fmt(B)}`, fmt(decimal), hintsFor("percent_ratio", { A: fmt(A), B: fmt(B) }), [], [decimal]),
    makeStep("multiply", null, "Multiply the decimal by 100", `${fmt(answer)}%`, hintsFor("percent_scale")),
  ];
  const twins = opts.twins === false ? [] : ([[18, 60], [45, 150], [12, 80], [91, 130], [77, 140]] as const)
    .filter(([ta, tb]) => ta !== A && tb !== B)
    .map(([ta, tb]) => buildPercentWhat(ta, tb, { twins: false }))
    .filter((x): x is Problem => x !== null)
    .map(twinOf);
  return finalize({
    id: opts.id ?? `percent:${A}outof${B}`,
    family: "percent",
    statement: `${fmt(A)} is what percent of ${fmt(B)}?`,
    variable: null,
    steps,
    answers: [answer],
    answerText: `${fmt(answer)}%`,
    twins,
    reflect: REFLECT.percent,
  });
}

export type WordKind = "taxi" | "savings" | "gym" | "perimeter" | "ages";

interface WordSpec {
  story: string;
  equation: string;
  unit: string;
  hints: StepHints;
}

function wordSpec(kind: WordKind, p: number[], names: string[]): WordSpec {
  const [x, y, z] = p as [number, number, number];
  const [first, second] = names as [string, string];
  switch (kind) {
    case "taxi":
      return {
        story: `A taxi charges a flat fee of $${x} plus $${y} per mile. A ride costs $${x + y * z}. How many miles was the ride?`,
        equation: `${y}m + ${x} = ${x + y * z}`,
        unit: "miles",
        hints: hintsFor("model_rate", { v: "m", unit: "miles" }),
      };
    case "savings":
      return {
        story: `${first} has $${x} saved and adds $${y} every week. After how many weeks will the savings reach $${x + y * z}?`,
        equation: `${y}w + ${x} = ${x + y * z}`,
        unit: "weeks",
        hints: hintsFor("model_rate", { v: "w", unit: "weeks" }),
      };
    case "gym":
      return {
        story: `A gym charges a $${x} joining fee and $${y} per month. ${first} has paid $${x + y * z} in total. How many months has ${first} been a member?`,
        equation: `${y}n + ${x} = ${x + y * z}`,
        unit: "months",
        hints: hintsFor("model_rate", { v: "n", unit: "months" }),
      };
    case "perimeter":
      return {
        story: `A rectangle is ${x} cm longer than it is wide. Its perimeter is ${2 * (2 * z + x)} cm. How wide is it?`,
        equation: `2(w + w + ${x}) = ${2 * (2 * z + x)}`,
        unit: "cm",
        hints: hintsFor("model_perimeter", { v: "w" }),
      };
    case "ages":
      return {
        story: `${first} is ${x} years older than ${second}. Their ages add up to ${2 * z + x}. How old is ${second}?`,
        equation: `y + y + ${x} = ${2 * z + x}`,
        unit: "years",
        hints: hintsFor("model_ages", { v: "y" }),
      };
  }
}

const WORD_TWIN_PARAMS: Record<WordKind, number[][]> = {
  taxi: [[5, 3, 9], [4, 2, 13], [7, 6, 11]],
  savings: [[35, 15, 7], [60, 12, 9], [85, 13, 11]],
  gym: [[25, 18, 7], [40, 15, 9], [35, 22, 11]],
  perimeter: [[7, 0, 11], [3, 0, 14], [13, 0, 17]],
  ages: [[6, 0, 17], [9, 0, 13], [11, 0, 23]],
};

/** p holds the numbers of the story; the last entry is always the hidden answer. */
export function buildWord(kind: WordKind, p: number[], names: string[], opts: BuildOptions = {}): Problem | null {
  const spec = wordSpec(kind, p, names);
  const base = buildLinear(spec.equation, { twins: false });
  if (!base) return null;
  const shown = base.statement.replace(/^Solve /, "").replace(/\.$/, "");
  const model = makeStep("model", null, "Write the equation", shown, spec.hints, [shown], []);
  const twins = opts.twins === false ? [] : WORD_TWIN_PARAMS[kind]
    .filter((q) => q[2] !== p[2])
    .map((q) => buildWord(kind, q, ["Noor", "Tomas"], { twins: false }))
    .filter((x): x is Problem => x !== null)
    .map(twinOf);
  return finalize({
    id: opts.id ?? `word:${kind}:${p.join("-")}`,
    family: "word",
    statement: spec.story,
    variable: base.variable,
    steps: [model, ...base.steps],
    answers: base.answers,
    answerText: `${base.answerText} ${spec.unit}`,
    unit: spec.unit,
    twins,
    reflect: REFLECT.word,
  });
}

export function buildPythagoras(a: number, b: number, opts: BuildOptions = {}): Problem | null {
  const expression = `sqrt(${a}^2 + ${b}^2)`;
  const shown = `\u221A(${a}\u00B2 + ${b}\u00B2)`;
  const lead = makeStep("model", null, "Set up the calculation", shown, hintsFor("model_pythagoras"), [shown, `c\u00B2 = ${a}\u00B2 + ${b}\u00B2`], []);
  const twins = opts.twins === false ? [] : ([[9, 12], [8, 15], [12, 16], [20, 21], [7, 24], [11, 60], [16, 30], [28, 45]] as const)
    .filter(([ta]) => ta !== a && ta !== b)
    .map(([ta, tb]) => buildPythagoras(ta, tb, { twins: false }))
    .filter((x): x is Problem => x !== null)
    .map(twinOf);
  const problem = buildArithmetic(expression, {
    id: opts.id ?? `geometry:${a}-${b}`,
    family: "geometry",
    statement: `A right triangle has legs of length ${a} and ${b}. How long is the hypotenuse?`,
    lead,
    twins: false,
  });
  if (!problem || !Number.isInteger(problem.answers[0]!)) return null;
  return { ...problem, twins };
}

/** Turns something a student typed into a problem, when it belongs to a family the sealer can solve. */
function cleanInput(input: string) {
  return input
    .trim()
    .replace(/^(?:please\s+)?(?:solve|evaluate|simplify|calculate|compute|work out|find|what is|what's)\b[\s:]*/i, "")
    .replace(/^for\s+[a-z]\s*[:,]?\s*/i, "")
    .replace(/\s+for\s+[a-z]\s*$/i, "")
    .replace(/[?.!\s]+$/, "");
}

export function equationNotice(input: string): string | null {
  const text = cleanInput(input);
  if (text.length > 80 || !text.includes("=")) return null;
  const parsed = parseMath(text);
  if (!parsed?.variable || parsed.nodes.length !== 2) return null;
  const [l, r] = parsed.nodes.map(evalPoly);
  if (!l || !r) return null;
  const solutions = solve(l, r);
  if (solutions === "all") return "Both sides simplify to the same expression. Every real number works (infinitely many solutions).";
  if (solutions.length === 1 && l.c[2] !== r.c[2]) {
    const root = solutions[0];
    const rounded = Number(root.toPrecision(14));
    const exact = Math.abs(root - rounded) <= Number.EPSILON * 4 * Math.abs(root);
    return `One real solution: ${parsed.variable} ${exact ? "=" : "≈"} ${rounded}.`;
  }
  return solutions.length === 0 ? "This equation has no real solutions." : null;
}

export function problemFromText(input: string): Problem | null {
  const text = cleanInput(input);
  if (!text || text.length > 80) return null;
  const id = `typed:${text}`;

  const of = /^(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)$/i.exec(text);
  if (of) return buildPercentOf(Number(of[1]), Number(of[2]), { id });
  const what = /^(\d+(?:\.\d+)?)\s+is\s+what\s+percent(?:age)?\s+of\s+(\d+(?:\.\d+)?)$/i.exec(text);
  if (what) return buildPercentWhat(Number(what[1]), Number(what[2]), { id });
  const frac = /^(\d+)\s*\/\s*(\d+)\s*([+\-\u2212])\s*(\d+)\s*\/\s*(\d+)$/.exec(text);
  if (frac) return buildFractions(Number(frac[1]), Number(frac[2]), Number(frac[4]), Number(frac[5]), frac[3] === "+" ? 1 : -1, { id });
  if (text.includes("=")) return buildLinear(text, { id }) ?? buildQuadratic(text, { id });
  return buildArithmetic(text, { id });
}

export interface BankEntry {
  id: string;
  title: string;
  build: () => Problem | null;
}

/** The curated problems shown in the workbench. */
export const BANK: BankEntry[] = [
  { id: "lin-1", title: "3x + 7 = 22", build: () => buildLinear("3x + 7 = 22", { id: "lin-1" }) },
  { id: "lin-2", title: "5x \u2212 8 = 27", build: () => buildLinear("5x - 8 = 27", { id: "lin-2" }) },
  { id: "lin-3", title: "2(x + 3) = 14", build: () => buildLinear("2(x + 3) = 14", { id: "lin-3" }) },
  { id: "lin-4", title: "7x + 4 = 3x + 24", build: () => buildLinear("7x + 4 = 3x + 24", { id: "lin-4" }) },
  { id: "lin-5", title: "x/4 + 2 = 5", build: () => buildLinear("x/4 + 2 = 5", { id: "lin-5" }) },
  { id: "quad-1", title: "x\u00B2 \u2212 5x + 6 = 0", build: () => buildQuadratic("x^2 - 5x + 6 = 0", { id: "quad-1" }) },
  { id: "quad-2", title: "x\u00B2 + 2x \u2212 15 = 0", build: () => buildQuadratic("x^2 + 2x - 15 = 0", { id: "quad-2" }) },
  { id: "quad-3", title: "x\u00B2 = 7x \u2212 12", build: () => buildQuadratic("x^2 = 7x - 12", { id: "quad-3" }) },
  { id: "ari-1", title: "3 + 4 \u00D7 (6 \u2212 2)", build: () => buildArithmetic("3 + 4 * (6 - 2)", { id: "ari-1" }) },
  { id: "ari-2", title: "(8 + 4)/3 \u2212 2", build: () => buildArithmetic("(8 + 4) / 3 - 2", { id: "ari-2" }) },
  { id: "ari-3", title: "2 \u00D7 5\u00B2 \u2212 10", build: () => buildArithmetic("2 * 5^2 - 10", { id: "ari-3" }) },
  { id: "fra-1", title: "1/3 + 1/4", build: () => buildFractions(1, 3, 1, 4, 1, { id: "fra-1" }) },
  { id: "fra-2", title: "3/4 \u2212 1/6", build: () => buildFractions(3, 4, 1, 6, -1, { id: "fra-2" }) },
  { id: "fra-3", title: "1/6 + 1/3", build: () => buildFractions(1, 6, 1, 3, 1, { id: "fra-3" }) },
  { id: "pct-1", title: "15% of 80", build: () => buildPercentOf(15, 80, { id: "pct-1" }) },
  { id: "pct-2", title: "30 as a percent of 120", build: () => buildPercentWhat(30, 120, { id: "pct-2" }) },
  { id: "pct-3", title: "35% of 60", build: () => buildPercentOf(35, 60, { id: "pct-3" }) },
  { id: "word-1", title: "Taxi fare", build: () => buildWord("taxi", [3, 2, 7], [], { id: "word-1" }) },
  { id: "word-2", title: "Weekly savings", build: () => buildWord("savings", [40, 15, 8], ["Amara"], { id: "word-2" }) },
  { id: "word-3", title: "Rectangle perimeter", build: () => buildWord("perimeter", [4, 0, 9], [], { id: "word-3" }) },
  { id: "word-4", title: "Two ages", build: () => buildWord("ages", [5, 0, 12], ["Diego", "Mei"], { id: "word-4" }) },
  { id: "geo-1", title: "Legs 6 and 8", build: () => buildPythagoras(6, 8, { id: "geo-1" }) },
  { id: "geo-2", title: "Legs 5 and 12", build: () => buildPythagoras(5, 12, { id: "geo-2" }) },
];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = ["Amara", "Diego", "Mei", "Priya", "Kofi", "Layla", "Tomas", "Aiyana", "Noor", "Jalen", "Sana", "Mateo", "Linh", "Zainab", "Lucas", "Imani"];
const TRIPLES: [number, number][] = [[3, 4], [6, 8], [5, 12], [9, 12], [8, 15], [12, 16], [7, 24], [10, 24], [15, 20], [20, 21]];
const FAMILY_WEIGHTS: [Family, number][] = [
  ["linear", 0.34], ["arithmetic", 0.16], ["fractions", 0.12], ["percent", 0.12], ["quadratic", 0.1], ["word", 0.12], ["geometry", 0.04],
];

/** Deterministic problem generator for the training set. Same seed and index, same problem. */
export function randomProblem(seed: number, index: number): Problem {
  const rng = mulberry32(seed * 7919 + index * 104729 + 17);
  const int = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)]!;
  const id = `gen-${seed}-${index}`;

  for (let attempt = 0; attempt < 40; attempt++) {
    let roll = rng();
    const family = FAMILY_WEIGHTS.find(([, w]) => (roll -= w) < 0)?.[0] ?? "linear";
    let problem: Problem | null = null;
    if (family === "linear") {
      const v = pick(["x", "x", "x", "y", "n", "t"]);
      const a = int(2, 9);
      const b = int(1, 15);
      let x = int(-9, 12);
      if (x === 0) x = 4;
      const shape = int(0, 5);
      if (shape === 0) problem = buildLinear(`${a}${v} + ${b} = ${a * x + b}`, { id });
      else if (shape === 1) problem = buildLinear(`${a}${v} - ${b} = ${a * x - b}`, { id });
      else if (shape === 2) problem = buildLinear(`${a}(${v} + ${b}) = ${a * (x + b)}`, { id });
      else if (shape === 3) {
        const c = int(1, a - 1);
        const d = (a - c) * x + b;
        problem = buildLinear(`${a}${v} + ${b} = ${c}${v} ${d < 0 ? "-" : "+"} ${Math.abs(d)}`, { id });
      } else if (shape === 4) problem = buildLinear(`${v}/${a} + ${b} = ${Math.abs(x) + b}`, { id });
      else problem = buildLinear(`${b + 20} - ${a}${v} = ${b + 20 - a * x}`, { id });
    } else if (family === "arithmetic") {
      const [a, b, c, d] = [int(2, 12), int(2, 9), int(2, 9), int(1, 8)];
      const shape = int(0, 5);
      const expr =
        shape === 0 ? `${a} + ${b} * (${c + d} - ${d})`
        : shape === 1 ? `(${a} + ${b}) * ${c} - ${d}`
        : shape === 2 ? `${a} * ${b} + ${c} * ${d}`
        : shape === 3 ? `${a} * ${b}^2 - ${c}`
        : shape === 4 ? `(${a * c - b} + ${b}) / ${c} + ${d}`
        : `${a + 30} - ${b} * ${c} + ${d}`;
      problem = buildArithmetic(expr, { id });
    } else if (family === "fractions") {
      const dens = [2, 3, 4, 5, 6, 8, 9, 10, 12];
      const b = pick(dens);
      const d = pick(dens);
      problem = buildFractions(int(1, b - 1), b, int(1, d - 1), d, rng() < 0.6 ? 1 : -1, { id });
    } else if (family === "percent") {
      if (rng() < 0.6) problem = buildPercentOf(pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 75, 80]), int(1, 20) * 20, { id });
      else {
        const B = pick([20, 25, 40, 50, 80, 120, 200, 250]);
        const pct = pick([10, 20, 25, 30, 40, 50, 60, 75]);
        const A = (B * pct) / 100;
        problem = Number.isInteger(A) ? buildPercentWhat(A, B, { id }) : null;
      }
    } else if (family === "quadratic") {
      const r1 = int(-9, 9);
      const r2 = int(-9, 9);
      if (r1 !== r2 && r1 !== 0 && r2 !== 0 && r1 + r2 !== 0) {
        const b = -(r1 + r2);
        const c = r1 * r2;
        const sign = (n: number) => (n < 0 ? "-" : "+");
        problem = rng() < 0.7
          ? buildQuadratic(`x^2 ${sign(b)} ${Math.abs(b)}x ${sign(c)} ${Math.abs(c)} = 0`, { id })
          : buildQuadratic(`x^2 = ${-b}x ${sign(-c)} ${Math.abs(c)}`, { id });
      }
    } else if (family === "word") {
      const kind = pick(["taxi", "savings", "gym", "perimeter", "ages"] as const);
      const names = [pick(NAMES), pick(NAMES)];
      if (names[0] === names[1]) continue;
      const params =
        kind === "taxi" ? [int(2, 6), int(2, 4), int(3, 15)]
        : kind === "savings" ? [int(4, 18) * 5, int(5, 20), int(3, 12)]
        : kind === "gym" ? [pick([15, 20, 25, 30, 40]), pick([8, 10, 12, 15, 18, 20]), int(3, 12)]
        : kind === "perimeter" ? [int(2, 9), 0, int(3, 15)]
        : [int(2, 9), 0, int(5, 20)];
      problem = buildWord(kind, params, names, { id });
    } else {
      const [a, b] = pick(TRIPLES);
      problem = buildPythagoras(a, b, { id });
    }
    if (problem) return problem;
  }
  return buildLinear("3x + 7 = 22", { id })!;
}
