import test from "node:test";
import assert from "node:assert/strict";
import { makeQuestion, makeSequence, emptyProgress, isValidProgress, normalizeProgress, recordSolved, ROUND_SIZE, KINDS, WORKSHEET_KINDS } from "./math.js";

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
  assert.deepEqual(data.multiply, { solved: 1, firstTry: 1 });
  assert.deepEqual(data.divide, { solved: 1, firstTry: 0 });
  assert.deepEqual(Object.keys(data), [...KINDS, "sessions"]);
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
  assert.deepEqual(migrated, { ...emptyProgress(), ...legacy });
  recordSolved(migrated, "sequence", true);
  assert.equal(migrated.sequence.solved, 1);
  assert.equal(migrated.sequence.firstTry, 1);
  assert.equal(isValidProgress(migrated), true);
  assert.throws(() => normalizeProgress({ ...legacy, sequence: null }));
  assert.throws(() => normalizeProgress({ ...legacy, sequence: { solved: 0, firstTry: 1 } }));
  assert.throws(() => normalizeProgress({ ...legacy, chain: { solved: 0, firstTry: 1 } }));
});

function sample(kind, table = "all", runs = 400) {
  return Array.from({ length: runs }, () => makeQuestion(kind, table));
}

test("factor que falta y suma repetida respetan la tabla elegida", () => {
  for (const q of sample("missingFactor", 4)) {
    const [left, right, total] = q.prompt.match(/\d+|\?/g);
    assert.equal(q.kind, "missingFactor");
    assert.ok(left === "4" || right === "4");
    assert.equal(Number(total), 4 * q.answer);
    assert.ok(q.answer >= 0 && q.answer <= 10);
  }
  for (const q of sample("repeatedSum", 5)) {
    const terms = q.sum.split(" = ")[0].split(" + ").map(Number);
    assert.ok(terms.every(term => term === 5));
    assert.equal(terms.length, q.answer);
    assert.equal(q.prompt, `5 × ? = ${5 * q.answer}`);
  }
  assert.throws(() => makeQuestion("missingFactor", 11));
});

test("la tabla, la operación y la cadena tienen una única respuesta correcta", () => {
  for (const q of sample("table")) {
    assert.equal(new Set(q.rows).size, 3);
    assert.equal(new Set(q.cols).size, 4);
    assert.equal(q.answer, q.rows[q.missing.row] * q.cols[q.missing.col]);
  }
  for (const q of sample("operation")) {
    const [start, step, end] = q.model;
    const amount = q.answer;
    const result = { "+": Number(start.text) + amount, "−": Number(start.text) - amount, "×": Number(start.text) * amount }[step.operator];
    assert.equal(result, Number(end.text));
    assert.ok(step.missing && amount >= 1 && Number(end.text) >= 0);
  }
  for (const q of sample("chain")) {
    assert.equal(q.model.filter(item => item.missing).length, 1);
    let value = Number(q.model[0].text);
    q.model.forEach((item, index) => {
      if (item.type === "operation") {
        const next = q.model[index + 1];
        const amount = Number(item.text);
        value = item.operator === "+" ? value + amount : item.operator === "−" ? value - amount : value * amount;
        if (next.missing) assert.equal(q.answer, value);
        else assert.equal(Number(next.text), value);
      }
    });
    assert.ok(value >= 0);
  }
});

test("las operaciones combinadas, por 10 y 100 y las de dos cifras dan el resultado exacto", () => {
  for (const q of sample("combined")) {
    const tokens = q.prompt.replace(" = ?", "").split(" ");
    let value = Number(tokens[0]) * Number(tokens[2]);
    for (let i = 3; i < tokens.length; i += 2) {
      value += tokens[i] === "+" ? Number(tokens[i + 1]) : -Number(tokens[i + 1]);
      assert.ok(value >= 0);
    }
    assert.equal(q.answer, value);
  }
  for (const q of sample("tens")) {
    const [base, power] = q.prompt.match(/\d+/g).map(Number);
    assert.ok([10, 100].includes(power) && base >= 1 && base <= 9);
    assert.equal(q.answer, base * power);
  }
  for (const q of sample("twoDigit")) {
    const [a, b] = q.prompt.match(/\d+/g).map(Number);
    assert.equal(q.answer, a * b);
    assert.ok(Math.min(a, b) <= 3 && Math.max(a, b) >= 10);
  }
  assert.equal(WORKSHEET_KINDS.every(kind => makeQuestion(kind, "all").kind === kind), true);
});
