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

export function makeQuestion(operation, table, random = Math.random) {
  if (operation === "sequence") return makeSequence(random);
  if (!["multiply", "divide", "mixed"].includes(operation)) {
    throw new Error("Operación desconocida");
  }
  if (table !== "all" && (!Number.isInteger(table) || table < 2 || table > 10)) {
    throw new Error("Tabla desconocida");
  }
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
    multiply: { solved: 0, firstTry: 0 },
    divide: { solved: 0, firstTry: 0 },
    sequence: { solved: 0, firstTry: 0 },
    sessions: 0
  };
}

export function isValidProgress(value) {
  if (!value || typeof value !== "object") return false;
  return ["multiply", "divide", ...(Object.hasOwn(value, "sequence") ? ["sequence"] : [])].every(kind => {
    const item = value[kind];
    return item && Number.isSafeInteger(item.solved) && item.solved >= 0 &&
      Number.isSafeInteger(item.firstTry) && item.firstTry >= 0 && item.firstTry <= item.solved;
  }) && Number.isSafeInteger(value.sessions) && value.sessions >= 0;
}

export function normalizeProgress(value) {
  if (!isValidProgress(value)) throw new Error("El progreso guardado no es válido");
  return { ...value, sequence: value.sequence || { solved: 0, firstTry: 0 } };
}

export function recordSolved(progress, kind, firstTry) {
  progress[kind].solved += 1;
  if (firstTry) progress[kind].firstTry += 1;
}
