import test from "node:test";
import assert from "node:assert/strict";
import { makeQuestion, makeSequence, emptyProgress, isValidProgress, normalizeProgress, recordSolved, recordCompletion, completeActivity, ROUND_SIZE, KINDS, WORKSHEET_KINDS } from "./math.js";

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
  assert.deepEqual(Object.keys(data), [...KINDS, "sessions", "maryPoints", "subjectPoints", "activityPoints", "completions"]);
  assert.equal(isValidProgress(data), true);
  data.divide.firstTry = 2;
  assert.equal(isValidProgress(data), false);
  assert.equal(isValidProgress(null), false);
});

test("los MaryPoints se acumulan por aventura sin mezclar actividades ni exámenes", () => {
  const data = emptyProgress();
  completeActivity(data, "multiply", undefined, 2);
  completeActivity(data, "multiply", undefined, 1);
  completeActivity(data, "mixed");
  completeActivity(data, "definitions1", undefined, 3);
  completeActivity(data, "exam1", 6);
  completeActivity(data, "exam1", 7);
  completeActivity(data, "exam1", 8);
  assert.equal(data.activityPoints.multiply, 17);
  assert.equal(data.activityPoints.mixed, 10);
  assert.equal(data.activityPoints.divide, 0);
  assert.equal(data.activityPoints.definitions1, 14);
  assert.equal(data.activityPoints.exam1, 150);
  assert.equal(data.activityPoints.exam2, 0);
  assert.equal(data.maryPoints, 191);
  assert.deepEqual(normalizeProgress(JSON.parse(JSON.stringify(data))), data);
});

test("los puntos anteriores se conservan aunque no estuvieran asignados a aventuras", () => {
  const legacy = emptyProgress();
  delete legacy.activityPoints;
  legacy.maryPoints = 90;
  legacy.subjectPoints.math = 90;
  legacy.completions.multiply = 9;
  const restored = normalizeProgress(legacy);
  assert.equal(restored.maryPoints, 90);
  assert.equal(restored.subjectPoints.math, 90);
  assert.equal(restored.completions.multiply, 9);
  assert.equal(restored.activityPoints.multiply, 0);
  completeActivity(restored, "multiply");
  assert.equal(restored.maryPoints, 100);
  assert.equal(restored.subjectPoints.math, 100);
  assert.equal(restored.activityPoints.multiply, 10);
  for (const activityPoints of [null, [], { multiply: -1 }, { multiply: "2" }]) {
    assert.throws(() => normalizeProgress({ ...legacy, activityPoints }));
  }
});

test("los MaryPoints se acumulan al completar ejercicios, teoría y exámenes con nota mayor que 6", () => {
  const data = emptyProgress();
  assert.equal(completeActivity(data, "multiply"), 10);
  assert.equal(completeActivity(data, "mixed"), 10);
  assert.equal(completeActivity(data, "definitions1"), 20);
  assert.equal(completeActivity(data, "definitions2"), 20);
  assert.equal(completeActivity(data, "exam1", 6), 0);
  assert.equal(data.completions.exam1, 0);
  assert.equal(completeActivity(data, "exam1", 7), 70);
  assert.equal(completeActivity(data, "exam2", 10), 100);
  assert.equal(data.maryPoints, 230);
  assert.equal(data.subjectPoints.math, 20);
  assert.equal(data.subjectPoints.language, 210);
  assert.equal(data.completions.exam1, 1);
  assert.equal(data.completions.exam2, 1);
  assert.deepEqual(normalizeProgress(JSON.parse(JSON.stringify(data))), data);
  for (const grade of [undefined, -1, 11, NaN]) {
    assert.throws(() => completeActivity(data, "exam1", grade));
  }
  assert.throws(() => completeActivity(data, "unknown"));
});

test("cada fallo reduce la recompensa de la actividad sin hacerla negativa", () => {
  const data = emptyProgress();
  assert.equal(completeActivity(data, "multiply", undefined, 3), 7);
  assert.equal(completeActivity(data, "article", undefined, 2), 8);
  assert.equal(completeActivity(data, "definitions1", undefined, 3), 14);
  assert.equal(completeActivity(data, "definitions2", undefined, 11), 0);
  assert.equal(completeActivity(data, "mixed", undefined, 11), 0);
  assert.equal(completeActivity(data, "exam1", 7, 3), 70);
  assert.equal(data.maryPoints, 99);
  assert.equal(data.subjectPoints.math, 7);
  assert.equal(data.subjectPoints.language, 92);
  assert.equal(data.completions.definitions2, 1);
  for (const mistakes of [-1, 1.5, "2", NaN]) {
    assert.throws(() => completeActivity(data, "multiply", undefined, mistakes));
  }
});

test("los puntos anteriores se conservan sin atribuirlos a una materia", () => {
  const legacy = emptyProgress();
  delete legacy.subjectPoints;
  legacy.maryPoints = 120;
  const data = normalizeProgress(legacy);
  assert.equal(data.maryPoints, 120);
  assert.equal(data.subjectPoints.math, 0);
  assert.equal(data.subjectPoints.language, 0);
  assert.equal(completeActivity(data, "multiply", undefined, 1), 9);
  assert.equal(data.maryPoints, 129);
  assert.equal(data.subjectPoints.math, 9);
  assert.deepEqual(normalizeProgress(JSON.parse(JSON.stringify(data))), data);
  for (const subjectPoints of [null, [], { math: -1 }, { math: "2" }]) {
    assert.throws(() => normalizeProgress({ ...legacy, subjectPoints }));
  }
});

test("el progreso anterior se conserva y los nuevos MaryPoints comienzan en cero", () => {
  const legacy = emptyProgress();
  delete legacy.maryPoints;
  legacy.completions.definitions1 = 3;
  legacy.completions.exam1 = 2;
  const restored = normalizeProgress(legacy);
  assert.equal(restored.maryPoints, 0);
  assert.equal(restored.completions.definitions1, 3);
  assert.equal(restored.completions.exam1, 2);
  for (const maryPoints of [-1, 1.5, "10", null]) {
    assert.throws(() => normalizeProgress({ ...legacy, maryPoints }));
  }
});

test("los recuentos por actividad conservan el progreso anterior y distinguen modos y exámenes", () => {
  const legacy = { multiply: { solved: 25, firstTry: 20 }, divide: { solved: 3, firstTry: 1 }, sessions: 2 };
  const data = normalizeProgress(legacy);
  assert.equal(data.multiply.solved, 25);
  assert.equal(data.sessions, 2);
  assert.equal(data.completions.multiply, 0);
  recordCompletion(data, "mixed");
  recordCompletion(data, "exam1");
  recordCompletion(data, "exam1");
  assert.equal(data.completions.mixed, 1);
  assert.equal(data.completions.exam1, 2);
  assert.equal(data.completions.multiply, 0);
  assert.equal(data.completions.exam2, 0);
  assert.deepEqual(normalizeProgress(JSON.parse(JSON.stringify(data))), data);
  assert.throws(() => recordCompletion(data, "unknown"));
  for (const completions of [null, [], { mixed: -1 }, { mixed: 1.5 }, { exam1: "2" }]) {
    assert.throws(() => normalizeProgress({ ...legacy, completions }));
  }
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
