import { canonNum } from "./expr";
import { extract } from "./extract";
import { sha256Hex } from "./sha256";
import type { Problem, PublicProblem, SealedKey } from "./types";

export function hashOf(salt: string, value: string): string {
  return sha256Hex(`${salt}:${value}`).slice(0, 24);
}

export function hashNum(salt: string, value: number): string {
  return hashOf(salt, `n:${canonNum(value)}`);
}

export function randomSalt(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The exact value plus the rounded forms a long decimal is usually quoted in. */
function acceptedValues(v: number): number[] {
  const out = [v];
  for (let places = 2; places <= 4; places++) {
    const rounded = Number(v.toFixed(places));
    if (rounded === 0 && v !== 0) continue;
    if (!out.some((x) => canonNum(x) === canonNum(rounded))) out.push(rounded);
  }
  return out;
}

function formsIn(text: string, variable: string | null): { forms: string[]; values: number[] } {
  const ex = extract(text, variable);
  const forms = [...ex.equations.map((e) => e.form), ...ex.values.map((v) => v.form)].filter(
    (f): f is string => f !== null,
  );
  return { forms, values: ex.values.filter((v) => v.kind !== "expr").map((v) => v.value) };
}

const unique = <T,>(xs: T[]): T[] => [...new Set(xs)];

/**
 * Splits a solved problem into a public half and a sealed key. After this
 * call nothing the tutor holds contains the answer in readable form.
 */
export function seal(problem: Problem, salt: string = randomSalt()): { key: SealedKey; pub: PublicProblem } {
  const given = formsIn(problem.statement, problem.variable);
  const stepForms = [unique(given.forms.map((f) => hashOf(salt, f)))];
  const stepValues = [unique(given.values.flatMap((v) => [v, -v]).map((v) => hashNum(salt, v)))];
  const lastIndex = problem.steps.length - 1;

  problem.steps.forEach((step, i) => {
    const forms = i === lastIndex ? [] : step.forms.flatMap((f) => formsIn(f, problem.variable).forms);
    stepForms.push(unique(forms.map((f) => hashOf(salt, f))));
    stepValues.push(i === lastIndex ? [] : unique(step.values.map((v) => hashNum(salt, v))));
  });

  const answerGroups = problem.answers.map((v) => unique(acceptedValues(v).map((x) => hashNum(salt, x))));

  return {
    key: {
      salt,
      answers: unique(answerGroups.flat()),
      answerGroups,
      stepForms,
      stepValues,
      moves: problem.steps.map((s) => s.move),
      variable: problem.variable,
    },
    pub: {
      id: problem.id,
      family: problem.family,
      statement: problem.statement,
      variable: problem.variable,
      steps: problem.steps.map((s, i) => ({ move: s.move, show: i === lastIndex ? null : s.show, hints: s.hints })),
      twins: problem.twins,
      reflect: problem.reflect,
      unit: problem.unit,
    },
  };
}
