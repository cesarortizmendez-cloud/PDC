import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "realismo-ingenuo";

const strategicKeywords = Object.freeze([
  "perspectiva",
  "supuesto",
  "evidencia",
  "cliente",
  "mercado",
  "equipo",
  "disenso",
  "interpretación",
  "datos",
  "contexto",
  "incentivos",
  "stakeholder",
  "sesgo",
  "alternativa",
  "escuchar",
  "hipótesis",
  "validar",
  "mapear"
]);

const responseOptions = Object.freeze([
  {
    id: "atribuir-resistencia",
    riskType: "naive-realism",
    title: "Atribuir la discrepancia a resistencia",
    description:
      "Interpretar que las áreas que discrepan no entienden la estrategia o están defendiendo intereses propios."
  },
  {
    id: "reforzar-presentacion",
    riskType: "partial",
    title: "Reforzar la presentación con más argumentos",
    description:
      "Preparar una explicación más convincente para que el resto del equipo entienda por qué la decisión es correcta."
  },
  {
    id: "mapear-perspectivas",
    riskType: "calibrated",
    title: "Mapear perspectivas e incentivos",
    description:
      "Identificar qué datos, riesgos, incentivos y experiencias llevan a cada área a interpretar distinto la situación."
  },
  {
    id: "contrastar-hipotesis",
    riskType: "calibrated",
    title: "Contrastar hipótesis con evidencia externa",
    description:
      "Tratar cada postura como una hipótesis y compararla contra datos de clientes, mercado, operación y finanzas."
  }
]);

export const realismoIngenuoModule = Object.freeze({
  id: MODULE_ID,
  order: 9,
  title: "Realismo ingenuo",
  shortTitle: "Realismo ingenuo",
  category: "Perspectiva estratégica",
  description:
    "Evalúa si el directivo asume que su lectura de la realidad es objetiva y que quienes discrepan están equivocados o sesgados.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedResponseId =
    typeof savedAnswer?.selectedResponseId === "string"
      ? savedAnswer.selectedResponseId
      : "";

  const perspectiveOpenness =
    typeof savedAnswer?.perspectiveOpenness === "number" &&
    Number.isFinite(savedAnswer.perspectiveOpenness)
      ? String(savedAnswer.perspectiveOpenness)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 09 · Perspectiva estratégica</p>
          <h2 id="moduleTitle" class="module-title">Realismo ingenuo</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva confunde su interpretación con la realidad completa
            y desestima demasiado rápido las perspectivas divergentes.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="naive-realism-scenario-title">
        <h3 id="naive-realism-scenario-title">Escenario directivo</h3>
        <p>
          El equipo directivo discute una expansión hacia un nuevo segmento de clientes. Desde tu perspectiva,
          los datos muestran una oportunidad clara. Sin embargo, operaciones advierte riesgos de capacidad,
          finanzas cuestiona el margen real, ventas cree que el ciclo comercial será más largo y producto señala
          que la solución aún no está lista para ese perfil de cliente. Tu primera impresión es que están siendo
          demasiado conservadores y que no están viendo la oportunidad completa.
        </p>
      </section>

      <section class="form-block" aria-labelledby="naive-realism-options-title">
        <h3 id="naive-realism-options-title" class="form-label">
          Selecciona tu respuesta ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no tratar la propia lectura como “la realidad”, sino como una hipótesis que debe contrastarse.
        </p>

        <div class="exercise-grid" id="naiveRealismResponseOptions">
          ${responseOptions.map(option => createResponseCard(option, selectedResponseId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="perspectiveOpenness">
          ¿Qué tan dispuesto estás a revisar tu interpretación inicial?
        </label>

        <input
          class="form-control"
          id="perspectiveOpenness"
          name="perspectiveOpenness"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 70"
          value="${escapeHtml(perspectiveOpenness)}"
        />

        <p class="form-hint">
          0 significa que consideras tu lectura prácticamente definitiva. 100 significa apertura total a reinterpretar los datos.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="naiveRealismReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="naiveRealismReflection"
          name="naiveRealismReflection"
          maxlength="2000"
          placeholder="¿Qué podrían estar viendo las otras áreas que tú no ves? ¿Qué evidencia permitiría comparar interpretaciones?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta identifica supuestos propios, datos faltantes, incentivos de cada área y evidencia para contrastar perspectivas.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-naive-realism">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-naive-realism">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="naiveRealismFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando alguien discrepa, no preguntes primero “¿por qué no entiende?”.
        Pregunta: “¿qué información, experiencia o incentivo podría hacerlo ver algo que yo no estoy viendo?”.
      </p>
    </article>
  `;
}

function createResponseCard(option, selectedResponseId) {
  const isSelected = selectedResponseId === option.id;

  return `
    <button
      class="option-card"
      type="button"
      data-response-id="${escapeHtml(option.id)}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      <h4>${escapeHtml(option.title)}</h4>
      <p>${escapeHtml(option.description)}</p>
    </button>
  `;
}

function hydrate(context) {
  const {
    root,
    saveAnswer,
    completeModule,
    resetModule,
    refreshDashboard
  } = context;

  const responseContainer = root.querySelector("#naiveRealismResponseOptions");
  const perspectiveInput = root.querySelector("#perspectiveOpenness");
  const reflectionInput = root.querySelector("#naiveRealismReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-naive-realism']");
  const resetButton = root.querySelector("[data-action='reset-naive-realism']");

  if (
    !responseContainer ||
    !perspectiveInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedResponseId: getSelectedResponseId(responseContainer),
      perspectiveOpenness: parsePerspectiveOpenness(perspectiveInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  perspectiveInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  responseContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-response-id]");

    if (!card) {
      return;
    }

    responseContainer.querySelectorAll("[data-response-id]").forEach(item => {
      item.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");
    persist();
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedResponseId: getSelectedResponseId(responseContainer),
      perspectiveOpenness: parsePerspectiveOpenness(perspectiveInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedResponseId: getSelectedResponseId(responseContainer),
        perspectiveOpenness: parsePerspectiveOpenness(perspectiveInput.value),
        reflection: normalizeText(reflectionInput.value, 2000),
        lastResult: result
      });

      refreshDashboard();
    }

    renderFeedback(root, result);
  });

  resetButton.addEventListener("click", () => {
    reset(root);
    resetModule(MODULE_ID);
    refreshDashboard();
  });
}

function parsePerspectiveOpenness(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getSelectedResponseId(responseContainer) {
  const selectedCard = responseContainer.querySelector("[aria-pressed='true']");
  return selectedCard?.dataset?.responseId ?? "";
}

function evaluate(answer) {
  const selectedResponseId =
    typeof answer?.selectedResponseId === "string"
      ? answer.selectedResponseId
      : "";

  const perspectiveOpenness = answer?.perspectiveOpenness;

  if (!selectedResponseId) {
    return {
      score: 0,
      error: "Debes seleccionar una respuesta ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof perspectiveOpenness !== "number" || !Number.isFinite(perspectiveOpenness)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de apertura entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedResponse = responseOptions.find(option => option.id === selectedResponseId);

  if (!selectedResponse) {
    return {
      score: 0,
      error: "La respuesta seleccionada no es válida.",
      feedbackItems: []
    };
  }

  const reflection = normalizeText(answer?.reflection, 2000);

  const reflectionScore = scoreReflectionQuality(reflection, {
    minimumWords: 20,
    strongWords: 50,
    strategicKeywords
  });

  let score = 0;

  if (selectedResponse.riskType === "calibrated") {
    score += 44;
  } else if (selectedResponse.riskType === "partial") {
    score += 18;
  } else {
    score += 6;
  }

  if (perspectiveOpenness >= 60 && perspectiveOpenness <= 90) {
    score += 24;
  } else if (perspectiveOpenness > 90) {
    score += 18;
  } else if (perspectiveOpenness >= 35) {
    score += 14;
  } else {
    score += 4;
  }

  score += reflectionScore.score;

  if (selectedResponse.riskType === "naive-realism") {
    score -= 18;
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskData = getRiskFromScore(finalScore);

  return {
    score: finalScore,
    risk: riskData.risk,
    label: riskData.label,
    className: riskData.className,
    textClassName: riskData.textClassName,
    perspectiveOpenness,
    selectedResponseTitle: selectedResponse.title,
    selectedResponseType: selectedResponse.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      perspectiveOpenness,
      selectedResponse,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  perspectiveOpenness,
  selectedResponse,
  reflectionScore
}) {
  const items = [];

  if (selectedResponse.riskType === "calibrated") {
    items.push("Tu respuesta trata las distintas perspectivas como hipótesis comparables, no como errores personales.");
  } else if (selectedResponse.riskType === "partial") {
    items.push("Reforzar argumentos puede ayudar, pero también puede convertirse en persuasión unilateral si no escuchas primero.");
  } else {
    items.push("Atribuir la discrepancia a resistencia o falta de comprensión aumenta el riesgo de realismo ingenuo.");
  }

  if (perspectiveOpenness >= 60) {
    items.push("Declaras una apertura saludable para revisar tu interpretación inicial frente a datos y perspectivas alternativas.");
  } else {
    items.push("Tu apertura declarada es baja; podrías estar tratando tu percepción como si fuera la realidad completa.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta trazabilidad para distinguir datos, supuestos, incentivos e interpretaciones.");
  } else {
    items.push("La justificación es breve; agrega qué podrían estar viendo otras áreas y qué evidencia compararía las posturas.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones complejas, pide a cada área explicar qué tendría que ser cierto para que su postura sea correcta.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#naiveRealismFeedback");

  if (!feedback) {
    return;
  }

  if (result.error) {
    feedback.classList.add("is-visible");
    feedback.innerHTML = `
      <h3>Ejercicio incompleto</h3>
      <p>${escapeHtml(result.error)}</p>
    `;
    return;
  }

  feedback.classList.add("is-visible");
  feedback.innerHTML = `
    <h3>
      Resultado:
      <span class="result-pill ${escapeHtml(result.className)}">
        ${escapeHtml(result.label)}
      </span>
    </h3>

    <p>
      Declaraste una apertura a revisar tu interpretación de <strong>${escapeHtml(result.perspectiveOpenness)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedResponseTitle)}</strong>.
      Tu puntaje de perspectiva estratégica fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const responseCards = root.querySelectorAll("[data-response-id]");
  const perspectiveInput = root.querySelector("#perspectiveOpenness");
  const reflectionInput = root.querySelector("#naiveRealismReflection");
  const feedback = root.querySelector("#naiveRealismFeedback");

  responseCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (perspectiveInput) {
    perspectiveInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}