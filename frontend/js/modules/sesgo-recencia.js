import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-recencia";

const strategicKeywords = Object.freeze([
  "recencia",
  "histórico",
  "tendencia",
  "datos",
  "muestra",
  "ciclo",
  "mercado",
  "cliente",
  "evidencia",
  "comparación",
  "serie",
  "tiempo",
  "promedio",
  "estacionalidad",
  "volatilidad",
  "riesgo",
  "decisión",
  "segmento",
  "contexto"
]);

const decisionOptions = Object.freeze([
  {
    id: "reaccionar-ultimo-mes",
    riskType: "recency",
    title: "Reaccionar al último mes",
    description:
      "Ajustar la estrategia porque los resultados recientes muestran una caída clara y pueden anticipar un cambio de tendencia."
  },
  {
    id: "esperar-sin-accion",
    riskType: "partial",
    title: "Esperar sin modificar nada",
    description:
      "No cambiar la estrategia porque un solo mes no debería alterar una planificación anual."
  },
  {
    id: "comparar-serie-historica",
    riskType: "calibrated",
    title: "Comparar con serie histórica",
    description:
      "Revisar los últimos 12 a 24 meses, estacionalidad, volatilidad y segmentos antes de interpretar la señal reciente."
  },
  {
    id: "definir-gatillos-revision",
    riskType: "calibrated",
    title: "Definir gatillos de revisión",
    description:
      "Establecer umbrales claros para decidir cuándo una señal reciente se convierte en tendencia accionable."
  }
]);

export const sesgoRecenciaModule = Object.freeze({
  id: MODULE_ID,
  order: 24,
  title: "Sesgo de recencia",
  shortTitle: "Recencia",
  category: "Lectura temporal del entorno",
  description:
    "Evalúa si el directivo sobrepondera información reciente frente a evidencia histórica, ciclos o tendencias más amplias.",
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

  const recencyWeight =
    typeof savedAnswer?.recencyWeight === "number" &&
    Number.isFinite(savedAnswer.recencyWeight)
      ? String(savedAnswer.recencyWeight)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 24 · Lectura temporal del entorno</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de recencia</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva reacciona de forma desproporcionada
            a información reciente, sin contrastarla contra patrones históricos, ciclos o tendencias amplias.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="recency-scenario-title">
        <h3 id="recency-scenario-title">Escenario directivo</h3>
        <p>
          Durante el último mes, las ventas de una línea estratégica cayeron 18%. El comité está preocupado
          y algunos ejecutivos proponen reducir inversión, pausar contrataciones y cambiar el foco comercial.
          Sin embargo, los datos de los últimos dos años muestran variaciones mensuales frecuentes, estacionalidad
          en este periodo y una tendencia anual todavía positiva. Debes recomendar cómo interpretar la señal reciente.
        </p>
      </section>

      <section class="form-block" aria-labelledby="recency-options-title">
        <h3 id="recency-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es distinguir una señal reciente de una tendencia real.
        </p>

        <div class="exercise-grid" id="recencyDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="recencyWeight">
          ¿Cuánto peso crees que está teniendo el dato del último mes en el comité?
        </label>

        <input
          class="form-control"
          id="recencyWeight"
          name="recencyWeight"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 80"
          value="${escapeHtml(recencyWeight)}"
        />

        <p class="form-hint">
          0 significa influencia mínima. 100 significa que el dato reciente domina casi toda la decisión.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="recencyReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="recencyReflection"
          name="recencyReflection"
          maxlength="2000"
          placeholder="¿Qué datos históricos revisarías antes de cambiar la estrategia? ¿Cómo distinguirías ruido temporal de tendencia real?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona serie histórica, estacionalidad, volatilidad, segmentos, tendencia, umbrales y gatillos de revisión.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-recency">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-recency">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="recencyFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: una señal reciente puede ser importante, pero debe contrastarse
        con historia, estacionalidad, volatilidad y umbrales definidos antes de cambiar la estrategia.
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

  const decisionContainer = root.querySelector("#recencyDecisionOptions");
  const recencyWeightInput = root.querySelector("#recencyWeight");
  const reflectionInput = root.querySelector("#recencyReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-recency']");
  const resetButton = root.querySelector("[data-action='reset-recency']");

  if (
    !decisionContainer ||
    !recencyWeightInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      recencyWeight: parseRecencyWeight(recencyWeightInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  recencyWeightInput.addEventListener("input", persist);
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
      recencyWeight: parseRecencyWeight(recencyWeightInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        recencyWeight: parseRecencyWeight(recencyWeightInput.value),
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

function parseRecencyWeight(value) {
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

  const recencyWeight = answer?.recencyWeight;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof recencyWeight !== "number" || !Number.isFinite(recencyWeight)) {
    return {
      score: 0,
      error: "Debes ingresar un peso de recencia entre 0 y 100.",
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

  if (recencyWeight >= 60 && recencyWeight <= 90) {
    score += 24;
  } else if (recencyWeight > 90) {
    score += 16;
  } else if (recencyWeight >= 35) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "recency") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && recencyWeight >= 60) {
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
    recencyWeight,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      recencyWeight,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  recencyWeight,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación contrasta la señal reciente con historia, tendencia y condiciones temporales.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Esperar puede evitar una sobrerreacción, pero conviene definir gatillos claros para actuar si la señal persiste.");
  } else {
    items.push("La decisión parece reaccionar demasiado al último dato disponible, aumentando el riesgo de sesgo de recencia.");
  }

  if (recencyWeight >= 60) {
    items.push("Detectaste que el dato reciente está pesando mucho en el comité; ese reconocimiento permite recalibrar el análisis.");
  } else {
    items.push("Podrías estar subestimando cuánto domina la información reciente la memoria y urgencia del comité.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para distinguir volatilidad temporal, estacionalidad y tendencia real.");
  } else {
    items.push("La justificación es breve; agrega histórico, estacionalidad, tendencia, segmentos, volatilidad y gatillos de revisión.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En lectura del entorno, pregunta: ¿esto cambió realmente la tendencia o solo es el dato más reciente?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#recencyFeedback");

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
      Estimaste que el dato reciente pesa <strong>${escapeHtml(result.recencyWeight)}%</strong>
      en el comité y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de lectura temporal fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const recencyWeightInput = root.querySelector("#recencyWeight");
  const reflectionInput = root.querySelector("#recencyReflection");
  const feedback = root.querySelector("#recencyFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (recencyWeightInput) {
    recencyWeightInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}