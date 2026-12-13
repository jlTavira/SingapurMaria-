import test from "node:test";
import assert from "node:assert/strict";
import { makeLanguageQuestion, makeSpelling, compareWords, isCorrectText, LANGUAGE_KINDS } from "./language.js";

test("la ortografía oculta solo las letras de z, c o qu", () => {
  for (let i = 0; i < 300; i++) {
    const q = makeSpelling();
    assert.ok(["z", "c", "qu"].includes(q.answer));
    assert.equal(q.prompt.replace(/_+/, q.answer), q.word);
    assert.equal(q.prompt.match(/_+/)[0].length, q.answer.length);
  }
});

test("el orden alfabético y las palabras guía dan la palabra correcta", () => {
  for (const kind of ["alphabetical", "guideWords"]) {
    for (let i = 0; i < 300; i++) {
      const q = makeLanguageQuestion(kind);
      const sorted = [...q.words].sort(compareWords);
      assert.ok(q.answer === sorted[0] || q.answer === sorted.at(-1));
      assert.equal(new Set(q.words).size, q.words.length);
    }
  }
  assert.ok(compareWords("pantalla", "pantalón") < 0);
  assert.ok(compareWords("palma", "pared") < 0);
});

test("la respuesta de texto ignora mayúsculas y espacios y exige las tildes", () => {
  assert.ok(isCorrectText({ answer: "pantalón" }, "  Pantalón "));
  assert.ok(!isCorrectText({ answer: "pantalón" }, "pantalon"));
  assert.equal(LANGUAGE_KINDS.length, 15);
});

test("g, gu y gü completan la palabra con el hueco correcto", () => {
  for (let i = 0; i < 300; i++) {
    const q = makeLanguageQuestion("gSpelling");
    assert.ok(["g", "gu", "gü"].includes(q.answer));
    assert.equal(q.prompt.replace(/_+/, q.answer), q.word);
  }
});

test("todas las actividades de lengua generan pregunta con respuesta de texto", () => {
  for (const kind of LANGUAGE_KINDS) {
    for (let i = 0; i < 100; i++) {
      const q = makeLanguageQuestion(kind);
      assert.equal(q.kind, kind);
      assert.ok(typeof q.answer === "string" && q.answer.length > 0);
      assert.ok(q.prompt && q.title && q.explanation);
      if (kind === "spelling" || kind === "gSpelling") {
        assert.equal(q.choices, undefined);
      } else {
        assert.ok(q.choices.includes(q.answer));
        assert.equal(new Set(q.choices).size, q.choices.length);
        assert.ok(q.choices.length >= 2 && q.choices.length <= 5);
      }
    }
  }
});

test("artículos, demostrativos y posesivos concuerdan", () => {
  const q = makeLanguageQuestion("article", () => 0);
  assert.equal(q.prompt, "___ gatos");
  assert.equal(q.answer, "los");
  assert.equal(makeLanguageQuestion("demonstrative", () => 0).answer, "estos");
});
