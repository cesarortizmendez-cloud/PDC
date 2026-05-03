import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-negatividad";

const strategicKeywords = Object.freeze([
  "negatividad",
  "riesgo",
  "evidencia",
  "cliente",
  "mercado",
  "queja",
  "señal",
  "tendencia",
  "muestra",
  "frecuencia",
  "impacto",
  "prioridad",
  "datos",
  "segmento",
  "comparación",
  "balance",
  "positivo",
  "negativo",
  "decisión",
  "proporción"
]);

const decisionOptions = Object.freeze([
  {
    id: "reaccionar-queja-negativa",
    riskType: "negativity",
    title: "Reaccionar fuertemente a la señal negativa",
    description:
      "Redirigir recursos de inmediato porque una queja visible puede anticipar un problema reputacional mayor."
  },
  {
    id: "minimizar-queja",
    riskType: "partial",
    title: "Minimizar la señal negativa",
    description:
      "No modificar prioridades porque los indicadores generales siguen positivos y una queja aislada no debería dominar."
  },
  {
    id: "balancear-senales",
    riskType: "calibrated",
    title: "Balancear señales positivas y negativas",
    description:
      "Comparar frecuencia, severidad, tendencia y segmento afectado antes de cambiar prioridades estratégicas."
  },
  {
    id: "analizar-impacto-real",
    riskType: "calibrated",
    title: "Analizar impacto real y respuesta proporcional",
    description:
      "Medir impacto en churn, satisfacción, ventas, reputación y recurrencia para definir una respuesta proporcional."
  }
]);

export const sesgoNegatividadModule = Object.freeze({
  id: MODULE_ID,
  order: 22,
  title: "Sesgo de negatividad",
  shortTitle: "Negatividad",
  category: "Priorización ejecutiva",
  description:
    "Evalúa si el directivo sobrepondera señales negativas visibles frente a evidencia positiva o datos representativos.",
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

  const negativeWeight =
    typeof savedAnswer?.negativeWeight === "number" &&
    Number.isFinite(savedAnswer.negativeWeight)
      ? String(savedAnswer.negativeWeight)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 22 · Priorización ejecutiva</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de negatividad</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva permite que una señal negativa intensa
            pese más que un conjunto más amplio de evidencia positiva, neutra o representativa.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="negativity-scenario-title">
        <h3 id="negativity-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa lanzó una nueva experiencia digital para clientes. Los indicadores iniciales son positivos:
          uso creciente, reducción de tiempos de atención y satisfacción estable. Sin embargo, un cliente importante
          publicó una crítica dura y el caso circuló rápidamente dentro del comité. Algunos ejecutivos proponen pausar
          nuevas inversiones digitales y reforzar canales tradicionales. Debes recomendar cómo interpretar la señal negativa.
        </p>
      </section>

      <section class="form-block" aria-labelledby="negativity-options-title">
        <h3 id="negativity-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no ignorar la señal negativa, pero tampoco dejar que domine sin medir frecuencia, severidad e impacto.
        </p>

        <div class="exercise-grid" id="negativityDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="negativeWeight">
          ¿Cuánto peso crees que la señal negativa está teniendo en el comité?
        </label>

        <input
          class="form-control"
          id="negativeWeight"
          name="negativeWeight"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 80"
          value="${escapeHtml(negativeWeight)}"
        />

        <p class="form-hint">
          0 significa que casi no pesa. 100 significa que domina totalmente la conversación.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="negativityReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="negativityReflection"
          name="negativityReflection"
          maxlength="2000"
          placeholder="¿Cómo compararías esta señal negativa con el resto de indicadores? ¿Qué datos pedirías antes de cambiar prioridades?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona frecuencia, severidad, tendencia, segmento, impacto real, datos positivos y respuesta proporcional.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-negativity">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-negativity">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="negativityFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: una señal negativa merece atención, pero debe evaluarse en proporción
        a su frecuencia, severidad, tendencia e impacto real sobre el negocio.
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

  const decisionContainer = root.querySelector("#negativityDecisionOptions");
  const negativeWeightInput = root.querySelector("#negativeWeight");
  const reflectionInput = root.querySelector("#negativityReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-negativity']");
  const resetButton = root.querySelector("[data-action='reset-negativity']");

  if (
    !decisionContainer ||
    !negativeWeightInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      negativeWeight: parseNegativeWeight(negativeWeightInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  negativeWeightInput.addEventListener("input", persist);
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
      negativeWeight: parseNegativeWeight(negativeWeightInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        negativeWeight: parseNegativeWeight(negativeWeightInput.value),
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

function parseNegativeWeight(value) {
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

  const negativeWeight = answer?.negativeWeight;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof negativeWeight !== "number" || !Number.isFinite(negativeWeight)) {
    return {
      score: 0,
      error: "Debes ingresar un peso de señal negativa entre 0 y 100.",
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

  if (negativeWeight >= 60 && negativeWeight <= 90) {
    score += 24;
  } else if (negativeWeight > 90) {
    score += 14;
  } else if (negativeWeight >= 35) {
    score += 16;
  } else {
    score += 8;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "negativity") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && negativeWeight >= 60) {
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
    negativeWeight,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      negativeWeight,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  negativeWeight,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación reconoce la señal negativa sin permitir que desplace el análisis completo de evidencia.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Minimizar la señal evita sobrerreacción, pero puede ocultar un riesgo real si no se mide impacto y recurrencia.");
  } else {
    items.push("La decisión parece dominada por una señal negativa visible, aumentando el riesgo de priorización desbalanceada.");
  }

  if (negativeWeight >= 60) {
    items.push("Detectaste que la señal negativa pesa mucho en la conversación; ese reconocimiento permite corregir el sesgo.");
  } else {
    items.push("Podrías estar subestimando cuánto influyen las malas noticias en la atención y memoria del comité.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para ponderar severidad, frecuencia, tendencia e impacto real.");
  } else {
    items.push("La justificación es breve; agrega frecuencia, severidad, segmento, tendencia, datos positivos e impacto real.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En comités ejecutivos, pregunta: ¿esta mala noticia es representativa, recurrente y material, o solo muy saliente?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#negativityFeedback");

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
      Estimaste que la señal negativa pesa <strong>${escapeHtml(result.negativeWeight)}%</strong>
      en el comité y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de priorización equilibrada fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const negativeWeightInput = root.querySelector("#negativeWeight");
  const reflectionInput = root.querySelector("#negativityReflection");
  const feedback = root.querySelector("#negativityFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (negativeWeightInput) {
    negativeWeightInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}