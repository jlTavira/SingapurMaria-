export const LANGUAGE_KINDS = [
  "spelling", "alphabetical", "guideWords", "gSpelling", "nounClass", "collective",
  "article", "demonstrative", "possessive", "onomatopoeia", "storyPart",
  "bookData", "animalQuality", "fable", "genderNumber", "definitions1", "definitions2"
];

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
    showPrompt: true,
    title: "Completa la palabra",
    explanation: "Completa con z, c o qu y escribe las letras que faltan."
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

const G_WORDS = [
  ["ga", "gato"], ["ga", "pagar"], ["ga", "regalo"], ["ga", "hormiga"],
  ["go", "gorro"], ["go", "lago"], ["go", "algodón"], ["go", "mango"],
  ["gu", "gusano"], ["gu", "agujero"], ["gu", "gusto"], ["gu", "ninguno"],
  ["gue", "guerra"], ["gue", "hoguera"], ["gue", "manguera"], ["gue", "juguete"],
  ["gui", "guitarra"], ["gui", "guirnalda"], ["gui", "seguir"], ["gui", "guisante"],
  ["güe", "cigüeña"], ["güe", "lengüeta"], ["güe", "vergüenza"], ["güe", "agüero"],
  ["güi", "pingüino"], ["güi", "lingüista"]
];

function gapForSyllable(syllable) {
  return syllable.length === 3 ? syllable.slice(0, 2) : syllable[0];
}

export function makeGSpelling(random = Math.random) {
  const [syllable, word] = pick(G_WORDS, random);
  const gap = gapForSyllable(syllable);
  const index = word.indexOf(syllable);
  return {
    kind: "gSpelling",
    prompt: `${word.slice(0, index)}${"_".repeat(gap.length)}${word.slice(index + gap.length)}`,
    word,
    answer: gap,
    showPrompt: true,
    title: "Completa con g, gu o gü",
    explanation: "g suena suave con a, o, u · gu con e, i · gü cuando la u se pronuncia (cigüeña)."
  };
}

const PROPER_NOUNS = ["María", "Jaime", "Magdalena", "Pontevedra", "Madrid", "España", "Luna", "Pirineos", "Ebro", "Sevilla", "Daniel", "Lucía"];
const COMMON_NOUNS = ["planta", "profesor", "maceta", "cuchara", "coche", "libro", "ciudad", "río", "niña", "perro", "mesa", "montaña"];

export function makeNounClass(random = Math.random) {
  const proper = random() < 0.5;
  const word = pick(proper ? PROPER_NOUNS : COMMON_NOUNS, random);
  return {
    kind: "nounClass",
    prompt: word,
    answer: proper ? "propio" : "común",
    showPrompt: true,
    title: "¿Es un nombre propio o común?",
    explanation: "Los propios nombran a alguien o algo único y llevan mayúscula."
  };
}

const COLLECTIVES = [
  ["Un rebaño", "ovejas"], ["Un equipo", "jugadores"], ["Una orquesta", "músicos"], ["Un bosque", "árboles"],
  ["Un enjambre", "abejas"], ["Una flota", "barcos"], ["Una biblioteca", "libros"], ["Una manada", "lobos"],
  ["Un archipiélago", "islas"], ["Un ramo", "flores"]
];

export function makeCollective(random = Math.random) {
  const [collective, group] = pick(COLLECTIVES, random);
  return {
    kind: "collective",
    prompt: `${collective} es un conjunto de…`,
    answer: group,
    showPrompt: true,
    title: "Nombre colectivo: ¿de qué es un conjunto?",
    explanation: "Un nombre colectivo nombra un grupo con una sola palabra."
  };
}

const ARTICLE_NOUNS = [
  ["gato", "m"], ["perro", "m"], ["libro", "m"], ["árbol", "m"], ["lápiz", "m"],
  ["casa", "f"], ["mesa", "f"], ["flor", "f"], ["luna", "f"], ["serpiente", "f"]
];
const PLURALS = { gato: "gatos", perro: "perros", libro: "libros", árbol: "árboles", lápiz: "lápices", casa: "casas", mesa: "mesas", flor: "flores", luna: "lunas", serpiente: "serpientes" };
const ARTICLES = {
  determinado: { m: ["el", "los"], f: ["la", "las"] },
  indeterminado: { m: ["un", "unos"], f: ["una", "unas"] }
};

export function makeArticle(random = Math.random) {
  const [noun, gender] = pick(ARTICLE_NOUNS, random);
  const type = random() < 0.5 ? "determinado" : "indeterminado";
  const plural = random() < 0.5;
  return {
    kind: "article",
    prompt: `___ ${plural ? PLURALS[noun] : noun}`,
    answer: ARTICLES[type][gender][plural ? 1 : 0],
    pool: [...ARTICLES[type].m, ...ARTICLES[type].f],
    showPrompt: true,
    title: `Elige el artículo ${type}`,
    explanation: "Determinados: el, la, los, las. Indeterminados: un, una, unos, unas. Concuerdan en género y número."
  };
}

const DEMONSTRATIVES = {
  cerca: { ms: "este", mp: "estos", fs: "esta", fp: "estas" },
  media: { ms: "ese", mp: "esos", fs: "esa", fp: "esas" },
  lejos: { ms: "aquel", mp: "aquellos", fs: "aquella", fp: "aquellas" }
};
const DISTANCE_LABEL = { cerca: "cerca", media: "a distancia media", lejos: "lejos" };

export function makeDemonstrative(random = Math.random) {
  const [noun, gender] = pick(ARTICLE_NOUNS, random);
  const distance = pick(Object.keys(DEMONSTRATIVES), random);
  const plural = random() < 0.5;
  return {
    kind: "demonstrative",
    prompt: `___ ${plural ? PLURALS[noun] : noun} (${DISTANCE_LABEL[distance]})`,
    answer: DEMONSTRATIVES[distance][`${gender}${plural ? "p" : "s"}`],
    showPrompt: true,
    title: "Elige el demostrativo",
    explanation: "Cerca: este, esta… · Media: ese, esa… · Lejos: aquel, aquella… Concuerdan en género y número."
  };
}

const POSSESSIVES = [
  ["Yo tengo un perro. ___ perro es cariñoso.", "mi"], ["Yo tengo libros. ___ libros son nuevos.", "mis"],
  ["Tú tienes una casa. ___ casa es grande.", "tu"], ["Tú tienes gatos. ___ gatos duermen mucho.", "tus"],
  ["Ella tiene una bici. ___ bici es roja.", "su"], ["Él tiene amigos. ___ amigos son simpáticos.", "sus"],
  ["Nosotros tenemos un coche. ___ coche es azul.", "nuestro"], ["Nosotros tenemos una casa. ___ casa tiene jardín.", "nuestra"],
  ["Nosotros tenemos primos. ___ primos viven lejos.", "nuestros"], ["Nosotros tenemos mascotas. ___ mascotas juegan.", "nuestras"],
  ["Vosotros tenéis una casa. ___ casa es bonita.", "vuestra"], ["Vosotros tenéis perros. ___ perros ladran.", "vuestros"],
  ["Esta bicicleta es de Jaime. Es ___ bicicleta.", "su"], ["Yo tengo un lápiz. Es ___ lápiz.", "mi"],
  ["Nosotros tenemos un balón. Es ___ balón.", "nuestro"]
];

export function makePossessive(random = Math.random) {
  const [prompt, answer] = pick(POSSESSIVES, random);
  return {
    kind: "possessive",
    prompt,
    answer,
    showPrompt: true,
    title: "Elige el posesivo",
    explanation: "Mi, tu, su, nuestro, vuestro… indican de quién es algo y concuerdan con lo poseído."
  };
}

const ONOMATOPOEIAS = [
  ["guau", "perro"], ["miau", "gato"], ["muuu", "vaca"], ["quiquiriquí", "gallo"], ["cuac", "pato"],
  ["croac", "rana"], ["oink", "cerdo"], ["tic, tac", "reloj"], ["brum", "moto"], ["achís", "estornudo"],
  ["ding, dong", "timbre"], ["pío", "pollito"]
];

export function makeOnomatopoeia(random = Math.random) {
  const [sound, source] = pick(ONOMATOPOEIAS, random);
  return {
    kind: "onomatopoeia",
    prompt: sound,
    answer: source,
    showPrompt: true,
    title: "¿Quién o qué hace este sonido?",
    explanation: "Las onomatopeyas imitan sonidos de animales, objetos o personas."
  };
}

const STORY_PARTS = [
  ["Había una vez una niña que vivía en una casa junto al mar.", "inicio"],
  ["Érase un lobo hambriento que paseaba por el bosque una mañana de invierno.", "inicio"],
  ["Hace mucho tiempo, en un pueblo pequeño, vivían tres hermanos.", "inicio"],
  ["De repente, la puerta se cerró y el barco empezó a hundirse.", "nudo"],
  ["Pero el zorro no podía llegar a las uvas por mucho que saltaba.", "nudo"],
  ["Entonces la tormenta se hizo más fuerte y se perdieron en el bosque.", "nudo"],
  ["Finalmente, el niño pidió perdón y todos volvieron a ser amigos.", "desenlace"],
  ["Al final encontraron el camino a casa y cenaron juntos.", "desenlace"],
  ["Desde aquel día, el pastor nunca volvió a mentir.", "desenlace"]
];

export function makeStoryPart(random = Math.random) {
  const [sentence, part] = pick(STORY_PARTS, random);
  return {
    kind: "storyPart",
    prompt: sentence,
    answer: part,
    showPrompt: true,
    title: "¿Es el inicio, el nudo o el desenlace?",
    explanation: "Inicio: quién, dónde y cuándo. Nudo: lo que ocurre y se complica. Desenlace: cómo termina."
  };
}

const BOOK_ROLES = [
  ["Persona que escribe el libro", "autor"],
  ["Persona que hace los dibujos del libro", "ilustrador"],
  ["Persona que pasa el libro a otro idioma", "traductor"],
  ["Empresa que publica el libro", "editorial"],
  ["Serie de libros de una misma editorial que se parecen", "colección"],
  ["Persona que inventa la historia y la escribe", "autor"],
  ["Persona que crea las imágenes que acompañan al texto", "ilustrador"],
  ["Persona que cambia el texto de otro idioma al español", "traductor"],
  ["Casa que imprime y vende el libro", "editorial"],
  ["Grupo de libros de la misma editorial con un diseño parecido", "colección"]
];

export function makeBookData(random = Math.random) {
  const [prompt, answer] = pick(BOOK_ROLES, random);
  return {
    kind: "bookData",
    prompt,
    answer,
    showPrompt: true,
    title: "Datos de un libro",
    explanation: "Autor, ilustrador, traductor, editorial o colección."
  };
}

const ANIMAL_QUALITIES = [
  ["El ratón", "ingenio"], ["El búho", "sabiduría"], ["El perro", "fidelidad"], ["El león", "fuerza"],
  ["La hormiga", "esfuerzo"], ["La tortuga", "paciencia"], ["El zorro", "astucia"], ["La abeja", "trabajo"],
  ["La liebre", "velocidad"], ["El pavo real", "vanidad"]
];

export function makeAnimalQuality(random = Math.random) {
  const [animal, quality] = pick(ANIMAL_QUALITIES, random);
  return {
    kind: "animalQuality",
    prompt: `${animal} representa…`,
    answer: quality,
    showPrompt: true,
    title: "¿Qué cualidad representa este animal?",
    explanation: "En las fábulas los animales representan cualidades de las personas."
  };
}

const FABLE_TERMS = [
  ["Historia con animales que piensan, hablan y actúan como personas", "fábula"],
  ["Enseñanza que aparece al final de una fábula", "moraleja"],
  ["Personajes principales de una historia", "protagonistas"],
  ["Relato breve con animales que hablan y enseñan algo", "fábula"],
  ["Frase final que nos da un consejo para la vida", "moraleja"],
  ["Personajes que más importan en una historia", "protagonistas"]
];

export function makeFable(random = Math.random) {
  const [prompt, answer] = pick(FABLE_TERMS, random);
  return {
    kind: "fable",
    prompt,
    answer,
    showPrompt: true,
    title: "¿Cómo se llama?",
    explanation: "Fábula, moraleja o protagonistas."
  };
}

const GENDER_NOUNS = [
  ["objetos", "masculino plural"], ["museo", "masculino singular"], ["llaves", "femenino plural"],
  ["metro", "masculino singular"], ["oficina", "femenino singular"], ["autobús", "masculino singular"],
  ["gatos", "masculino plural"], ["flor", "femenino singular"], ["mesas", "femenino plural"], ["libro", "masculino singular"]
];

export function makeGenderNumber(random = Math.random) {
  const [noun, answer] = pick(GENDER_NOUNS, random);
  return {
    kind: "genderNumber",
    prompt: noun,
    answer,
    showPrompt: true,
    title: "¿Qué género y número tiene?",
    explanation: "Fíjate en el género (masculino o femenino) y en el número (singular o plural)."
  };
}

const DEFINITIONS = {
  definitions1: [
    ["Conjunto de letras ordenadas de una lengua.", "abecedario"],
    ["Forma de ordenar palabras siguiendo el orden de las letras.", "orden alfabético"],
    ["Libro donde se consultan palabras y sus significados.", "diccionario"],
    ["Primera y última palabra de una página del diccionario, indicadas arriba.", "palabras guía"],
    ["Cada uno de los significados de una palabra.", "acepción"],
    ["Nombre que identifica a una persona, animal o lugar concreto y se escribe con mayúscula.", "nombre propio"],
    ["Nombre que designa a cualquier ser u objeto de una misma clase.", "nombre común"],
    ["Nombre que, en singular, designa a un solo ser u objeto.", "nombre individual"],
    ["Nombre que, en singular, designa a un conjunto de seres u objetos.", "nombre colectivo"],
    ["Característica del nombre que puede ser masculina o femenina.", "género"],
    ["Característica del nombre que indica si es singular o plural.", "número"],
    ["Parte del cuento que presenta a los personajes y el lugar donde empieza la historia.", "inicio"],
    ["Parte del cuento en la que sucede y se complica la historia.", "nudo"],
    ["Parte del cuento en la que se resuelve y termina la historia.", "desenlace"]
  ],
  definitions2: [
    ["Signo de dos puntos sobre la u para indicar que se pronuncia en güe o güi.", "diéresis"],
    ["Palabra que imita un sonido, como guau o tic-tac.", "onomatopeya"],
    ["Palabra que acompaña al nombre y concuerda con él en género y número.", "determinante"],
    ["Determinante que puede ser el, la, los o las.", "artículo determinado"],
    ["Determinante que puede ser un, una, unos o unas.", "artículo indeterminado"],
    ["Determinante que señala la distancia, como este, ese o aquel.", "demostrativo"],
    ["Determinante que indica a quién pertenece algo, como mi o nuestro.", "posesivo"],
    ["Relato en el que suelen intervenir animales y que transmite una enseñanza.", "fábula"],
    ["Enseñanza que se extrae de una fábula.", "moraleja"],
    ["Personajes principales de una historia.", "protagonistas"],
    ["Persona que escribe un libro.", "autor"],
    ["Persona que crea los dibujos de un libro.", "ilustrador"],
    ["Persona que pasa un texto de una lengua a otra.", "traductor"],
    ["Empresa que publica un libro.", "editorial"],
    ["Serie de libros que pertenecen a un mismo grupo editorial.", "colección"]
  ]
};

function makeDefinition(kind, entry) {
  const [prompt, answer] = entry;
  return {
    kind, prompt, answer, showPrompt: true,
    title: "¿Qué concepto corresponde a esta definición?",
    explanation: "Lee la definición y elige una respuesta."
  };
}

const MAKERS = {
  spelling: makeSpelling,
  alphabetical: makeAlphabetical,
  guideWords: makeGuideWords,
  gSpelling: makeGSpelling,
  nounClass: makeNounClass,
  collective: makeCollective,
  article: makeArticle,
  demonstrative: makeDemonstrative,
  possessive: makePossessive,
  onomatopoeia: makeOnomatopoeia,
  storyPart: makeStoryPart,
  bookData: makeBookData,
  animalQuality: makeAnimalQuality,
  fable: makeFable,
  genderNumber: makeGenderNumber,
  definitions1: random => makeDefinition("definitions1", pick(DEFINITIONS.definitions1, random)),
  definitions2: random => makeDefinition("definitions2", pick(DEFINITIONS.definitions2, random))
};

// Ortografía se escribe; el resto se responde eligiendo entre opciones.
const TYPED_KINDS = new Set(["spelling", "gSpelling"]);

const FIXED_CHOICES = {
  nounClass: ["propio", "común"],
  storyPart: ["inicio", "nudo", "desenlace"],
  bookData: BOOK_ROLES.map(([, answer]) => answer),
  fable: FABLE_TERMS.map(([, answer]) => answer),
  genderNumber: ["masculino singular", "masculino plural", "femenino singular", "femenino plural"]
};

function choicePool(question) {
  switch (question.kind) {
    case "alphabetical":
    case "guideWords": return question.words;
    case "article": return question.pool;
    case "collective": return COLLECTIVES.map(([, group]) => group);
    case "demonstrative": return Object.values(DEMONSTRATIVES).flatMap(forms => Object.values(forms));
    case "possessive": return POSSESSIVES.map(([, answer]) => answer);
    case "onomatopoeia": return ONOMATOPOEIAS.map(([, source]) => source);
    case "animalQuality": return ANIMAL_QUALITIES.map(([, quality]) => quality);
    case "definitions1":
    case "definitions2": return DEFINITIONS[question.kind].map(([, answer]) => answer);
    default: return FIXED_CHOICES[question.kind];
  }
}

export const UNIT_KINDS = {
  1: ["spelling", "alphabetical", "guideWords", "nounClass", "collective", "storyPart", "genderNumber", "definitions1"],
  2: ["gSpelling", "article", "demonstrative", "possessive", "onomatopoeia", "fable", "animalQuality", "bookData", "definitions2"]
};

// Diez preguntas de la unidad: todos los tipos al menos una vez y el resto repartido al azar.
export function makeExamKinds(unit, random = Math.random, size = 10) {
  const kinds = UNIT_KINDS[unit];
  if (!kinds) throw new Error(`Unidad desconocida: ${unit}`);
  const result = [...kinds];
  while (result.length < size) result.push(pick(kinds, random));
  return shuffle(result, random).slice(0, size);
}

function addChoices(question, random) {
  const pool = [...new Set(choicePool(question))].filter(item => item !== question.answer);
  const limit = FIXED_CHOICES[question.kind] || question.words ? Infinity : 3;
  question.choices = shuffle([question.answer, ...shuffle(pool, random).slice(0, limit)], random);
  return question;
}

export function makeLanguageQuestion(kind, random = Math.random) {
  const maker = MAKERS[kind];
  if (!maker) throw new Error(`Actividad de lengua desconocida: ${kind}`);
  const question = maker(random);
  return TYPED_KINDS.has(kind) ? question : addChoices(question, random);
}

export function makeDefinitionDeck(kind, random = Math.random) {
  const definitions = DEFINITIONS[kind];
  if (!definitions) throw new Error(`Actividad de definiciones desconocida: ${kind}`);
  return shuffle(definitions, random).map(entry => addChoices(makeDefinition(kind, entry), random));
}

export function normalizeText(text) {
  return String(text).trim().toLocaleLowerCase("es").replace(/\s+/g, " ");
}

export function isCorrectText(question, value) {
  return normalizeText(value) === normalizeText(question.answer);
}
