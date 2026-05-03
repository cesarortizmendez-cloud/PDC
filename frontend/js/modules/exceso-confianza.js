import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "exceso-confianza";

const TARGET_RANGE = Object.freeze({
  conservativeMin: 42,
  conservativeMax: 58,
  aggressiveThreshold: 72
});

const strategicKeywords = Object.freeze([
  "incertidumbre",
  "riesgo",
  "supuesto",
  "escenario",
  "competidor",
  "mercado",
  "evidencia",
  "probabilidad",
  "sensibilidad",
  "contingencia",
  "rango",
  "validación",
  "premortem",
  "cliente",
  "adopción"
]);

const decisionOptions = Object.freeze([
  {
    id: "lanzamiento-total",
    riskType: "overconfident",
    title: "Aprobar lanzamiento total inmediato",
    description:
      "Asignar presupuesto completo y lanzar en todos los segmentos porque el equipo considera que la ventaja competitiva es clara."
  },
  {
    id: "piloto-controlado",
    riskType: "calibrated",
    title: "Ejecutar piloto controlado",
    description:
      "Lanzar en un segmento acotado, medir adopción real, validar supuestos críticos y decidir expansión con evidencia."
  },
  {
    id: "esperar-un-ano",
    riskType: "underconfident",
    title: "Esperar un año",
    description:
      "Postergar toda decisión hasta tener certeza mucho mayor, aunque eso pueda abrir espacio a competidores."
  },
  {
    id: "expansion-gradual",
    riskType: "calibrated",
    title: "Expansión gradual por hitos",
    description:
      "Aprobar recursos por etapas, condicionando cada fase a métricas de adopción, margen y retención."
  }
]);

export const excesoConfianzaModule = Object.freeze({
  id: MODULE_ID,
  order: 3,
  title: "Exceso de confianza",
  shortTitle: "Exceso de confianza",
  category: "Calibración ejecutiva",
  description:
    "Evalúa si el directivo sobreestima la precisión de sus predicciones y subestima incertidumbre, riesgos o escenarios alternativos.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const confidence =
    typeof savedAnswer?.confidence === "number" && Number.isFinite(savedAnswer.confidence)
      ? String(savedAnswer.confidence)
      : "";

  const selectedDecisionId =
    typeof savedAnswer?.selectedDecisionId === "string"
      ? savedAnswer.selectedDecisionId
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 03 · Calibración ejecutiva</p>
          <h2 id="moduleTitle" class="module-title">Exceso de confianza</h2>
          <p class="module-description">
            Este ejercicio observa si una persona directiva sobreestima la certeza de sus predicciones
            y subestima señales de riesgo, incertidumbre o variabilidad del mercado.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="overconfidence-scenario-title">
        <h3 id="overconfidence-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa evalúa entrar a un nuevo segmento corporativo. El equipo interno estima que la probabilidad
          de éxito comercial es alta porque el producto funcionó bien en el mercado actual. Sin embargo, el nuevo
          segmento tiene ciclos de compra más largos, más actores en la decisión, competidores con relaciones previas
          y menor información histórica disponible. Debes recomendar un nivel de confianza y una forma de avanzar.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="confidenceEstimate">
          ¿Cuál es tu nivel de confianza en el éxito comercial del nuevo segmento?
        </label>

        <input
          class="form-control"
          id="confidenceEstimate"
          name="confidenceEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 55"
          value="${escapeHtml(confidence)}"
        />

        <p class="form-hint">
          Ingresa un número entre 0 y 100. En este caso, una estimación extremadamente alta puede revelar sobreconfianza.
        </p>
      </section>

      <section class="form-block" aria-labelledby="decision-options-title">
        <h3 id="decision-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          El objetivo es observar si la decisión incorpora aprendizaje, control de riesgo y validación progresiva.
        </p>

        <div class="exercise-grid" id="overconfidenceDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="overconfidenceReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="overconfidenceReflection"
          name="overconfidenceReflection"
          maxlength="2000"
          placeholder="¿Qué supuestos podrían fallar? ¿Qué señales te harían reducir tu confianza? ¿Qué plan usarías para aprender antes de escalar?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta identifica incertidumbre, supuestos críticos, escenarios y mecanismos de validación.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-overconfidence">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-overconfidence">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="overconfidenceFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: convierte la confianza en una hipótesis verificable. Una decisión sólida no exige
        certeza absoluta; exige supuestos explícitos, señales de alerta y mecanismos de aprendizaje.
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

  const confidenceInput = root.querySelector("#confidenceEstimate");
  const decisionContainer = root.querySelector("#overconfidenceDecisionOptions");
  const reflectionInput = root.querySelector("#overconfidenceReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-overconfidence']");
  const resetButton = root.querySelector("[data-action='reset-overconfidence']");

  if (!confidenceInput || !decisionContainer || !reflectionInput || !evaluateButton || !resetButton) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      confidence: parseConfidence(confidenceInput.value),
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  confidenceInput.addEventListener("input", persist);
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
      confidence: parseConfidence(confidenceInput.value),
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        confidence: parseConfidence(confidenceInput.value),
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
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

function parseConfidence(value) {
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
  const confidence = answer?.confidence;
  const selectedDecisionId =
    typeof answer?.selectedDecisionId === "string"
      ? answer.selectedDecisionId
      : "";

  if (typeof confidence !== "number" || !Number.isFinite(confidence)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de confianza numérico entre 0 y 100.",
      feedbackItems: []
    };
  }

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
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
    strongWords: 48,
    strategicKeywords
  });

  let score = 0;

  if (
    confidence >= TARGET_RANGE.conservativeMin &&
    confidence <= TARGET_RANGE.conservativeMax
  ) {
    score += 38;
  } else if (confidence > TARGET_RANGE.conservativeMax && confidence < TARGET_RANGE.aggressiveThreshold) {
    score += 26;
  } else if (confidence >= TARGET_RANGE.aggressiveThreshold) {
    score += 8;
  } else if (confidence >= 25) {
    score += 24;
  } else {
    score += 12;
  }

  if (selectedDecision.riskType === "calibrated") {
    score += 34;
  } else if (selectedDecision.riskType === "underconfident") {
    score += 14;
  } else {
    score += 4;
  }

  score += reflectionScore.score;

  if (confidence >= TARGET_RANGE.aggressiveThreshold && selectedDecision.riskType === "overconfident") {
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
    confidence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      confidence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  confidence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (confidence >= TARGET_RANGE.aggressiveThreshold) {
    items.push("Tu nivel de confianza es alto para un segmento con información incompleta; revisa si estás subestimando incertidumbre.");
  } else if (
    confidence >= TARGET_RANGE.conservativeMin &&
    confidence <= TARGET_RANGE.conservativeMax
  ) {
    items.push("Tu nivel de confianza parece calibrado para un escenario con señales positivas, pero incertidumbre relevante.");
  } else if (confidence < 25) {
    items.push("Tu confianza es muy baja; también existe riesgo de inmovilidad estratégica si no defines experimentos de aprendizaje.");
  } else {
    items.push("Tu nivel de confianza muestra prudencia, aunque debe conectarse con supuestos y evidencia observable.");
  }

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación incorpora validación progresiva, lo que reduce el riesgo de escalar una hipótesis no probada.");
  } else if (selectedDecision.riskType === "overconfident") {
    items.push("La recomendación de lanzamiento total puede reflejar exceso de confianza si no existen datos suficientes del nuevo segmento.");
  } else {
    items.push("Esperar demasiado puede reducir aprendizaje y oportunidad; considera pilotos o hitos en vez de parálisis decisional.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta trazabilidad y permite auditar los supuestos de la decisión.");
  } else {
    items.push("La justificación es breve; agrega supuestos que podrían fallar y señales que cambiarían tu recomendación.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones de expansión, usa rangos de confianza, premortem y criterios de avance por hitos.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#overconfidenceFeedback");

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
      Declaraste un nivel de confianza de <strong>${escapeHtml(result.confidence)}%</strong>
      y recomendaste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de calibración ejecutiva fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const confidenceInput = root.querySelector("#confidenceEstimate");
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const reflectionInput = root.querySelector("#overconfidenceReflection");
  const feedback = root.querySelector("#overconfidenceFeedback");

  if (confidenceInput) {
    confidenceInput.value = "";
  }

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}