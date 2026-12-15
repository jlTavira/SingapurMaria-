import { ROUND_SIZE, KINDS, COMPLETION_KINDS, WORKSHEET_KINDS, makeQuestion, emptyProgress, normalizeProgress, recordSolved, completeActivity } from "./math.js";
import { LANGUAGE_KINDS, makeLanguageQuestion, makeDefinitionDeck, makeExamKinds, isCorrectText } from "./language.js";

const $ = id => document.getElementById(id);
const screens = ["subjects", "subject-preview", "home", "language", "language-exercises", "theory", "game", "finish", "parent"];
const storageKey = "aventura-maria-progreso-v1";
const worksheetKinds = new Set(WORKSHEET_KINDS);
const languageKinds = new Set(LANGUAGE_KINDS);
const languageLabels = {
  spelling: "ORTOGRAFÍA", alphabetical: "ORDEN ALFABÉTICO", guideWords: "PALABRAS GUÍA",
  gSpelling: "ORTOGRAFÍA G", nounClass: "EL NOMBRE", collective: "NOMBRES COLECTIVOS",
  article: "ARTÍCULOS", demonstrative: "DEMOSTRATIVOS", possessive: "POSESIVOS",
  onomatopoeia: "ONOMATOPEYAS", storyPart: "PARTES DEL CUENTO",
  bookData: "DATOS DE UN LIBRO", animalQuality: "CUALIDADES", fable: "FÁBULAS", genderNumber: "GÉNERO Y NÚMERO",
  definitions1: "DEFINICIONES · UNIDAD 1", definitions2: "DEFINICIONES · UNIDAD 2"
};
const worksheetInfo = {
  missingFactor: { label: "FACTOR QUE FALTA", explanation: () => "Escribe el factor que falta para que la multiplicación sea correcta." },
  repeatedSum: { label: "SUMAS REPETIDAS", explanation: q => `Mira la suma: ${q.sum}. ¿Cuántas veces se repite el ${q.factor}?` },
  table: {
    label: "COMPLETA LA TABLA",
    explanation: () => "Multiplica el número de la fila por el número de la columna.",
    visualTitle: "Observa la tabla",
    visualCaption: "La casilla con interrogación está en una fila y una columna: multiplícalas."
  },
  operation: {
    label: "¿QUÉ NÚMERO FALTA?",
    explanation: () => "Descubre qué número hay que usar para pasar del primer número al segundo.",
    visualTitle: "Observa la operación",
    visualCaption: "La flecha lleva del primer número al segundo."
  },
  chain: {
    label: "CADENAS DE OPERACIONES",
    explanation: () => "Aplica cada operación al número anterior, de izquierda a derecha.",
    visualTitle: "Sigue la cadena",
    visualCaption: "Cada recuadro con una operación cambia el número."
  },
  combined: { label: "OPERACIONES COMBINADAS", explanation: () => "Haz primero la multiplicación y después las sumas y restas, de izquierda a derecha." },
  tens: { label: "POR 10 Y POR 100", explanation: q => `Al multiplicar por ${q.power}, piensa en cuántos ceros se añaden.` },
  twoDigit: { label: "NÚMEROS GRANDES", explanation: () => "Multiplica las decenas y las unidades por separado y suma los resultados." }
};
const progressLabels = {
  multiply: "Multiplicaciones", divide: "Divisiones", sequence: "Series",
  missingFactor: "Factor que falta", repeatedSum: "Sumas repetidas", table: "Completa la tabla",
  operation: "¿Qué número falta?", chain: "Cadenas de operaciones", combined: "Operaciones combinadas",
  tens: "Por 10 y por 100", twoDigit: "Números grandes",
  spelling: "Ortografía (z, c, qu)", alphabetical: "Orden alfabético", guideWords: "Palabras guía",
  gSpelling: "Ortografía (g, gu, gü)", nounClass: "Nombres propios y comunes", collective: "Nombres colectivos",
  article: "Artículos", demonstrative: "Demostrativos", possessive: "Posesivos",
  onomatopoeia: "Onomatopeyas", storyPart: "Partes de un cuento",
  bookData: "Datos de un libro", animalQuality: "Cualidades de los animales", fable: "Fábulas", genderNumber: "Género y número",
  definitions1: "Definiciones · unidad 1", definitions2: "Definiciones · unidad 2"
};
const completionLabels = { ...progressLabels, mixed: "Un poco de todo", exam1: "Examen · unidad 1", exam2: "Examen · unidad 2" };
const subjectNames = {
  science: "Ciencias Naturales",
  social: "Ciencias Sociales",
  english: "Inglés"
};
let activeScreen = "subjects";
let parentReturnScreen = "subjects";
let progress = emptyProgress();
let session;
let gateResult;

function showScreen(name) {
  for (const screen of screens) $(screen).hidden = screen !== name;
  activeScreen = name;
  window.scrollTo(0, 0);
}

function storageWarning() {
  $("storage-warning").hidden = false;
}

try {
  const stored = localStorage.getItem(storageKey);
  if (stored !== null) {
    progress = normalizeProgress(JSON.parse(stored));
  }
} catch (error) {
  console.error("No se pudo leer el progreso:", error);
  storageWarning();
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch (error) {
    console.error("No se pudo guardar el progreso:", error);
    storageWarning();
  }
}

function updateCompletionCards() {
  document.querySelectorAll("[data-operation], [data-language], [data-exam]").forEach(button => {
    const kind = button.dataset.operation || button.dataset.language || `exam${button.dataset.exam}`;
    let count = button.querySelector(".activity-count");
    if (!count) {
      count = document.createElement("small");
      count.className = "activity-count";
      button.querySelector("strong").parentElement.append(count);
    }
    count.textContent = `Completado: ${progress.completions[kind]} ${progress.completions[kind] === 1 ? "vez" : "veces"}`;
    let points = button.querySelector(".activity-points");
    if (!points) {
      points = document.createElement("small");
      points.className = "activity-points";
      button.querySelector("strong").parentElement.append(points);
    }
    points.textContent = `${progress.activityPoints[kind].toLocaleString("es-ES")} MaryPoints`;
  });
  const recorded = Object.values(progress.activityPoints).reduce((total, points) => total + points, 0);
  document.querySelectorAll("[data-activity-points-note]").forEach(note => { note.hidden = recorded >= progress.maryPoints; });
}

function updateMaryPoints() {
  $("mary-points-value").textContent = progress.maryPoints.toLocaleString("es-ES");
  document.querySelectorAll("[data-subject]").forEach(button => {
    let count = button.querySelector(".subject-points");
    if (!count) {
      count = document.createElement("small");
      count.className = "subject-points";
      button.querySelector("strong").parentElement.append(count);
    }
    count.textContent = `${progress.subjectPoints[button.dataset.subject].toLocaleString("es-ES")} MaryPoints`;
  });
  const assigned = Object.values(progress.subjectPoints).reduce((total, points) => total + points, 0);
  $("subject-points-note").hidden = assigned >= progress.maryPoints;
}

updateCompletionCards();
updateMaryPoints();

function startGame(operation, origin = "home") {
  const selectedTable = $("table").value;
  session = { operation, origin, table: selectedTable === "all" ? "all" : Number(selectedTable), solved: 0, firstTry: 0, mistakes: 0, seen: new Set(), definitionDecks: {} };
  const returnLabel = origin === "theory" ? "Volver a teoría" : origin === "language-exercises" ? "Volver a ejercicios" : "Volver al inicio";
  $("game-exit").textContent = `← ${returnLabel}`;
  $("finish-home").textContent = origin === "home" ? "Elegir otra aventura" : returnLabel;
  showScreen("game");
  nextQuestion();
}

function questionKey(q) {
  const { choices, ...rest } = q;
  return JSON.stringify(rest);
}

function startExam(unit) {
  session = { operation: "exam", exam: unit, examKinds: makeExamKinds(unit), origin: "language", solved: 0, firstTry: 0, seen: new Set(), definitionDecks: {} };
  $("game-exit").textContent = "← Volver a Lengua";
  $("finish-home").textContent = "Volver a Lengua";
  showScreen("game");
  nextQuestion();
}

function setAnswerType(text) {
  const input = $("answer");
  input.value = "";
  if (text) {
    input.type = "text";
    input.inputMode = "text";
    input.removeAttribute("min");
    input.removeAttribute("max");
    input.removeAttribute("step");
    input.placeholder = "Escribe aquí";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("spellcheck", "false");
  } else {
    input.type = "number";
    input.inputMode = "numeric";
    input.min = "0";
    input.max = "1000";
    input.step = "1";
    input.placeholder = "?";
  }
}

function renderLanguage(q) {
  $("game-kind").textContent = languageLabels[q.kind];
  $("question").textContent = q.showPrompt ? q.prompt : q.title;
  $("explanation").textContent = q.showPrompt ? `${q.title}. ${q.explanation}` : q.explanation;
  const showWords = Boolean(q.words);
  $("worksheet-visual").hidden = !showWords;
  if (!showWords) return;
  $("worksheet-title").textContent = q.kind === "alphabetical" ? "Estas son las palabras" : "Palabras de la misma página";
  $("worksheet-caption").textContent = "Toca la palabra correcta.";
  const model = $("worksheet-model");
  model.replaceChildren();
  for (const word of q.words) {
    const chip = document.createElement("span");
    chip.className = "chain-item chain-number word-chip";
    chip.textContent = word;
    model.append(chip);
  }
  model.setAttribute("aria-label", `Palabras: ${q.words.join(", ")}.`);
}

function nextQuestion() {
  const kind = session.exam ? session.examKinds[session.solved] : session.operation;
  const isLanguage = languageKinds.has(kind);
  const challenge = document.querySelector(".challenge");
  challenge.insertBefore($("answer-area"), isLanguage ? null : $("sequence-visual"));
  if (kind === "definitions1" || kind === "definitions2") {
    if (!session.definitionDecks[kind]) session.definitionDecks[kind] = makeDefinitionDeck(kind);
    session.question = session.definitionDecks[kind].pop();
    if (!session.question) throw new Error(`No quedan preguntas de ${kind}`);
  } else {
    session.question = isLanguage ? makeLanguageQuestion(kind) : makeQuestion(session.operation, session.table);
  }
  // Evita repetir una pregunta ya hecha en el mismo reto, mientras queden otras distintas.
  for (let tries = 0; tries < 50 && session.seen.has(questionKey(session.question)); tries++) {
    session.question = isLanguage ? makeLanguageQuestion(kind) : makeQuestion(session.operation, session.table);
  }
  session.seen.add(questionKey(session.question));
  setAnswerType(isLanguage);
  session.attempts = 0;
  session.answered = false;
  const q = session.question;
  $("game-count").textContent = `${session.exam ? "Pregunta" : "Reto"} ${session.solved + 1} de ${ROUND_SIZE}`;
  document.querySelector(".progress-track").setAttribute("aria-valuenow", session.solved);
  $("progress-fill").style.width = `${session.solved / ROUND_SIZE * 100}%`;
  const isSequence = q.kind === "sequence";
  const isWorksheet = worksheetKinds.has(q.kind);
  const info = worksheetInfo[q.kind];
  const hasWorksheetVisual = Boolean(info?.visualTitle);
  $("sequence-visual").hidden = !isSequence;
  $("worksheet-visual").hidden = !hasWorksheetVisual;
  $("figures-section").hidden = isSequence || isWorksheet || isLanguage;
  $("bar-section").hidden = isSequence || isWorksheet || isLanguage;
  if (isLanguage) {
    renderLanguage(q);
  } else if (isSequence) {
    $("game-kind").textContent = "SERIES NUMÉRICAS";
    $("question").textContent = "¿Qué número falta?";
    $("explanation").textContent = "Completa el hueco para continuar la serie.";
    renderSequence(q);
  } else if (isWorksheet) {
    $("game-kind").textContent = info.label;
    $("question").textContent = q.prompt;
    $("explanation").textContent = info.explanation(q);
    if (hasWorksheetVisual) {
      $("worksheet-title").textContent = info.visualTitle;
      $("worksheet-caption").textContent = info.visualCaption;
      renderWorksheet(q);
    }
  } else {
    $("game-kind").textContent = q.kind === "multiply" ? "MULTIPLICAR" : "DIVIDIR";
    $("question").textContent = `${q.left} ${q.kind === "multiply" ? "×" : "÷"} ${q.right} = ?`;
    $("explanation").textContent = q.kind === "multiply"
      ? `Hay ${q.groups} ${q.groups === 1 ? "grupo" : "grupos"} de ${q.factor}. ¿Cuántos hay en total?`
      : `${q.left} figuras están repartidas en ${q.factor} grupos iguales. ¿Cuántas hay en cada grupo?`;
    renderVisual(q);
  }
  $("answer").value = "";
  $("answer").disabled = false;
  if (session.exam) $("game-kind").textContent = `EXAMEN · UNIDAD ${session.exam}`;
  $("answer-form").hidden = Boolean(q.choices);
  renderChoices(q);
  $("feedback").textContent = "";
  $("feedback").className = "feedback";
  $("next").hidden = true;
  if (q.choices) $("choices").querySelector("button").focus();
  else $("answer").focus();
}

function renderWorksheet(q) {
  const model = $("worksheet-model");
  model.replaceChildren();
  if (q.kind === "table") {
    const grid = document.createElement("table");
    grid.className = "worksheet-table";
    const head = grid.insertRow();
    for (const text of ["×", ...q.cols]) {
      const cell = document.createElement("th");
      cell.textContent = String(text);
      head.append(cell);
    }
    q.rows.forEach((row, rowIndex) => {
      const tr = grid.insertRow();
      const rowHead = document.createElement("th");
      rowHead.textContent = String(row);
      tr.append(rowHead);
      q.cols.forEach((col, colIndex) => {
        const cell = tr.insertCell();
        const missing = rowIndex === q.missing.row && colIndex === q.missing.col;
        cell.textContent = missing ? "?" : String(row * col);
        if (missing) cell.className = "missing";
      });
    });
    model.append(grid);
    const cells = q.rows.map(row => q.cols.map(col => `${row} por ${col}`));
    model.setAttribute("aria-label", `Tabla de multiplicar con filas ${q.rows.join(", ")} y columnas ${q.cols.join(", ")}. Falta ${cells[q.missing.row][q.missing.col]}.`);
    return;
  }
  const spoken = [];
  for (const item of q.model) {
    const box = document.createElement("span");
    const label = item.operator ? `${item.operator}${item.text}` : item.text;
    box.className = `chain-item ${item.type === "operation" ? "chain-op" : "chain-number"}${item.missing ? " missing" : ""}`;
    box.textContent = item.missing && item.operator ? `${item.operator}?` : label;
    spoken.push(item.missing ? "número que falta" : label);
    model.append(box);
    if (item !== q.model.at(-1)) {
      const arrow = document.createElement("span");
      arrow.className = "chain-arrow";
      arrow.textContent = "→";
      model.append(arrow);
    }
  }
  model.setAttribute("aria-label", `${spoken.join(", ")}.`);
}

function renderSequence(q) {
  const model = $("sequence-model");
  model.replaceChildren();
  const labels = q.numbers.map((number, index) => index === q.missingIndex ? "número que falta" : String(number));
  model.setAttribute("aria-label", `Serie: ${labels.join(", ")}.`);
  q.numbers.forEach((number, index) => {
    const item = document.createElement("span");
    item.className = index === q.missingIndex ? "sequence-item missing" : "sequence-item";
    item.textContent = index === q.missingIndex ? "?" : String(number);
    item.setAttribute("aria-hidden", "true");
    model.append(item);
  });
}

function renderVisual(q) {
  const visual = $("visual");
  visual.replaceChildren();
  const shapes = [
    { css: "circle", name: "círculos" },
    { css: "square", name: "cuadrados" },
    { css: "triangle", name: "triángulos" }
  ];
  const shape = shapes[Math.floor(Math.random() * shapes.length)];
  $("visual-caption").textContent = q.kind === "multiply"
    ? `Cada recuadro es un grupo igual de ${shape.name}.`
    : `Los ${q.left} ${shape.name} están repartidos en ${q.factor} grupos iguales.`;
  const groups = q.kind === "multiply" ? q.groups : q.factor;
  const figuresPerGroup = q.kind === "multiply" ? q.factor : q.groups;
  for (let i = 0; i < groups; i++) {
    const group = document.createElement("div");
    group.className = "figure-group";
    for (let j = 0; j < figuresPerGroup; j++) {
      const figure = document.createElement("span");
      figure.className = `figure ${shape.css}`;
      figure.setAttribute("aria-hidden", "true");
      group.append(figure);
    }
    visual.append(group);
  }
  visual.setAttribute("aria-label", q.kind === "multiply"
    ? `${q.groups} grupos de ${q.factor} ${shape.name}`
    : `${q.left} ${shape.name} repartidos en ${q.factor} grupos iguales, con ${q.groups} en cada grupo`);

  const bar = $("bar-model");
  bar.replaceChildren();
  const parts = q.kind === "multiply" ? q.groups : q.factor;
  const partLabel = q.kind === "multiply" ? String(q.factor) : "?";
  $("bar-caption").textContent = q.kind === "multiply"
    ? `Cada parte representa un grupo de ${q.factor}. ¿Cuánto suman todas?`
    : `La barra representa ${q.left} figuras repartidas en ${q.factor} partes iguales. ¿Cuánto hay en cada parte?`;
  for (let i = 0; i < parts; i++) {
    const part = document.createElement("span");
    part.className = "bar-part";
    part.textContent = partLabel;
    part.setAttribute("aria-hidden", "true");
    bar.append(part);
  }
  bar.setAttribute("aria-label", q.kind === "multiply"
    ? `Barra con ${parts} partes de ${q.factor}. Total desconocido.`
    : `Barra de ${q.left} dividida en ${parts} partes iguales. El valor de cada parte es desconocido.`);
  $("bar-total").textContent = `Total: ${q.kind === "multiply" ? "?" : q.left}`;
}

$("answer-form").addEventListener("submit", event => {
  event.preventDefault();
  if (session.answered || !$("answer").validity.valid) return;
  const isLanguage = languageKinds.has(session.question.kind);
  const correct = isLanguage
    ? isCorrectText(session.question, $("answer").value)
    : Number($("answer").value) === session.question.answer;
  resolveAnswer(correct);
  if (!correct) $("answer").select();
});

function renderChoices(q) {
  const box = $("choices");
  box.replaceChildren();
  box.hidden = !q.choices;
  if (!q.choices) return;
  for (const choice of q.choices) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.textContent = choice;
    button.addEventListener("click", () => {
      if (session.answered) return;
      const correct = isCorrectText(q, choice);
      resolveAnswer(correct);
      if (correct) button.classList.add("correct");
      else button.disabled = true;
    });
    box.append(button);
  }
}

let audioContext;
function playTones(tones, type, volume) {
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume();
    for (const [freq, start, length] of tones) {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const t0 = audioContext.currentTime + start;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
      osc.connect(gain).connect(audioContext.destination);
      osc.start(t0);
      osc.stop(t0 + length + 0.05);
    }
  } catch {
    // Sin audio disponible: la actividad sigue funcionando.
  }
}
const playCorrect = () => playTones([[523.25, 0, 0.18], [659.25, 0.12, 0.18], [783.99, 0.24, 0.35]], "triangle", 0.25);
const playWrong = () => playTones([[150, 0, 0.45], [142, 0, 0.45]], "sawtooth", 0.18);

function laughAudioError(error) {
  console.error("No se pudo reproducir la risa de Pipa:", error);
  $("mascot-message").textContent = "¡Ja, ja, ja! El sonido no está disponible.";
}

function playLaugh() {
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(laughAudioError);
    for (const [index, pitch] of [420, 400, 380].entries()) {
      const start = audioContext.currentTime + index * 0.21;
      const voice = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      voice.type = "sawtooth";
      voice.frequency.setValueAtTime(pitch, start);
      voice.frequency.exponentialRampToValueAtTime(pitch * 0.75, start + 0.16);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(1, start + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      voice.connect(envelope);
      for (const [frequency, volume] of [[800, 0.08], [1200, 0.04], [2500, 0.02]]) {
        const formant = audioContext.createBiquadFilter();
        const gain = audioContext.createGain();
        formant.type = "bandpass";
        formant.frequency.value = frequency;
        formant.Q.value = 3;
        gain.gain.value = volume;
        envelope.connect(formant).connect(gain).connect(audioContext.destination);
      }
      voice.start(start);
      voice.stop(start + 0.2);
    }
  } catch (error) {
    laughAudioError(error);
  }
}

$("mascot-button").addEventListener("click", () => {
  $("mascot-message").textContent = "¡Ja, ja, ja!";
  playLaugh();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const mascot = $("mascot-button").querySelector("svg");
    mascot.getAnimations().forEach(animation => animation.cancel());
    mascot.animate([
      { transform: "translateY(0) rotate(0)" },
      { transform: "translateY(-12px) rotate(-12deg)" },
      { transform: "translateY(0) rotate(10deg)" },
      { transform: "translateY(-8px) rotate(-8deg)" },
      { transform: "translateY(0) rotate(0)" }
    ], { duration: 750 });
  }
});

const celebrationSounds = {
  balloon: {
    message: "¡El globo salta de alegría! 🎈", type: "sine", volume: 0.16,
    tones: [[440, 0, 0.1], [880, 0.1, 0.16], [440, 0.28, 0.1], [880, 0.38, 0.2]]
  },
  star: {
    message: "¡La estrella brilla para ti! 🌟", type: "triangle", volume: 0.1,
    tones: [[1046.5, 0, 0.45], [1318.51, 0.2, 0.45], [1567.98, 0.4, 0.6]]
  },
  party: {
    message: "¡Que empiece la fiesta! 🎉", type: "square", volume: 0.04,
    tones: [[392, 0, 0.12], [392, 0.16, 0.12], [523.25, 0.32, 0.35], [659.25, 0.32, 0.35]]
  }
};

document.querySelectorAll("[data-celebration]").forEach(button => {
  button.addEventListener("click", () => {
    const surprise = celebrationSounds[button.dataset.celebration];
    $("celebration-message").textContent = surprise.message;
    playTones(surprise.tones, surprise.type, surprise.volume);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      button.animate([
        { transform: "scale(1) rotate(0deg)" },
        { transform: "scale(1.25) rotate(-12deg)" },
        { transform: "scale(1) rotate(0deg)" }
      ], { duration: 450 });
    }
  });
});

function resolveExam(correct) {
  (correct ? playCorrect : playWrong)();
  session.attempts++;
  session.answered = true;
  session.solved++;
  if (correct) session.firstTry++;
  if (session.solved === ROUND_SIZE) {
    session.pointsEarned = completeActivity(progress, `exam${session.exam}`, session.firstTry * 10 / ROUND_SIZE);
    saveProgress();
    updateCompletionCards();
    updateMaryPoints();
  }
  $("feedback").textContent = correct ? "¡Correcto! 🌟" : `La respuesta correcta era: ${session.question.answer}`;
  $("feedback").className = correct ? "feedback success" : "feedback try-again";
  $("answer-form").hidden = true;
  for (const button of $("choices").querySelectorAll("button")) {
    button.disabled = true;
    if (isCorrectText(session.question, button.textContent)) button.classList.add("correct");
  }
  $("next").hidden = false;
  $("next").textContent = session.solved === ROUND_SIZE ? "Ver mi nota →" : "Siguiente pregunta →";
  document.querySelector(".progress-track").setAttribute("aria-valuenow", session.solved);
  $("progress-fill").style.width = `${session.solved / ROUND_SIZE * 100}%`;
  $("next").focus();
}

function examComment(grade) {
  if (grade >= 9) return "¡Sobresaliente! Eres una gran exploradora.";
  if (grade >= 7) return "¡Notable! Lo has hecho muy bien.";
  return "Para completar el examen necesitas una nota mayor que 6. ¡Repasa y vuelve a intentarlo!";
}

function resolveAnswer(correct) {
  if (session.exam) {
    resolveExam(correct);
    return;
  }
  session.attempts++;
  if (!correct) {
    session.mistakes++;
    playWrong();
    const message = session.question.kind === "multiply" || session.question.kind === "divide"
      ? "Casi, ¡vamos a intentarlo otra vez! Cuenta las figuras con calma."
      : "Casi, ¡vamos a intentarlo otra vez! Observa con calma.";
    const penalty = session.operation === "definitions1" || session.operation === "definitions2" ? 2 : 1;
    $("feedback").textContent = `${message} −${penalty} ${penalty === 1 ? "MaryPoint" : "MaryPoints"} al completar.`;
    $("feedback").className = "feedback try-again";
    return;
  }
  session.answered = true;
  session.solved++;
  if (session.attempts === 1) session.firstTry++;
  playCorrect();
  recordSolved(progress, session.question.kind, session.attempts === 1);
  if (session.solved === ROUND_SIZE) {
    progress.sessions++;
    session.pointsEarned = completeActivity(progress, session.operation, undefined, session.mistakes);
    updateCompletionCards();
    updateMaryPoints();
  }
  saveProgress();
  $("feedback").textContent = "¡Muy bien! 🌟";
  $("feedback").className = "feedback success";
  $("answer-form").hidden = true;
  for (const button of $("choices").querySelectorAll("button")) button.disabled = true;
  $("next").hidden = false;
  $("next").textContent = session.solved === ROUND_SIZE ? "Ver mi aventura →" : "Siguiente reto →";
  document.querySelector(".progress-track").setAttribute("aria-valuenow", session.solved);
  $("progress-fill").style.width = `${session.solved / ROUND_SIZE * 100}%`;
  $("next").focus();
}

$("next").addEventListener("click", () => {
  if (session.solved < ROUND_SIZE) {
    nextQuestion();
  } else if (session.exam) {
    const grade = session.firstTry * 10 / ROUND_SIZE;
    $("finish-eyebrow").textContent = `EXAMEN · UNIDAD ${session.exam}`;
    $("finish-title").textContent = `Tu nota: ${grade} / 10`;
    $("finish-text").textContent = examComment(grade);
    $("finish-score").textContent = `${session.firstTry} de ${ROUND_SIZE} preguntas correctas · +${session.pointsEarned} MaryPoints`;
  } else {
    $("finish-eyebrow").textContent = "¡AVENTURA COMPLETADA!";
    $("finish-title").textContent = "¡Lo has conseguido!";
    $("finish-text").textContent = "Has resuelto 10 retos. Cada intento te ayuda a aprender.";
    $("finish-score").textContent = `${session.firstTry} de 10 retos acertados al primer intento · +${session.pointsEarned} MaryPoints`;
  }
  if (session.solved === ROUND_SIZE) {
    $("mascot-message").textContent = "¡Toca a Pipa para que baile y se ría!";
    $("celebration-message").textContent = "¡Cada amigo tiene una sorpresa musical!";
    showScreen("finish");
    $("mascot-button").focus();
    playTones([[523.25, 0, 0.16], [659.25, 0.12, 0.16], [783.99, 0.24, 0.16], [1046.5, 0.36, 0.4]], "triangle", 0.12);
  }
});

document.querySelectorAll("[data-operation]").forEach(button => {
  button.addEventListener("click", () => startGame(button.dataset.operation));
});
document.querySelectorAll("[data-language]").forEach(button => {
  button.addEventListener("click", () => startGame(button.dataset.language, button.closest(".screen").id));
});
const unitTitles = { 1: "Unidad 1", 2: "Unidad 2 · En el lugar del otro" };
document.querySelectorAll("[data-exam]").forEach(button => {
  button.addEventListener("click", () => startExam(button.dataset.exam));
});
document.querySelectorAll("[data-theory]").forEach(button => {
  button.addEventListener("click", () => {
    const unit = button.dataset.theory;
    document.querySelectorAll(".theory-card, .theory-definition").forEach(card => { card.hidden = card.dataset.unit !== unit; });
    $("theory-title").textContent = `Teoría · ${unitTitles[unit]}`;
    showScreen("theory");
  });
  document.querySelectorAll("[data-exercises]").forEach(button => {
    button.addEventListener("click", () => {
      const unit = button.dataset.exercises;
      document.querySelectorAll("[data-exercise-unit]").forEach(group => { group.hidden = group.dataset.exerciseUnit !== unit; });
      showScreen("language-exercises");
    });
  });
  $("exercises-back").addEventListener("click", () => showScreen("language"));
});
$("theory-back").addEventListener("click", () => showScreen("language"));
$("language-subjects").addEventListener("click", () => showScreen("subjects"));
document.querySelectorAll("[data-subject]").forEach(button => {
  button.addEventListener("click", () => {
    const subject = button.dataset.subject;
    if (subject === "math") {
      showScreen("home");
      return;
    }
    if (subject === "language") {
      showScreen("language");
      return;
    }
    const name = subjectNames[subject];
    if (!name) throw new Error(`Materia desconocida: ${subject}`);
    $("preview-subject").textContent = name;
    showScreen("subject-preview");
  });
});
$("home-subjects").addEventListener("click", () => showScreen("subjects"));
$("preview-back").addEventListener("click", () => showScreen("subjects"));
$("preview-math").addEventListener("click", () => showScreen("home"));
$("game-exit").addEventListener("click", () => showScreen(session.origin));
$("finish-home").addEventListener("click", () => showScreen(session.origin));

$("parent-open").addEventListener("click", () => {
  parentReturnScreen = activeScreen;
  const a = 20 + Math.floor(Math.random() * 20);
  const b = 11 + Math.floor(Math.random() * 19);
  gateResult = a + b;
  $("gate-label").textContent = `¿Cuánto es ${a} + ${b}?`;
  $("gate-answer").value = "";
  $("gate-feedback").textContent = "";
  $("parent-gate").hidden = false;
  $("parent-dashboard").hidden = true;
  $("reset-confirm").hidden = true;
  showScreen("parent");
  $("gate-answer").focus();
});
$("parent-back").addEventListener("click", () => showScreen(parentReturnScreen));
$("gate-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!$("gate-answer").validity.valid) return;
  if (Number($("gate-answer").value) !== gateResult) {
    $("gate-feedback").textContent = "No es el resultado. Vuelve a intentarlo.";
    $("gate-answer").select();
    return;
  }
  $("parent-gate").hidden = true;
  $("parent-dashboard").hidden = false;
  renderProgress();
});

function renderProgress() {
  const entries = KINDS.map(kind => ({ label: progressLabels[kind], ...progress[kind] }));
  $("stat-completed").textContent = entries.reduce((total, item) => total + item.solved, 0);
  $("stat-first").textContent = entries.reduce((total, item) => total + item.firstTry, 0);
  $("stat-sessions").textContent = progress.sessions;
  const started = entries.filter(item => item.solved > 0);
  $("stat-details").textContent = started.length
    ? started.map(item => `${item.label}: ${item.solved} resueltas (${item.firstTry} al primer intento).`).join(" ")
    : "Todavía no hay retos resueltos.";
  const list = $("stat-completions");
  list.replaceChildren();
  for (const kind of COMPLETION_KINDS) {
    const item = document.createElement("li");
    const count = progress.completions[kind];
    item.textContent = `${completionLabels[kind]}: ${count} ${count === 1 ? "vez" : "veces"}`;
    list.append(item);
  }
}

$("reset-progress").addEventListener("click", () => { $("reset-confirm").hidden = false; });
$("reset-no").addEventListener("click", () => { $("reset-confirm").hidden = true; });
$("reset-yes").addEventListener("click", () => {
  progress = emptyProgress();
  saveProgress();
  updateCompletionCards();
  updateMaryPoints();
  renderProgress();
  $("reset-confirm").hidden = true;
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js").then(registration => {
    if (!navigator.serviceWorker.controller) {
      $("offline-warning").hidden = false;
      $("offline-warning").textContent = "Preparando el uso sin conexión. Mantén esta página abierta hasta que termine.";
    }
    navigator.serviceWorker.ready.then(() => {
      $("offline-warning").hidden = true;
    }).catch(error => {
      console.error("No se pudo preparar el uso sin conexión:", error);
      $("offline-warning").hidden = false;
    });
    const worker = registration.installing || registration.waiting;
    if (worker) worker.addEventListener("statechange", () => {
      if (worker.state === "redundant" && !navigator.serviceWorker.controller) {
        $("offline-warning").textContent = "No se ha podido preparar el uso sin conexión. Abre la aplicación con internet e inténtalo de nuevo.";
        $("offline-warning").hidden = false;
      }
    });
  }).catch(error => {
    console.error("No se pudo registrar el servicio sin conexión:", error);
    $("offline-warning").hidden = false;
  });
} else {
  $("offline-warning").hidden = false;
}
