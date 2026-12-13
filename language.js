export const LANGUAGE_KINDS = ["spelling", "alphabetical", "guideWords"];

const SPELLING_WORDS = [
  ["za", "zapato"], ["za", "taza"], ["za", "plaza"], ["za", "zanahoria"], ["za", "cabeza"],
  ["zo", "zorro"], ["zo", "azotea"], ["zo", "gozo"], ["zo", "azote"], ["zo", "zoo"],
  ["zu", "zumo"], ["zu", "zurdo"], ["zu", "azul"], ["za", "cruzar"],
  ["ce", "cena"], ["ce", "cereza"], ["ce", "cerrar"], ["ce", "cebolla"], ["ce", "dulce"],
  ["ci", "cine"], ["ci", "cinco"], ["ci", "cielo"], ["ci", "vecino"], ["ci", "cigüeña"],
  ["ca", "caballo"], ["ca", "casa"], ["ca", "camino"], ["ca", "cama"],
  ["co", "cometa"], ["co", "cocina"], ["co", "comida"], ["co", "coche"],
  ["cu", "cuna"], ["cu", "cuchara"], ["cu", "cuento"], ["cu", "cuaderno"],
  ["que", "queso"], ["que", "quemar"], ["que", "esquema"], ["que", "pequeño"],
  ["qui", "quince"], ["qui", "esquina"], ["qui", "rosquilla"], ["qui", "tranquilo"]
];

export const SPELLING_RULE = "z o c: za, zo, zu · ce, ci · ca, co, cu · que, qui";

function pick(items, random) {
  return items[Math.floor(random() * items.length)];
}

function shuffle(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Letras que se escriben en el hueco: z, c o qu.
export function gapLetters(syllable) {
  return syllable.startsWith("qu") ? "qu" : syllable[0];
}

export function makeSpelling(random = Math.random) {
  const [syllable, word] = pick(SPELLING_WORDS, random);
  const gap = gapLetters(syllable);
  const index = word.indexOf(syllable);
  const shown = `${word.slice(0, index)}${"_".repeat(gap.length)}${word.slice(index + gap.length)}`;
  return {
    kind: "spelling",
    prompt: shown,
    word,
    answer: gap,
    title: "Completa la palabra",
    explanation: "Escribe las letras que faltan: z, c o qu."
  };
}

const ALPHABET_WORDS = [
  "abeja", "barco", "cine", "dedo", "escuela", "flor", "gato", "hoja", "isla", "jardín", "kilo", "luna", "mesa",
  "nube", "ñu", "ojo", "paloma", "queso", "río", "sol", "tren", "uva", "vaca", "yate", "zapato",
  "pantalla", "pared", "pantalón", "palma", "paisaje", "pájaro", "cama", "cabeza", "camino", "casa", "cena",
  "tormenta", "taza", "tarde", "tigre", "mono", "mano", "manzana", "mapa"
];

export function compareWords(a, b) {
  return a.localeCompare(b, "es");
}

export function makeAlphabetical(random = Math.random) {
  const count = 3 + Math.floor(random() * 2);
  const words = shuffle([...new Set(ALPHABET_WORDS)], random).slice(0, count);
  const sorted = [...words].sort(compareWords);
  const first = random() < 0.5;
  return {
    kind: "alphabetical",
    words,
    prompt: words.join(" · "),
    answer: first ? sorted[0] : sorted.at(-1),
    title: first ? "¿Cuál iría primero en el diccionario?" : "¿Cuál iría la última en el diccionario?",
    explanation: "Fíjate en la primera letra y, si coinciden, en la segunda."
  };
}

const GUIDE_GROUPS = [
  ["pantalla", "paloma", "pared", "pantalón", "palma"],
  ["cama", "cabeza", "camino", "casa", "caballo"],
  ["mano", "manzana", "mapa", "mono", "mesa"],
  ["taza", "tarde", "tigre", "tormenta", "tren"],
  ["cine", "cena", "cielo", "cinco", "cereza"],
  ["luna", "lupa", "lobo", "libro", "lápiz"],
  ["pelo", "perro", "pera", "pez", "peine"],
  ["sol", "sopa", "sábado", "sed", "seis"]
];

export function makeGuideWords(random = Math.random) {
  const group = shuffle(pick(GUIDE_GROUPS, random), random).slice(0, 4);
  const sorted = [...group].sort(compareWords);
  const first = random() < 0.5;
  return {
    kind: "guideWords",
    words: group,
    prompt: group.join(" · "),
    answer: first ? sorted[0] : sorted.at(-1),
    title: first ? "¿Cuál es la primera palabra guía?" : "¿Cuál es la última palabra guía?",
    explanation: "Estas palabras están en la misma página. La primera palabra guía es la primera en orden alfabético y la última palabra guía, la última."
  };
}

export function makeLanguageQuestion(kind, random = Math.random) {
  if (kind === "spelling") return makeSpelling(random);
  if (kind === "alphabetical") return makeAlphabetical(random);
  if (kind === "guideWords") return makeGuideWords(random);
  throw new Error(`Actividad de lengua desconocida: ${kind}`);
}

export function normalizeText(text) {
  return String(text).trim().toLocaleLowerCase("es").replace(/\s+/g, " ");
}

export function isCorrectText(question, value) {
  return normalizeText(value) === normalizeText(question.answer);
}
