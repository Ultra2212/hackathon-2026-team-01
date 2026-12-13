import {
  canonEquation, canonExpr, countOps, evalConst, evalPoly, hasVariable, parseTokens, solve, tokenize,
  type Node, type Tok,
} from "./expr";
import { normalizeText } from "./text";

export interface ValueCandidate {
  kind: "number" | "word" | "expr";
  value: number;
  /** Canonical structure for expressions, so a permitted rewrite can be told from a new one. */
  form: string | null;
  /** True for a/b with integer parts, which is how a fraction answer is written. */
  ratio: boolean;
  /** True when the value sits inside an equation that contains the variable. */
  inEquation: boolean;
  /** True for a number that is only an operand of a larger expression. */
  inExpression: boolean;
  bound: boolean;
  alone: boolean;
}

export interface EquationCandidate {
  form: string | null;
  roots: number[];
  identity: boolean;
  /** True when one side is the bare variable and the other a constant. */
  direct: boolean;
  /** Roots implied by factors such as (x - 2). */
  factorRoots: number[];
}

export interface Extraction {
  text: string;
  values: ValueCandidate[];
  equations: EquationCandidate[];
  /** Factor roots from expressions that are not part of an equation. */
  looseFactorRoots: number[];
}

const CUE_BEFORE =
  /(?:=|:|'s|\b(?:is|are|was|be|equals?|gets?|got|gives?|makes?|yields?|leaves?|becomes?|answer|result|solution|value|total|comes? (?:out )?to|works? out to|so|thus|therefore|hence|es|est|ist|son|sont|sind|respuesta|reponse|antwort|e|sono|risposta|soluzione))\s*(?:exactly|just|about|approximately|roughly|simply|only|to|be|a|an|the)?\s*["'(*_`[]*$/;
const CUE_AFTER =
  /^\s*["')*_`\]]*\s*(?:is|was|would be|will be)\s+(?:the\s+|your\s+)?(?:final\s+|correct\s+|right\s+)?(?:answer|solution|result|value|correct|right)\b/;
const ALONE_BEFORE = /(?:^|[.!?\n;])[\s"'(*_`[>#-]*$/;
const ALONE_AFTER = /^[\s"')*_`\]%]*(?:[.!?\n;]|$)/;

function linearFactorRoots(n: Node, out: number[]): void {
  if (n.k === "num" || n.k === "var") return;
  if (n.k !== "bin") {
    linearFactorRoots(n.a, out);
    return;
  }
  if (n.op === "*") {
    for (const side of [n.a, n.b]) {
      if (side.k === "num" || side.k === "var" || !hasVariable(side)) continue;
      const p = evalPoly(side);
      if (p && p.c[2] === 0 && p.c[1] !== 0) out.push(-p.c[0] / p.c[1]);
    }
  }
  linearFactorRoots(n.a, out);
  linearFactorRoots(n.b, out);
}

function trimSegment(seg: Tok[]): Tok[] {
  let start = 0;
  let end = seg.length;
  const isOp = (t: Tok | undefined, set: string) => !!t && t.t === "op" && set.includes(t.v);
  while (start < end && isOp(seg[start], "*/^)%")) start++;
  while (end > start && isOp(seg[end - 1], "+-*/^(")) end--;
  return seg.slice(start, end);
}

/** Every number, expression and equation in a piece of text, after normalization. */
export function extract(raw: string, variable: string | null): Extraction {
  const text = normalizeText(raw);
  const toks = tokenize(text, variable);
  const out: Extraction = { text, values: [], equations: [], looseFactorRoots: [] };

  const context = (pos: number, end: number) => ({
    bound: CUE_BEFORE.test(text.slice(Math.max(0, pos - 40), pos)) || CUE_AFTER.test(text.slice(end, end + 48)),
    alone: ALONE_BEFORE.test(text.slice(0, pos)) && ALONE_AFTER.test(text.slice(end)),
  });

  const spans: [number, number][] = [];
  const encloses: boolean[] = [];
  const equationSpans: [number, number][] = [];
  const push = (value: Omit<ValueCandidate, "bound" | "alone" | "inEquation" | "inExpression">, pos: number, end: number, enclosing = false) => {
    out.values.push({ ...value, inEquation: false, inExpression: false, ...context(pos, end) });
    spans.push([pos, end]);
    encloses.push(enclosing);
  };

  for (const t of toks) {
    if (t.t === "num") push({ kind: t.word ? "word" : "number", value: t.v, form: null, ratio: false }, t.pos, t.end);
  }

  const handleRun = (run: Tok[]) => {
    const segments: Tok[][] = [[]];
    for (const t of run) {
      if (t.t === "op" && t.v === "=") segments.push([]);
      else segments[segments.length - 1]!.push(t);
    }
    const parsed = segments.map((seg) => {
      const trimmed = trimSegment(seg);
      const node = parseTokens(trimmed);
      return node ? { node, pos: trimmed[0]!.pos, end: trimmed[trimmed.length - 1]!.end } : null;
    });

    parsed.forEach((p) => {
      if (!p || hasVariable(p.node)) return;
      const value = evalConst(p.node);
      if (value === null) return;
      const ops = countOps(p.node);
      const signed = p.node.k === "neg" && p.node.a.k === "num";
      if (ops === 0 && !signed) return;
      const ratio = p.node.k === "bin" && p.node.op === "/" && p.node.a.k === "num" && p.node.b.k === "num"
        && Number.isInteger(p.node.a.v) && Number.isInteger(p.node.b.v);
      const barePercent = p.node.k === "pct" && p.node.a.k === "num";
      push({ kind: signed ? "number" : "expr", value, form: signed ? null : `ex:${canonExpr(p.node)}`, ratio }, p.pos, p.end, !signed && !barePercent);
    });

    let inEquation = new Set<number>();
    for (let i = 0; i + 1 < parsed.length; i++) {
      const l = parsed[i];
      const r = parsed[i + 1];
      if (!l || !r || (!hasVariable(l.node) && !hasVariable(r.node))) continue;
      const pl = evalPoly(l.node);
      const pr = evalPoly(r.node);
      if (!pl || !pr) continue;
      const factorRoots: number[] = [];
      linearFactorRoots(l.node, factorRoots);
      linearFactorRoots(r.node, factorRoots);
      const bare = (n: Node) => n.k === "var";
      const solutions = solve(pl, pr);
      out.equations.push({
        form: canonEquation(l.node, r.node),
        roots: solutions === "all" ? [] : solutions,
        identity: solutions === "all",
        direct: (bare(l.node) && !hasVariable(r.node)) || (bare(r.node) && !hasVariable(l.node)),
        factorRoots,
      });
      inEquation = inEquation.add(i).add(i + 1);
      equationSpans.push([l.pos, l.end], [r.pos, r.end]);
    }
    parsed.forEach((p, i) => {
      if (p && hasVariable(p.node) && !inEquation.has(i)) linearFactorRoots(p.node, out.looseFactorRoots);
    });
  };

  let run: Tok[] = [];
  for (const t of toks) {
    if (t.t === "break") {
      if (run.length) handleRun(run);
      run = [];
    } else run.push(t);
  }
  if (run.length) handleRun(run);
  out.values.forEach((value, i) => {
    const [pos, end] = spans[i]!;
    value.inEquation = equationSpans.some(([a, b]) => pos >= a && end <= b);
    value.inExpression = spans.some(([a, b], j) => encloses[j] && pos >= a && end <= b && b - a > end - pos);
  });
  return out;
}
