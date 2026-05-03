import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "pensamiento-dicotomico";

const strategicKeywords = Object.freeze([
  "matiz",
  "opción",
  "alternativa",
  "escenario",
  "gradual",
  "híbrido",
  "riesgo",
  "evidencia",
  "criterios",
  "segmento",
  "cliente",
  "mercado",
  "piloto",
  "decisión",
  "supuesto",
  "trade-off",
  "impacto",
  "prioridad",
  "flexibilidad"
]);

const decisionOptions = Object.freeze([
  {
    id: "elegir-todo-o-nada",
    riskType: "dichotomous",
    title: "Decidir entre todo o nada",
    description:
      "Forzar una decisión binaria: aprobar la transformación completa o descartarla por completo."
  },
  {
    id: "postergar-decision",
    riskType: "partial",
    title: "Postergar hasta tener claridad total",
    description:
      "No decidir todavía porque las posiciones están demasiado divididas y falta certeza sobre el camino correcto."
  },
  {
    id: "disenar-opciones-intermedias",
    riskType: "calibrated",
    title: "Diseñar opciones intermedias",
    description:
      "Crear alternativas graduales, híbridas o segmentadas para evitar una falsa elección entre extremos."
  },
  {
    id: "evaluar-por-criterios",
    riskType: "calibrated",
    title: "Evaluar por criterios y escenarios",
    description:
      "Comparar opciones usando impacto, riesgo, costo, velocidad, reversibilidad y aprendizaje esperado."
  }
]);

export const pensamientoDicotomicoModule = Object.freeze({
  id: MODULE_ID,
  order: 22,
  title: "Pensamiento dicotómico",
  shortTitle: "Dicotómico",
  category: "Calidad de decisión",
  description:
    "Evalúa si el directivo reduce problemas complejos a extremos binarios, ignorando opciones graduales, híbridas o condicionales.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedDecisionId =
    typeof savedAnswer?.selectedDecisionId === "string"
      ? savedAnswer.selectedDecisionId
      : "";

  const binaryPressure =
    typeof savedAnswer?.binaryPressure === "number" &&
    Number.isFinite(savedAnswer.binaryPressure)
      ? String(savedAnswer.binaryPressure)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 22 · Calidad de decisión</p>
          <h2 id="moduleTitle" class="module-title">Pensamiento dicotómico</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva convierte una decisión compleja en una falsa elección
            entre dos extremos, perdiendo matices, alternativas y opciones reversibles.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="dichotomous-scenario-title">
        <h3 id="dichotomous-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa debate si centralizar completamente las decisiones comerciales o mantener autonomía total
          en cada región. Finanzas defiende centralización para controlar márgenes y procesos. Los líderes regionales
          defienden autonomía porque conocen mejor a sus clientes. La conversación se está polarizando:
          “centralizamos todo” versus “dejamos todo como está”. Debes recomendar cómo mejorar la decisión.
        </p>
      </section>

      <section class="form-block" aria-labelledby="dichotomous-options-title">
        <h3 id="dichotomous-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es detectar si el comité está atrapado en extremos y abrir un espacio de opciones con criterios.
        </p>

        <div class="exercise-grid" id="dichotomousDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="binaryPressure">
          ¿Qué tan binaria o polarizada percibes la discusión?
        </label>

        <input
          class="form-control"
          id="binaryPressure"
          name="binaryPressure"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 80"
          value="${escapeHtml(binaryPressure)}"
        />

        <p class="form-hint">
          0 significa discusión con muchos matices. 100 significa decisión atrapada en dos extremos rígidos.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="dichotomousReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="dichotomousReflection"
          name="dichotomousReflection"
          maxlength="2000"
          placeholder="¿Qué alternativas intermedias, graduales o híbridas propondrías? ¿Qué criterios usarías para compararlas?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona opciones intermedias, escenarios, criterios, segmentos, reversibilidad, pilotos y trade-offs.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-dichotomous">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-dichotomous">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="dichotomousFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando una decisión parece tener solo dos caminos, obliga al equipo a generar
        al menos tres opciones adicionales antes de votar.
      </p>
    </article>
  `;
}

function createDecisionCard(option, selectedDecisionId) {
  const isSelected = selectedDecisionId === option.id;

  return `
    <button
      class="option-card"
      type="button"
      data-decision-id="${escapeHtml(option.id)}"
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

  const decisionContainer = root.querySelector("#dichotomousDecisionOptions");
  const binaryPressureInput = root.querySelector("#binaryPressure");
  const reflectionInput = root.querySelector("#dichotomousReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-dichotomous']");
  const resetButton = root.querySelector("[data-action='reset-dichotomous']");

  if (
    !decisionContainer ||
    !binaryPressureInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      binaryPressure: parseBinaryPressure(binaryPressureInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  binaryPressureInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  decisionContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-decision-id]");

    if (!card) {
      return;
    }

    decisionContainer.querySelectorAll("[data-decision-id]").forEach(item => {
      item.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");
    persist();
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      binaryPressure: parseBinaryPressure(binaryPressureInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        binaryPressure: parseBinaryPressure(binaryPressureInput.value),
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

function parseBinaryPressure(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getSelectedDecisionId(decisionContainer) {
  const selectedCard = decisionContainer.querySelector("[aria-pressed='true']");
  return selectedCard?.dataset?.decisionId ?? "";
}

function evaluate(answer) {
  const selectedDecisionId =
    typeof answer?.selectedDecisionId === "string"
      ? answer.selectedDecisionId
      : "";

  const binaryPressure = answer?.binaryPressure;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof binaryPressure !== "number" || !Number.isFinite(binaryPressure)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de polarización entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedDecision = decisionOptions.find(option => option.id === selectedDecisionId);

  if (!selectedDecision) {
    return {
      score: 0,
      error: "La recomendación seleccionada no es válida.",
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

  if (selectedDecision.riskType === "calibrated") {
    score += 44;
  } else if (selectedDecision.riskType === "partial") {
    score += 18;
  } else {
    score += 6;
  }

  if (binaryPressure >= 60 && binaryPressure <= 95) {
    score += 26;
  } else if (binaryPressure >= 35 && binaryPressure < 60) {
    score += 16;
  } else if (binaryPressure > 95) {
    score += 18;
  } else {
    score += 8;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "dichotomous") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && binaryPressure >= 60) {
    score += 4;
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskData = getRiskFromScore(finalScore);

  return {
    score: finalScore,
    risk: riskData.risk,
    label: riskData.label,
    className: riskData.className,
    textClassName: riskData.textClassName,
    binaryPressure,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      binaryPressure,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  binaryPressure,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación rompe la falsa elección binaria y abre alternativas comparables con criterios.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Postergar puede evitar una mala decisión, pero no resuelve la polarización si no se generan opciones intermedias.");
  } else {
    items.push("La recomendación mantiene el problema atrapado en una lógica de todo o nada.");
  }

  if (binaryPressure >= 60) {
    items.push("Detectaste una discusión fuertemente binaria; reconocerlo permite introducir matices y opciones híbridas.");
  } else {
    items.push("Podrías estar subestimando la presión binaria del comité; revisa si las opciones reales han sido suficientemente exploradas.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta mecanismos para comparar opciones, escenarios, riesgos y trade-offs.");
  } else {
    items.push("La justificación es breve; agrega opciones intermedias, criterios, pilotos, segmentos y reversibilidad.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones polarizadas, pide al equipo diseñar una opción 70/30, una opción piloto y una opción reversible.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#dichotomousFeedback");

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
      Estimaste que la discusión está polarizada en <strong>${escapeHtml(result.binaryPressure)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de manejo de complejidad fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const binaryPressureInput = root.querySelector("#binaryPressure");
  const reflectionInput = root.querySelector("#dichotomousReflection");
  const feedback = root.querySelector("#dichotomousFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (binaryPressureInput) {
    binaryPressureInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}