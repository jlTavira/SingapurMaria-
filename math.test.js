import test from "node:test";
import assert from "node:assert/strict";
import { makeQuestion, makeSequence, emptyProgress, isValidProgress, normalizeProgress, recordSolved, ROUND_SIZE } from "./math.js";

test("las tablas y las operaciones generan ejercicios correctos", () => {
  for (const kind of ["multiply", "divide"]) {
    for (let table = 2; table <= 10; table++) {
      for (let group = 1; group <= 10; group++) {
        const q = makeQuestion(kind, table, () => (group - 1) / 10);
        assert.equal(q.factor, table);
        assert.equal(q.groups, group);
        assert.equal(q.answer, kind === "multiply" ? q.left * q.right : q.left / q.right);
        assert.equal(Number.isInteger(q.answer), true);
      }
    }
  }
});

test("el modo mixto y todas las tablas cubren los extremos", () => {
  assert.equal(makeQuestion("mixed", "all", () => 0).kind, "multiply");
  const last = makeQuestion("mixed", "all", () => 0.999);
  assert.equal(last.kind, "divide");
  assert.equal(last.factor, 10);
  assert.equal(last.groups, 10);
  assert.equal(ROUND_SIZE, 10);
});

test("rechaza configuraciones no válidas", () => {
  assert.throws(() => makeQuestion("sum", "all"));
  assert.throws(() => makeQuestion("divide", 11));
});

test("el progreso distingue operaciones y primeros intentos", () => {
  const data = emptyProgress();
  recordSolved(data, "multiply", true);
  recordSolved(data, "divide", false);
  assert.deepEqual(data, { multiply: { solved: 1, firstTry: 1 }, divide: { solved: 1, firstTry: 0 }, sequence: { solved: 0, firstTry: 0 }, sessions: 0 });
  assert.equal(isValidProgress(data), true);
  data.divide.firstTry = 2;
  assert.equal(isValidProgress(data), false);
  assert.equal(isValidProgress(null), false);
});

test("las series tienen saltos regulares, ambas direcciones y huecos en todas las posiciones", () => {
  for (let step = 1; step <= 10; step++) {
    for (const direction of [0, 0.9]) {
      for (let missing = 0; missing < 5; missing++) {
        for (const startRandom of [0, 0.999]) {
          const values = [(step - 1) / 10, startRandom, direction, missing / 5];
          const q = makeSequence(() => values.shift());
          assert.equal(q.kind, "sequence");
          assert.equal(q.missingIndex, missing);
          assert.equal(q.answer, q.numbers[missing]);
          assert.ok(q.numbers.every(number => number >= 0 && number <= 100));
          assert.deepEqual(q.numbers.slice(1).map((number, i) => number - q.numbers[i]),
            Array(4).fill(direction === 0 ? -step : step));
          assert.equal(q.numbers.length, 5);
        }
      }
    }
  }
  assert.equal(makeQuestion("sequence", "all", () => 0).kind, "sequence");
});

test("el progreso anterior se conserva y se añaden las series", () => {
  const legacy = { multiply: { solved: 4, firstTry: 2 }, divide: { solved: 3, firstTry: 1 }, sessions: 1 };
  const migrated = normalizeProgress(legacy);
  assert.deepEqual(migrated, { ...legacy, sequence: { solved: 0, firstTry: 0 } });
  recordSolved(migrated, "sequence", true);
  assert.equal(migrated.sequence.solved, 1);
  assert.equal(migrated.sequence.firstTry, 1);
  assert.equal(isValidProgress(migrated), true);
  assert.throws(() => normalizeProgress({ ...legacy, sequence: null }));
  assert.throws(() => normalizeProgress({ ...legacy, sequence: { solved: 0, firstTry: 1 } }));
});
