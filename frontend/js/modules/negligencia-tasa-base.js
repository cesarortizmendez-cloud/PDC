import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "negligencia-tasa-base";

const strategicKeywords = Object.freeze([
  "tasa base",
  "base rate",
  "histórico",
  "probabilidad",
  "muestra",
  "segmento",
  "evidencia",
  "datos",
  "comparación",
  "benchmark",
  "mercado",
  "cliente",
  "conversión",
  "riesgo",
  "supuesto",
  "escenario",
  "promedio",
  "distribución",
  "validación"
]);

const decisionOptions = Object.freeze([
  {
    id: "apostar-caso-excepcional",
    riskType: "base-rate-neglect",
    title: "Apostar por el caso excepcional",
    description:
      "Priorizar el proyecto porque el cliente piloto mostró entusiasmo muy alto y parece representar una gran oportunidad."
  },
  {
    id: "usar-historia-como-limite",
    riskType: "partial",
    title: "Usar el histórico como límite rígido",
    description:
      "Rechazar la oportunidad porque históricamente la conversión en este segmento ha sido baja."
  },
  {
    id: "combinar-piloto-y-tasa-base",
    riskType: "calibrated",
    title: "Combinar piloto y tasa base",
    description:
      "Usar el entusiasmo del piloto como señal, pero ajustar la proyección con conversión histórica y datos de segmentos comparables."
  },
  {
    id: "disenar-validacion-representativa",
    riskType: "calibrated",
    title: "Diseñar validación representativa",
    description:
      "Ampliar la muestra, incluir clientes menos favorables y contrastar la oportunidad con benchmarks antes de escalar."
  }
]);

export const negligenciaTasaBaseModule = Object.freeze({
  id: MODULE_ID,
  order: 10,
  title: "Negligencia de la tasa base",
  shortTitle: "Tasa base",
  category: "Predicción estratégica",
  description:
    "Evalúa si el directivo ignora probabilidades históricas o datos de referencia al estimar el potencial de una oportunidad.",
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

  const successEstimate =
    typeof savedAnswer?.successEstimate === "number" &&
    Number.isFinite(savedAnswer.successEstimate)
      ? String(savedAnswer.successEstimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 10 · Predicción estratégica</p>
          <h2 id="moduleTitle" class="module-title">Negligencia de la tasa base</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva ajusta sus predicciones usando datos históricos,
            probabilidades de referencia y muestras comparables, en vez de dejarse llevar por un caso llamativo.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="base-rate-scenario-title">
        <h3 id="base-rate-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa está evaluando escalar una solución de IA para el sector financiero. Un banco piloto mostró
          mucho entusiasmo y declaró intención de compra. El equipo comercial quiere proyectar ventas agresivas
          porque “si este banco lo quiere, muchos otros también lo querrán”. Sin embargo, en los últimos tres años,
          productos similares en este segmento tuvieron una conversión promedio de 12%, ciclos de venta largos
          y alta exigencia regulatoria. Debes recomendar cómo estimar la oportunidad.
        </p>
      </section>

      <section class="form-block" aria-labelledby="base-rate-options-title">
        <h3 id="base-rate-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es equilibrar la señal específica del piloto con la tasa base histórica del segmento.
        </p>

        <div class="exercise-grid" id="baseRateDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="successEstimate">
          ¿Qué probabilidad estimas de conversión comercial real en el segmento?
        </label>

        <input
          class="form-control"
          id="successEstimate"
          name="successEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 18"
          value="${escapeHtml(successEstimate)}"
        />

        <p class="form-hint">
          El histórico comparable es 12%. El piloto es una señal positiva, pero puede no ser representativo.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="baseRateReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="baseRateReflection"
          name="baseRateReflection"
          maxlength="2000"
          placeholder="¿Cómo combinarías el caso piloto con la tasa base histórica? ¿Qué datos pedirías antes de escalar?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona tasa base, muestra, segmentos comparables, benchmarks, ciclo de venta y validación adicional.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-base-rate">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-base-rate">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="baseRateFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: antes de proyectar desde un caso exitoso, pregunta cuál es la tasa base de éxito
        en casos comparables y cuánto peso merece realmente la evidencia específica.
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

  const decisionContainer = root.querySelector("#baseRateDecisionOptions");
  const successEstimateInput = root.querySelector("#successEstimate");
  const reflectionInput = root.querySelector("#baseRateReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-base-rate']");
  const resetButton = root.querySelector("[data-action='reset-base-rate']");

  if (
    !decisionContainer ||
    !successEstimateInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      successEstimate: parseSuccessEstimate(successEstimateInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  successEstimateInput.addEventListener("input", persist);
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
      successEstimate: parseSuccessEstimate(successEstimateInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        successEstimate: parseSuccessEstimate(successEstimateInput.value),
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

function parseSuccessEstimate(value) {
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

  const successEstimate = answer?.successEstimate;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof successEstimate !== "number" || !Number.isFinite(successEstimate)) {
    return {
      score: 0,
      error: "Debes ingresar una probabilidad numérica entre 0 y 100.",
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

  if (successEstimate >= 10 && successEstimate <= 25) {
    score += 26;
  } else if (successEstimate > 25 && successEstimate <= 40) {
    score += 14;
  } else if (successEstimate > 40) {
    score += 4;
  } else {
    score += 10;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "base-rate-neglect" && successEstimate > 40) {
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
    successEstimate,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      successEstimate,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  successEstimate,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación combina señal específica con tasa base, reduciendo proyecciones infladas por un caso llamativo.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Usar el histórico evita optimismo excesivo, pero no debe bloquear aprendizaje si la evidencia específica es fuerte.");
  } else {
    items.push("La decisión parece sobreponderar el caso piloto y subestimar la tasa base histórica del segmento.");
  }

  if (successEstimate >= 10 && successEstimate <= 25) {
    items.push("Tu estimación mantiene anclaje en la tasa base y permite un ajuste moderado por la señal positiva del piloto.");
  } else if (successEstimate > 40) {
    items.push("Tu estimación se aleja bastante del histórico comparable; necesitaría evidencia representativa más fuerte.");
  } else {
    items.push("Tu estimación es prudente; revisa si la señal del piloto justifica algún ajuste respecto del histórico.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para ponderar histórico, muestra, benchmark y evidencia específica.");
  } else {
    items.push("La justificación es breve; agrega tasa base, tamaño de muestra, segmentos comparables y validación adicional.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En predicción estratégica, no preguntes solo “¿este caso es prometedor?”, pregunta “¿qué suele pasar en casos comparables?”.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#baseRateFeedback");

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
      Estimaste una conversión comercial de <strong>${escapeHtml(result.successEstimate)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de uso de tasa base fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const successEstimateInput = root.querySelector("#successEstimate");
  const reflectionInput = root.querySelector("#baseRateReflection");
  const feedback = root.querySelector("#baseRateFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (successEstimateInput) {
    successEstimateInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}