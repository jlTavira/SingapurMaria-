import { LANGUAGE_KINDS } from "./language.js";

export const ROUND_SIZE = 10;

export function makeSequence(random = Math.random) {
  const step = 1 + Math.floor(random() * 10);
  const start = Math.floor(random() * (101 - step * 4));
  const descending = random() < 0.5;
  const numbers = Array.from({ length: 5 }, (_, i) =>
    start + (descending ? 4 - i : i) * step
  );
  const missingIndex = Math.floor(random() * numbers.length);
  return { kind: "sequence", numbers, missingIndex, answer: numbers[missingIndex] };
}

export const WORKSHEET_KINDS = ["missingFactor", "repeatedSum", "table", "operation", "chain", "combined", "tens", "twoDigit"];
export const KINDS = ["multiply", "divide", "sequence", ...WORKSHEET_KINDS, ...LANGUAGE_KINDS];
export const COMPLETION_KINDS = [...KINDS, "mixed", "exam1", "exam2"];
const SUBJECTS = ["math", "language", "science", "social", "english"];

const pick = (random, min, max) => min + Math.floor(random() * (max - min + 1));

function distinct(random, count, min, max) {
  const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function validateTable(table) {
  if (table !== "all" && (!Number.isInteger(table) || table < 2 || table > 10)) {
    throw new Error("Tabla desconocida");
  }
}

function pickFactor(table, random) {
  validateTable(table);
  return table === "all" ? pick(random, 2, 10) : table;
}

const number = (text, missing = false) => ({ type: "number", text: String(text), missing });
const operator = (symbol, text, missing = false) => ({ type: "operation", operator: symbol, text: String(text), missing });

function makeMissingFactor(random, table) {
  const factor = pickFactor(table, random);
  const other = pick(random, 0, 10);
  const total = factor * other;
  const prompt = random() < 0.5 ? `${factor} × ? = ${total}` : `? × ${factor} = ${total}`;
  return { kind: "missingFactor", prompt, answer: other };
}

function makeRepeatedSum(random, table) {
  const factor = pickFactor(table, random);
  const times = pick(random, 2, 6);
  const total = factor * times;
  return {
    kind: "repeatedSum",
    factor,
    sum: `${Array(times).fill(factor).join(" + ")} = ${total}`,
    prompt: `${factor} × ? = ${total}`,
    answer: times
  };
}

function makeTable(random) {
  const rows = distinct(random, 3, 1, 10);
  const cols = distinct(random, 4, 0, 10);
  const missing = { row: pick(random, 0, 2), col: pick(random, 0, 3) };
  return {
    kind: "table",
    rows,
    cols,
    missing,
    prompt: "¿Qué número falta en la tabla?",
    answer: rows[missing.row] * cols[missing.col]
  };
}

function makeOperation(random) {
  const symbol = ["+", "−", "×"][pick(random, 0, 2)];
  let start;
  let amount;
  let end;
  if (symbol === "+") {
    start = pick(random, 0, 20);
    amount = pick(random, 1, 9);
    end = start + amount;
  } else if (symbol === "−") {
    start = pick(random, 2, 20);
    amount = pick(random, 1, Math.min(start, 9));
    end = start - amount;
  } else {
    start = pick(random, 1, 10);
    amount = pick(random, 1, 5);
    end = start * amount;
  }
  return {
    kind: "operation",
    model: [number(start), operator(symbol, "?", true), number(end)],
    prompt: "¿Qué número falta en la operación?",
    answer: amount
  };
}

function makeChain(random) {
  let value = pick(random, 1, 10);
  const values = [value];
  const steps = [];
  for (let i = 0; i < 3; i++) {
    let symbol = ["+", "−", "×"][pick(random, 0, 2)];
    let amount;
    if (symbol === "−" && value === 0) symbol = "+";
    if (symbol === "×") {
      amount = pick(random, 1, 3);
      if (value * amount > 60) symbol = "+";
    }
    if (symbol === "+") amount = pick(random, 1, 9);
    if (symbol === "−") amount = pick(random, 1, Math.min(value, 9));
    value = symbol === "+" ? value + amount : symbol === "−" ? value - amount : value * amount;
    values.push(value);
    steps.push({ symbol, amount });
  }
  const missing = pick(random, 1, 3);
  const model = [number(values[0], false)];
  steps.forEach((step, i) => {
    model.push(operator(step.symbol, step.amount));
    model.push(i + 1 === missing ? number("?", true) : number(values[i + 1]));
  });
  return { kind: "chain", model, prompt: "¿Qué número falta en la cadena?", answer: values[missing] };
}

function makeCombined(random) {
  const first = pick(random, 1, 3);
  const second = pick(random, 1, 9);
  let value = first * second;
  const parts = [`${first} × ${second}`];
  for (let i = 0; i < 2; i++) {
    const plus = value === 0 || random() < 0.5;
    const amount = plus ? pick(random, 1, 9) : pick(random, 1, Math.min(value, 9));
    value += plus ? amount : -amount;
    parts.push(`${plus ? "+" : "−"} ${amount}`);
  }
  return { kind: "combined", prompt: `${parts.join(" ")} = ?`, answer: value };
}

function makeTens(random) {
  const base = pick(random, 1, 9);
  const power = random() < 0.5 ? 10 : 100;
  return { kind: "tens", power, prompt: `${base} × ${power} = ?`, answer: base * power };
}

function makeTwoDigit(random) {
  const multiplier = pick(random, 2, 3);
  const base = pick(random, 10, 99);
  const prompt = random() < 0.5 ? `${base} × ${multiplier} = ?` : `${multiplier} × ${base} = ?`;
  return { kind: "twoDigit", prompt, answer: base * multiplier };
}

const worksheetMakers = {
  missingFactor: makeMissingFactor,
  repeatedSum: makeRepeatedSum,
  table: makeTable,
  operation: makeOperation,
  chain: makeChain,
  combined: makeCombined,
  tens: makeTens,
  twoDigit: makeTwoDigit
};

export function makeQuestion(operation, table, random = Math.random) {
  if (operation === "sequence") return makeSequence(random);
  if (Object.hasOwn(worksheetMakers, operation)) return worksheetMakers[operation](random, table);
  if (!["multiply", "divide", "mixed"].includes(operation)) {
    throw new Error("Operación desconocida");
  }
  validateTable(table);
  const kind = operation === "mixed" ? (random() < 0.5 ? "multiply" : "divide") : operation;
  const factor = table === "all" ? 2 + Math.floor(random() * 9) : table;
  const groups = 1 + Math.floor(random() * 10);
  if (kind === "multiply") {
    return { kind, factor, groups, left: groups, right: factor, answer: groups * factor };
  }
  return { kind, factor, groups, left: groups * factor, right: factor, answer: groups };
}

export function emptyProgress() {
  return {
    ...Object.fromEntries(KINDS.map(kind => [kind, { solved: 0, firstTry: 0 }])),
    sessions: 0,
    maryPoints: 0,
    subjectPoints: Object.fromEntries(SUBJECTS.map(subject => [subject, 0])),
    activityPoints: Object.fromEntries(COMPLETION_KINDS.map(kind => [kind, 0])),
    completions: Object.fromEntries(COMPLETION_KINDS.map(kind => [kind, 0]))
  };
}

export function isValidProgress(value) {
  if (!value || typeof value !== "object") return false;
  return KINDS.filter(kind => kind === "multiply" || kind === "divide" || Object.hasOwn(value, kind)).every(kind => {
    const item = value[kind];
    return item && Number.isSafeInteger(item.solved) && item.solved >= 0 &&
      Number.isSafeInteger(item.firstTry) && item.firstTry >= 0 && item.firstTry <= item.solved;
  }) && Number.isSafeInteger(value.sessions) && value.sessions >= 0 &&
    (!Object.hasOwn(value, "maryPoints") || (Number.isSafeInteger(value.maryPoints) && value.maryPoints >= 0)) &&
    (!Object.hasOwn(value, "subjectPoints") ||
      (value.subjectPoints !== null && typeof value.subjectPoints === "object" && !Array.isArray(value.subjectPoints) &&
       Object.values(value.subjectPoints).every(count => Number.isSafeInteger(count) && count >= 0))) &&
    (!Object.hasOwn(value, "activityPoints") ||
      (value.activityPoints !== null && typeof value.activityPoints === "object" && !Array.isArray(value.activityPoints) &&
       Object.values(value.activityPoints).every(count => Number.isSafeInteger(count) && count >= 0))) &&
    (!Object.hasOwn(value, "completions") ||
      (value.completions !== null && typeof value.completions === "object" && !Array.isArray(value.completions) &&
       Object.values(value.completions).every(count => Number.isSafeInteger(count) && count >= 0)));
}

export function normalizeProgress(value) {
  if (!isValidProgress(value)) throw new Error("El progreso guardado no es válido");
  const defaults = emptyProgress();
  return {
    ...defaults, ...value,
    completions: { ...defaults.completions, ...value.completions },
    subjectPoints: { ...defaults.subjectPoints, ...value.subjectPoints },
    activityPoints: { ...defaults.activityPoints, ...value.activityPoints }
  };
}

export function recordSolved(progress, kind, firstTry) {
  progress[kind].solved += 1;
  if (firstTry) progress[kind].firstTry += 1;
}

export function recordCompletion(progress, kind) {
  if (!COMPLETION_KINDS.includes(kind)) throw new Error(`Actividad desconocida: ${kind}`);
  progress.completions[kind] += 1;
}

export function completeActivity(progress, kind, grade, mistakes = 0) {
  if (!COMPLETION_KINDS.includes(kind)) throw new Error(`Actividad desconocida: ${kind}`);
  if (!Number.isSafeInteger(mistakes) || mistakes < 0) throw new Error("Número de fallos no válido");
  const isExam = kind === "exam1" || kind === "exam2";
  if (isExam && (!Number.isFinite(grade) || grade < 0 || grade > 10 || !Number.isSafeInteger(grade * 10))) {
    throw new Error("Nota de examen no válida");
  }
  if (isExam && grade <= 6) return 0;
  const isTheory = kind === "definitions1" || kind === "definitions2";
  const points = isExam ? grade * 10 : Math.max(0, isTheory ? 20 - 2 * mistakes : 10 - mistakes);
  const subject = isExam || LANGUAGE_KINDS.includes(kind) ? "language" : "math";
  if (!Number.isSafeInteger(progress.maryPoints + points) || !Number.isSafeInteger(progress.subjectPoints[subject] + points) ||
      !Number.isSafeInteger(progress.activityPoints[kind] + points)) {
    throw new Error("La puntuación supera el máximo permitido");
  }
  recordCompletion(progress, kind);
  progress.maryPoints += points;
  progress.subjectPoints[subject] += points;
  progress.activityPoints[kind] += points;
  return points;
}
