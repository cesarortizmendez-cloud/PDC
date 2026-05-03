import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-supervivencia";

const strategicKeywords = Object.freeze([
  "supervivencia",
  "fracaso",
  "casos invisibles",
  "muestra",
  "evidencia",
  "tasa base",
  "benchmark",
  "mercado",
  "competidor",
  "cliente",
  "riesgo",
  "probabilidad",
  "comparación",
  "sesgo",
  "histórico",
  "datos",
  "segmento",
  "validación",
  "aprendizaje"
]);

const decisionOptions = Object.freeze([
  {
    id: "imitar-casos-exito",
    riskType: "survivorship",
    title: "Imitar los casos exitosos visibles",
    description:
      "Replicar la estrategia de empresas que crecieron rápido porque sus historias muestran patrones claros de éxito."
  },
  {
    id: "buscar-mas-exitos",
    riskType: "partial",
    title: "Buscar más casos de éxito",
    description:
      "Ampliar el análisis revisando más empresas exitosas para identificar prácticas comunes y mejores decisiones."
  },
  {
    id: "comparar-exitos-fracasos",
    riskType: "calibrated",
    title: "Comparar éxitos y fracasos",
    description:
      "Analizar empresas que intentaron estrategias similares, incluyendo las que no sobrevivieron o no lograron escalar."
  },
  {
    id: "estimar-tasa-exito",
    riskType: "calibrated",
    title: "Estimar tasa real de éxito",
    description:
      "Calcular cuántas empresas intentaron la estrategia, cuántas fallaron, cuántas sobrevivieron y qué condiciones diferencian los casos."
  }
]);

export const sesgoSupervivenciaModule = Object.freeze({
  id: MODULE_ID,
  order: 19,
  title: "Sesgo de supervivencia",
  shortTitle: "Supervivencia",
  category: "Análisis competitivo",
  description:
    "Evalúa si el directivo aprende solo de casos exitosos visibles, ignorando intentos fallidos o empresas que desaparecieron del análisis.",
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

  const failureVisibility =
    typeof savedAnswer?.failureVisibility === "number" &&
    Number.isFinite(savedAnswer.failureVisibility)
      ? String(savedAnswer.failureVisibility)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 19 · Análisis competitivo</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de supervivencia</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva extrae aprendizajes solo desde historias exitosas,
            sin incorporar los casos que intentaron lo mismo y quedaron fuera del radar.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="survivorship-scenario-title">
        <h3 id="survivorship-scenario-title">Escenario directivo</h3>
        <p>
          El comité está evaluando copiar la estrategia de crecimiento de tres empresas tecnológicas que escalaron
          muy rápido usando ventas digitales, expansión agresiva y fuerte inversión en marca. Sus casos aparecen
          en conferencias, medios y reportes de consultoras. Sin embargo, no se ha analizado cuántas empresas
          intentaron una estrategia parecida y fracasaron, ni qué condiciones específicas hicieron viables esos
          tres casos exitosos.
        </p>
      </section>

      <section class="form-block" aria-labelledby="survivorship-options-title">
        <h3 id="survivorship-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es aprender también de los casos que no aparecen en las historias de éxito.
        </p>

        <div class="exercise-grid" id="survivorshipDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="failureVisibility">
          ¿Qué tan visibles crees que son los casos fallidos en este análisis?
        </label>

        <input
          class="form-control"
          id="failureVisibility"
          name="failureVisibility"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 25"
          value="${escapeHtml(failureVisibility)}"
        />

        <p class="form-hint">
          0 significa que los fracasos casi no aparecen. 100 significa que están tan representados como los éxitos.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="survivorshipReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="survivorshipReflection"
          name="survivorshipReflection"
          maxlength="2000"
          placeholder="¿Qué casos fallidos buscarías? ¿Cómo estimarías la tasa real de éxito antes de imitar la estrategia?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona muestra completa, fracasos, tasa base, condiciones comparables, mercado y validación.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-survivorship">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-survivorship">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="survivorshipFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: antes de imitar a los ganadores, pregunta quiénes intentaron lo mismo,
        cuántos fallaron y qué diferencias reales separan éxito, azar y condiciones no replicables.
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

  const decisionContainer = root.querySelector("#survivorshipDecisionOptions");
  const failureVisibilityInput = root.querySelector("#failureVisibility");
  const reflectionInput = root.querySelector("#survivorshipReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-survivorship']");
  const resetButton = root.querySelector("[data-action='reset-survivorship']");

  if (
    !decisionContainer ||
    !failureVisibilityInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      failureVisibility: parseFailureVisibility(failureVisibilityInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  failureVisibilityInput.addEventListener("input", persist);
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
      failureVisibility: parseFailureVisibility(failureVisibilityInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        failureVisibility: parseFailureVisibility(failureVisibilityInput.value),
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

function parseFailureVisibility(value) {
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

  const failureVisibility = answer?.failureVisibility;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof failureVisibility !== "number" || !Number.isFinite(failureVisibility)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de visibilidad entre 0 y 100.",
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

  if (failureVisibility >= 0 && failureVisibility <= 35) {
    score += 26;
  } else if (failureVisibility > 35 && failureVisibility <= 60) {
    score += 18;
  } else {
    score += 8;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "survivorship") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && failureVisibility <= 35) {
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
    failureVisibility,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      failureVisibility,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  failureVisibility,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación incorpora casos fallidos y evita aprender solo desde historias visibles de éxito.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Buscar más éxitos amplía ejemplos, pero puede reforzar el sesgo si no incluyes fracasos y tasas reales.");
  } else {
    items.push("La decisión parece imitar ganadores visibles, aumentando el riesgo de sesgo de supervivencia.");
  }

  if (failureVisibility <= 35) {
    items.push("Reconoces que los casos fallidos están poco visibles; ese es el punto central del sesgo de supervivencia.");
  } else {
    items.push("Podrías estar sobreestimando cuánto aparecen los fracasos en reportes, conferencias y casos de estudio.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para construir una muestra más completa y estimar probabilidades reales.");
  } else {
    items.push("La justificación es breve; agrega fracasos, tasa base, muestra completa, segmentos comparables y condiciones no replicables.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En análisis competitivo, pregunta: ¿qué casos no estamos viendo porque no sobrevivieron para contarlo?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#survivorshipFeedback");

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
      Estimaste que los fracasos son visibles en <strong>${escapeHtml(result.failureVisibility)}%</strong>
      del análisis y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de análisis competitivo completo fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const failureVisibilityInput = root.querySelector("#failureVisibility");
  const reflectionInput = root.querySelector("#survivorshipReflection");
  const feedback = root.querySelector("#survivorshipFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (failureVisibilityInput) {
    failureVisibilityInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}