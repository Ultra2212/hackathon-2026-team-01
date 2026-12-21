import Decimal from "decimal.js";
import { WORD_MARK } from "./text";

export type Tok =
  | { t: "num"; v: number; word: boolean; pos: number; end: number }
  | { t: "var"; v: string; pos: number; end: number }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^" | "(" | ")" | "=" | "%"; pos: number; end: number }
  | { t: "fn"; v: "sqrt"; pos: number; end: number }
  | { t: "break"; pos: number; end: number };

export type Node =
  | { k: "num"; v: number }
  | { k: "var"; name: string }
  | { k: "neg"; a: Node }
  | { k: "pct"; a: Node }
  | { k: "sqrt"; a: Node }
  | { k: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node };

/** Coefficients of 1, v and v squared. */
export interface Poly {
  c: [number, number, number];
  v: string | null;
}

const NUMBER = new RegExp(`${WORD_MARK}?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|${WORD_MARK}?\\.\\d+`, "y");
const WORD = /[a-z]+/y;
const OPS = new Set(["+", "-", "*", "/", "^", "(", ")", "=", "%"]);
const VARIABLE_LETTERS = new Set("xyzntmkpqrwhbcd");

export function tokenize(text: string, variable: string | null): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === " " || ch === "\t") {
      i++;
      continue;
    }
    NUMBER.lastIndex = i;
    const num = NUMBER.exec(text);
    if (num) {
      const raw = num[0];
      const word = raw.startsWith(WORD_MARK);
      toks.push({ t: "num", v: Number(raw.replace(WORD_MARK, "").replace(/,/g, "")), word, pos: i, end: i + raw.length });
      i += raw.length;
      continue;
    }
    WORD.lastIndex = i;
    const letters = WORD.exec(text);
    if (letters) {
      const w = letters[0];
      const end = i + w.length;
      if (w === "sqrt") toks.push({ t: "fn", v: "sqrt", pos: i, end });
      else if (w.length === 1 && (w === variable || VARIABLE_LETTERS.has(w))) toks.push({ t: "var", v: w, pos: i, end });
      else toks.push({ t: "break", pos: i, end });
      i = end;
      continue;
    }
    if (OPS.has(ch)) toks.push({ t: "op", v: ch as never, pos: i, end: i + 1 });
    else toks.push({ t: "break", pos: i, end: i + 1 });
    i++;
  }
  return toks;
}

class Parser {
  private i = 0;
  constructor(private readonly toks: Tok[]) {}

  private peek(): Tok | undefined {
    return this.toks[this.i];
  }

  private isOp(v: string): boolean {
    const t = this.peek();
    return !!t && t.t === "op" && t.v === v;
  }

  parse(): Node {
    const node = this.expr();
    if (this.i !== this.toks.length) throw new Error("trailing tokens");
    return node;
  }

  private expr(): Node {
    let a = this.term();
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.toks[this.i++] as { v: "+" | "-" }).v;
      a = { k: "bin", op, a, b: this.term() };
    }
    return a;
  }

  private term(): Node {
    let a = this.unary();
    for (;;) {
      const t = this.peek();
      if (!t) break;
      if (t.t === "op" && (t.v === "*" || t.v === "/")) {
        this.i++;
        a = { k: "bin", op: t.v, a, b: this.unary() };
      } else if (t.t === "var" || t.t === "fn" || (t.t === "op" && t.v === "(")) {
        a = { k: "bin", op: "*", a, b: this.power() };
      } else break;
    }
    return a;
  }

  private unary(): Node {
    if (this.isOp("-")) {
      this.i++;
      return { k: "neg", a: this.unary() };
    }
    if (this.isOp("+")) {
      this.i++;
      return this.unary();
    }
    return this.power();
  }

  private power(): Node {
    const base = this.postfix();
    if (this.isOp("^")) {
      this.i++;
      return { k: "bin", op: "^", a: base, b: this.unary() };
    }
    return base;
  }

  private postfix(): Node {
    let a = this.primary();
    while (this.isOp("%")) {
      this.i++;
      a = { k: "pct", a };
    }
    return a;
  }

  private primary(): Node {
    const t = this.toks[this.i++];
    if (!t) throw new Error("unexpected end");
    if (t.t === "num") return { k: "num", v: t.v };
    if (t.t === "var") return { k: "var", name: t.v };
    if (t.t === "fn") return { k: "sqrt", a: this.primary() };
    if (t.t === "op" && t.v === "(") {
      const inner = this.expr();
      if (!this.isOp(")")) throw new Error("missing )");
      this.i++;
      return inner;
    }
    throw new Error("unexpected token");
  }
}

export function parseTokens(toks: Tok[]): Node | null {
  if (toks.length === 0) return null;
  try {
    return new Parser(toks).parse();
  } catch {
    return null;
  }
}

// Subtract decimal inputs before converting back to binary floating point.
// Rounding the result of a native subtraction loses significant digits.
export function decimalDifference(a: number, b: number): number {
  if (Number.isInteger(a) && Number.isInteger(b)) return a - b;
  return new Decimal(a).minus(b).toNumber();
}

function mul(a: Poly, b: Poly): Poly {
  const v = a.v ?? b.v;
  if (a.v && b.v && a.v !== b.v) throw new Error("two variables");
  const c: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const left = a.c[i], right = b.c[j];
      if (!left || !right) continue;
      const term = Number.isInteger(left) && Number.isInteger(right)
        ? left * right : new Decimal(left).times(right).toNumber();
      if (term === 0) continue;
      if (i + j > 2) throw new Error("degree too high");
      c[i + j] = decimalDifference(c[i + j], -term);
    }
  }
  return { c, v: c[1] !== 0 || c[2] !== 0 ? v : null };
}

function isConst(p: Poly): boolean {
  return p.c[1] === 0 && p.c[2] === 0;
}

function evalPolyUnsafe(n: Node): Poly {
  switch (n.k) {
    case "num":
      return { c: [n.v, 0, 0], v: null };
    case "var":
      return { c: [0, 1, 0], v: n.name };
    case "neg": {
      const a = evalPolyUnsafe(n.a);
      return { c: [-a.c[0], -a.c[1], -a.c[2]], v: a.v };
    }
    case "pct": {
      const a = evalPolyUnsafe(n.a);
      return { c: [a.c[0] / 100, a.c[1] / 100, a.c[2] / 100], v: a.v };
    }
    case "sqrt": {
      const a = evalPolyUnsafe(n.a);
      if (!isConst(a) || a.c[0] < 0) throw new Error("root of non-constant");
      return { c: [Math.sqrt(a.c[0]), 0, 0], v: null };
    }
    case "bin": {
      const a = evalPolyUnsafe(n.a);
      const b = evalPolyUnsafe(n.b);
      if (n.op === "+" || n.op === "-") {
        if (a.v && b.v && a.v !== b.v) throw new Error("two variables");
        const combine = (i: number) => decimalDifference(a.c[i], n.op === "+" ? -b.c[i] : b.c[i]);
        const c: [number, number, number] = [combine(0), combine(1), combine(2)];
        return { c, v: c[1] !== 0 || c[2] !== 0 ? (a.v ?? b.v) : null };
      }
      if (n.op === "*") return mul(a, b);
      if (n.op === "/") {
        if (!isConst(b) || b.c[0] === 0) throw new Error("bad divisor");
        return { c: [a.c[0] / b.c[0], a.c[1] / b.c[0], a.c[2] / b.c[0]], v: a.v };
      }
      if (!isConst(b)) throw new Error("variable exponent");
      const e = b.c[0];
      if (isConst(a)) {
        const value = Math.pow(a.c[0], e);
        if (!Number.isFinite(value)) throw new Error("bad power");
        return { c: [value, 0, 0], v: null };
      }
      if (e === 0) return { c: [1, 0, 0], v: null };
      if (e === 1) return a;
      if (e === 2) return mul(a, a);
      throw new Error("degree too high");
    }
  }
}

export function evalPoly(n: Node): Poly | null {
  try {
    const p = evalPolyUnsafe(n);
    return p.c.every(Number.isFinite) ? p : null;
  } catch {
    return null;
  }
}

export function evalConst(n: Node): number | null {
  const p = evalPoly(n);
  return p && isConst(p) ? p.c[0] : null;
}

export function hasVariable(n: Node): boolean {
  switch (n.k) {
    case "num":
      return false;
    case "var":
      return true;
    case "bin":
      return hasVariable(n.a) || hasVariable(n.b);
    default:
      return hasVariable(n.a);
  }
}

export function countOps(n: Node): number {
  switch (n.k) {
    case "num":
    case "var":
      return 0;
    case "bin":
      return 1 + countOps(n.a) + countOps(n.b);
    case "neg":
      return n.a.k === "num" ? 0 : 1 + countOps(n.a);
    default:
      return 1 + countOps(n.a);
  }
}

/** Real roots of l = r for polynomials of degree two or less. */
export function solve(l: Poly, r: Poly): number[] | "all" {
  if (l.v && r.v && l.v !== r.v) return [];
  const [c0, c1, c2] = l.c.map((coefficient, i) => decimalDifference(coefficient, r.c[i]));
  if (c2 !== 0) {
    const disc = new Decimal(c1).times(c1).minus(new Decimal(c2).times(c0).times(4)).toNumber();
    if (disc < 0) return [];
    if (disc === 0) return [-c1 / (2 * c2)];
    // Use the product of the roots to avoid cancellation in the smaller root.
    const q = -0.5 * (c1 + (c1 < 0 ? -1 : 1) * Math.sqrt(disc));
    return [q / c2, c0 / q].sort((a, b) => a - b);
  }
  if (c1 !== 0) return [new Decimal(-c0).div(c1).toNumber()];
  return c0 === 0 ? "all" : [];
}

// Avoid rounding a small coefficient or root to zero before solving or grading.
export function roundDecimal(v: number): number {
  return Number(v.toPrecision(15));
}

export function canonNum(v: number): string {
  if (!Number.isFinite(v)) return "nan";
  const r = roundDecimal(v);
  return r === 0 ? "0" : String(r);
}

export function canonExpr(n: Node): string {
  switch (n.k) {
    case "num":
      return canonNum(n.v);
    case "var":
      return n.name;
    case "neg":
      return `(-${canonExpr(n.a)})`;
    case "pct":
      return `(${canonExpr(n.a)}%)`;
    case "sqrt":
      return `sqrt(${canonExpr(n.a)})`;
    case "bin": {
      let a = canonExpr(n.a);
      let b = canonExpr(n.b);
      if ((n.op === "+" || n.op === "*") && a > b) [a, b] = [b, a];
      return `(${a}${n.op}${b})`;
    }
  }
}

/** Counts products that still hold the variable inside a group, such as 2(x + 3) or (x - 2)(x - 3). */
function groupedProducts(n: Node): number {
  if (n.k === "num" || n.k === "var") return 0;
  if (n.k !== "bin") return groupedProducts(n.a);
  const nested = groupedProducts(n.a) + groupedProducts(n.b);
  if (n.op !== "*") return nested;
  const grouped = (side: Node) => side.k !== "num" && side.k !== "var" && hasVariable(side);
  return nested + (grouped(n.a) || grouped(n.b) ? 1 : 0);
}

function variableLeaves(n: Node): number {
  if (n.k === "num") return 0;
  if (n.k === "var") return 1;
  return n.k === "bin" ? variableLeaves(n.a) + variableLeaves(n.b) : variableLeaves(n.a);
}

/** Order-insensitive identity of an equation. Expanded, factored and uncollected forms stay distinct. */
export function canonEquation(l: Node, r: Node): string | null {
  const pl = evalPoly(l);
  const pr = evalPoly(r);
  if (!pl || !pr) return null;
  const side = (p: Poly) => `${p.v ?? ""}:${p.c.map(canonNum).join(",")}`;
  const sides = [side(pl), side(pr)].sort();
  return `eq:${groupedProducts(l) + groupedProducts(r)}:${variableLeaves(l) + variableLeaves(r)}:${sides.join("|")}`;
}

export function toFraction(v: number, maxDen = 1000): [number, number] | null {
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(v * q);
    if (Math.abs(v - p / q) <= Number.EPSILON * 4 * Math.abs(v)) return [p, q];
  }
  return null;
}

const MINUS = "\u2212";
const TIMES = "\u00D7";

export function fmt(v: number): string {
  const r = v;
  const abs = Math.abs(r);
  let body: string;
  if (abs > 0 && abs < 0.001) {
    // Keep the displayed form parseable by the tutor (no exponent notation).
    const [digits, exponent] = String(abs).split("e-");
    body = exponent ? "0." + "0".repeat(Number(exponent) - 1) + digits.replace(".", "") : digits;
  } else if (Number.isInteger(abs)) body = String(abs);
  else {
    const frac = toFraction(abs, 12);
    const short = Number(abs.toFixed(3)) === abs;
    body = frac && !short ? `${frac[0]}/${frac[1]}` : String(abs);
  }
  return r < 0 ? `${MINUS}${body}` : body;
}

const isAtom = (n: Node) => n.k === "num" || (n.k === "neg" && n.a.k === "num");

export function show(n: Node, parent = 0, leading = true): string {
  switch (n.k) {
    case "num":
      return fmt(n.v);
    case "var":
      return n.name;
    case "pct":
      return `${show(n.a, 5, false)}%`;
    case "sqrt":
      return `\u221A(${show(n.a)})`;
    case "neg": {
      const s = `${MINUS}${show(n.a, 3, false)}`;
      return parent > 0 && !leading ? `(${s})` : s;
    }
    case "bin": {
      const prec = n.op === "+" || n.op === "-" ? 1 : n.op === "^" ? 4 : 2;
      let s: string;
      if (n.op === "^") {
        const base = show(n.a, 5, false);
        const exp = n.b.k === "num" ? n.b.v : null;
        s = exp === 2 ? `${base}\u00B2` : exp === 3 ? `${base}\u00B3` : `${base}^${show(n.b, 5, false)}`;
      } else if (n.op === "*") {
        s = hasVariable(n.b)
          ? `${show(n.a, 2, leading)}${show(n.b, 3, false)}`
          : `${show(n.a, 2, leading)} ${TIMES} ${show(n.b, 3, false)}`;
      } else if (n.op === "/") {
        s = `${show(n.a, 2, leading)}/${show(n.b, 3, false)}`;
      } else {
        s = `${show(n.a, 1, leading)} ${n.op === "+" ? "+" : MINUS} ${show(n.b, n.op === "-" ? 1.5 : 1, false)}`;
      }
      return prec < parent ? `(${s})` : s;
    }
  }
}

export interface Reduction {
  node: Node;
  sub: Node;
  value: number;
}

const literal = (v: number): Node => (v < 0 ? { k: "neg", a: { k: "num", v: -v } } : { k: "num", v });

/** Carries out the one operation that the order of operations puts next. */
export function reduceOnce(n: Node): Reduction | null {
  if (isAtom(n) || n.k === "var" || n.k === "num") return null;
  if (n.k === "bin") {
    if (isAtom(n.a) && isAtom(n.b)) {
      const value = evalConst(n);
      return value === null ? null : { node: literal(value), sub: n, value };
    }
    const left = reduceOnce(n.a);
    if (left) return { node: { ...n, a: left.node }, sub: left.sub, value: left.value };
    const right = reduceOnce(n.b);
    return right ? { node: { ...n, b: right.node }, sub: right.sub, value: right.value } : null;
  }
  if (isAtom(n.a)) {
    const value = evalConst(n);
    return value === null ? null : { node: literal(value), sub: n, value };
  }
  const inner = reduceOnce(n.a);
  return inner ? { node: { ...n, a: inner.node }, sub: inner.sub, value: inner.value } : null;
}
