import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "efecto-marco";

const strategicKeywords = Object.freeze([
  "marco",
  "framing",
  "pérdida",
  "ganancia",
  "riesgo",
  "oportunidad",
  "porcentaje",
  "absoluto",
  "evidencia",
  "escenario",
  "probabilidad",
  "cliente",
  "mercado",
  "costo",
  "beneficio",
  "alternativa",
  "comparación",
  "supuesto",
  "decisión"
]);

const decisionOptions = Object.freeze([
  {
    id: "aprobar-por-ganancia",
    riskType: "framing",
    title: "Aprobar por el marco de ganancia",
    description:
      "Avanzar porque la propuesta destaca que la iniciativa puede aumentar ingresos y capturar una oportunidad visible."
  },
  {
    id: "rechazar-por-perdida",
    riskType: "framing",
    title: "Rechazar por el marco de pérdida",
    description:
      "No avanzar porque el mismo caso se presenta como una posible pérdida de margen y exposición presupuestaria."
  },
  {
    id: "reformular-ambos-marcos",
    riskType: "calibrated",
    title: "Reformular en ganancia y pérdida",
    description:
      "Evaluar la misma decisión expresada en términos de ganancia, pérdida, riesgo absoluto y costo de oportunidad."
  },
  {
    id: "usar-matriz-neutral",
    riskType: "calibrated",
    title: "Usar matriz neutral de decisión",
    description:
      "Comparar alternativas con criterios, probabilidades, impacto esperado y escenarios sin depender del encuadre narrativo."
  }
]);

export const efectoMarcoModule = Object.freeze({
  id: MODULE_ID,
  order: 17,
  title: "Efecto marco",
  shortTitle: "Efecto marco",
  category: "Arquitectura de decisión",
  description:
    "Evalúa si el directivo cambia su juicio según cómo se presenta la misma información: ganancia, pérdida, riesgo u oportunidad.",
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

  const framingInfluence =
    typeof savedAnswer?.framingInfluence === "number" &&
    Number.isFinite(savedAnswer.framingInfluence)
      ? String(savedAnswer.framingInfluence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 17 · Arquitectura de decisión</p>
          <h2 id="moduleTitle" class="module-title">Efecto marco</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva detecta que la forma de presentar
            una decisión puede cambiar el juicio, incluso cuando los datos subyacentes son equivalentes.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="framing-scenario-title">
        <h3 id="framing-scenario-title">Escenario directivo</h3>
        <p>
          El comité evalúa invertir en una nueva línea de servicio. Finanzas presenta el caso como:
          “hay un 30% de probabilidad de perder USD 250.000 en el primer año”. Comercial presenta el mismo caso como:
          “hay un 70% de probabilidad de proteger el capital y abrir una oportunidad de USD 900.000 en margen futuro”.
          Los datos son los mismos, pero el comité reacciona de forma muy distinta según quién presenta la iniciativa.
        </p>
      </section>

      <section class="form-block" aria-labelledby="framing-options-title">
        <h3 id="framing-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no decidir por la narrativa dominante, sino por el valor esperado, riesgos y alternativas comparables.
        </p>

        <div class="exercise-grid" id="framingDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="framingInfluence">
          ¿Cuánto crees que el encuadre de la información está influyendo en el comité?
        </label>

        <input
          class="form-control"
          id="framingInfluence"
          name="framingInfluence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 80"
          value="${escapeHtml(framingInfluence)}"
        />

        <p class="form-hint">
          0 significa influencia mínima. 100 significa que la narrativa domina casi completamente la decisión.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="framingReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="framingReflection"
          name="framingReflection"
          maxlength="2000"
          placeholder="¿Cómo reformularías la decisión para que el comité no dependa del marco de pérdida o ganancia?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona ganancia, pérdida, valor esperado, probabilidades, números absolutos, costo de oportunidad y escenarios.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-framing">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-framing">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="framingFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: antes de decidir, reescribe la misma información en marcos opuestos.
        Si tu decisión cambia solo por el encuadre, revisa el análisis.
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

  const decisionContainer = root.querySelector("#framingDecisionOptions");
  const framingInfluenceInput = root.querySelector("#framingInfluence");
  const reflectionInput = root.querySelector("#framingReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-framing']");
  const resetButton = root.querySelector("[data-action='reset-framing']");

  if (
    !decisionContainer ||
    !framingInfluenceInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      framingInfluence: parseFramingInfluence(framingInfluenceInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  framingInfluenceInput.addEventListener("input", persist);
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
      framingInfluence: parseFramingInfluence(framingInfluenceInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        framingInfluence: parseFramingInfluence(framingInfluenceInput.value),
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

function parseFramingInfluence(value) {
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

  const framingInfluence = answer?.framingInfluence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof framingInfluence !== "number" || !Number.isFinite(framingInfluence)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de influencia entre 0 y 100.",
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
  } else {
    score += 6;
  }

  if (framingInfluence >= 55 && framingInfluence <= 90) {
    score += 24;
  } else if (framingInfluence > 90) {
    score += 16;
  } else if (framingInfluence >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "framing") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && framingInfluence >= 55) {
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
    framingInfluence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      framingInfluence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  framingInfluence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación reduce dependencia del encuadre y obliga a comparar valor esperado, riesgo y alternativas.");
  } else {
    items.push("La decisión parece demasiado influida por el marco narrativo de pérdida o ganancia.");
  }

  if (framingInfluence >= 55) {
    items.push("Detectaste que el encuadre está pesando fuertemente; reconocerlo permite neutralizar el efecto marco.");
  } else {
    items.push("Podrías estar subestimando cuánto cambia la reacción del comité según el marco de presentación.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para traducir narrativas en probabilidades, impactos y escenarios comparables.");
  } else {
    items.push("La justificación es breve; agrega reformulación en pérdida/ganancia, valor esperado, números absolutos y costo de oportunidad.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En comité, pide presentar toda decisión crítica en dos marcos: qué se gana si se actúa y qué se pierde si no se actúa.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#framingFeedback");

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
      Estimaste que el encuadre influye <strong>${escapeHtml(result.framingInfluence)}%</strong>
      en el comité y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de neutralización del marco fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const framingInput = root.querySelector("#framingInfluence");
  const reflectionInput = root.querySelector("#framingReflection");
  const feedback = root.querySelector("#framingFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (framingInput) {
    framingInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}