import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "aversion-perdida";

const strategicKeywords = Object.freeze([
  "pérdida",
  "ganancia",
  "riesgo",
  "retorno",
  "escenario",
  "probabilidad",
  "costo de oportunidad",
  "mercado",
  "cliente",
  "competidor",
  "portafolio",
  "asimetría",
  "opción",
  "piloto",
  "control",
  "aprendizaje",
  "métrica",
  "supuesto"
]);

const actionOptions = Object.freeze([
  {
    id: "rechazar-por-perdida",
    riskType: "loss-averse",
    title: "Rechazar la iniciativa para evitar pérdidas",
    description:
      "No avanzar porque el escenario negativo podría afectar el margen anual y generar críticas internas."
  },
  {
    id: "aprobar-total",
    riskType: "overaggressive",
    title: "Aprobar la inversión completa",
    description:
      "Avanzar con todo el presupuesto porque el mercado podría crecer rápido y no conviene perder la oportunidad."
  },
  {
    id: "piloto-opcionalidad",
    riskType: "calibrated",
    title: "Diseñar piloto con opción de escalar",
    description:
      "Invertir una parte limitada, definir métricas de aprendizaje y escalar solo si se validan señales de mercado."
  },
  {
    id: "comparar-portafolio",
    riskType: "calibrated",
    title: "Evaluar como portafolio de riesgos",
    description:
      "Comparar pérdida máxima, retorno esperado, costo de oportunidad y alternativas estratégicas antes de decidir."
  }
]);

export const aversionPerdidaModule = Object.freeze({
  id: MODULE_ID,
  order: 6,
  title: "Aversión a la pérdida",
  shortTitle: "Aversión a la pérdida",
  category: "Riesgo y oportunidad",
  description:
    "Evalúa si el directivo pondera las pérdidas potenciales de forma desproporcionada frente al retorno esperado y el costo de oportunidad.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedActionId =
    typeof savedAnswer?.selectedActionId === "string"
      ? savedAnswer.selectedActionId
      : "";

  const lossConcern =
    typeof savedAnswer?.lossConcern === "number" && Number.isFinite(savedAnswer.lossConcern)
      ? String(savedAnswer.lossConcern)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 06 · Riesgo y oportunidad</p>
          <h2 id="moduleTitle" class="module-title">Aversión a la pérdida</h2>
          <p class="module-description">
            Este ejercicio evalúa si el miedo a perder pesa más que el análisis equilibrado
            de retorno esperado, aprendizaje, opcionalidad y costo de oportunidad.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="loss-aversion-scenario-title">
        <h3 id="loss-aversion-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa analiza invertir en un nuevo canal digital para clientes medianos. La oportunidad
          podría abrir crecimiento en un segmento desatendido, pero el primer año tiene incertidumbre:
          existe un 35% de probabilidad de perder hasta USD 300.000 si la adopción es baja, y un 65%
          de probabilidad de generar entre USD 700.000 y USD 1.200.000 en margen incremental si se valida
          el canal. El comité se muestra incómodo porque el escenario negativo sería visible en el presupuesto anual.
        </p>
      </section>

      <section class="form-block" aria-labelledby="loss-aversion-options-title">
        <h3 id="loss-aversion-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es distinguir prudencia real de rechazo automático frente a pérdidas visibles.
        </p>

        <div class="exercise-grid" id="lossAversionActionOptions">
          ${actionOptions.map(option => createActionCard(option, selectedActionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="lossConcern">
          ¿Qué peso psicológico crees que tiene la posible pérdida en la decisión del comité?
        </label>

        <input
          class="form-control"
          id="lossConcern"
          name="lossConcern"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 75"
          value="${escapeHtml(lossConcern)}"
        />

        <p class="form-hint">
          0 significa que casi no pesa. 100 significa que domina completamente la discusión.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="lossAversionReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="lossAversionReflection"
          name="lossAversionReflection"
          maxlength="2000"
          placeholder="¿Cómo separarías miedo a perder de evaluación racional? ¿Qué métricas, límites o escenarios usarías?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona retorno esperado, pérdida máxima, costo de oportunidad, piloto, métricas y escenarios.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-loss-aversion">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-loss-aversion">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="lossAversionFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando una pérdida posible domina la conversación, convierte el miedo en números:
        pérdida máxima, probabilidad, retorno esperado, opción de aprendizaje y costo de no actuar.
      </p>
    </article>
  `;
}

function createActionCard(option, selectedActionId) {
  const isSelected = selectedActionId === option.id;

  return `
    <button
      class="option-card"
      type="button"
      data-action-id="${escapeHtml(option.id)}"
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

  const actionContainer = root.querySelector("#lossAversionActionOptions");
  const lossConcernInput = root.querySelector("#lossConcern");
  const reflectionInput = root.querySelector("#lossAversionReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-loss-aversion']");
  const resetButton = root.querySelector("[data-action='reset-loss-aversion']");

  if (!actionContainer || !lossConcernInput || !reflectionInput || !evaluateButton || !resetButton) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedActionId: getSelectedActionId(actionContainer),
      lossConcern: parseLossConcern(lossConcernInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  lossConcernInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  actionContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-action-id]");

    if (!card) {
      return;
    }

    actionContainer.querySelectorAll("[data-action-id]").forEach(item => {
      item.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");
    persist();
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedActionId: getSelectedActionId(actionContainer),
      lossConcern: parseLossConcern(lossConcernInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedActionId: getSelectedActionId(actionContainer),
        lossConcern: parseLossConcern(lossConcernInput.value),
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

function parseLossConcern(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getSelectedActionId(actionContainer) {
  const selectedCard = actionContainer.querySelector("[aria-pressed='true']");
  return selectedCard?.dataset?.actionId ?? "";
}

function evaluate(answer) {
  const selectedActionId =
    typeof answer?.selectedActionId === "string"
      ? answer.selectedActionId
      : "";

  const lossConcern = answer?.lossConcern;

  if (!selectedActionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof lossConcern !== "number" || !Number.isFinite(lossConcern)) {
    return {
      score: 0,
      error: "Debes ingresar un peso psicológico entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedAction = actionOptions.find(option => option.id === selectedActionId);

  if (!selectedAction) {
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

  if (selectedAction.riskType === "calibrated") {
    score += 44;
  } else if (selectedAction.riskType === "overaggressive") {
    score += 18;
  } else {
    score += 6;
  }

  if (lossConcern >= 60 && lossConcern <= 90) {
    score += 22;
  } else if (lossConcern > 90) {
    score += 12;
  } else if (lossConcern < 35) {
    score += 10;
  } else {
    score += 18;
  }

  score += reflectionScore.score;

  if (selectedAction.riskType === "loss-averse") {
    score -= 18;
  }

  if (selectedAction.riskType === "calibrated" && lossConcern >= 60) {
    score += 6;
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskData = getRiskFromScore(finalScore);

  return {
    score: finalScore,
    risk: riskData.risk,
    label: riskData.label,
    className: riskData.className,
    textClassName: riskData.textClassName,
    lossConcern,
    selectedActionTitle: selectedAction.title,
    selectedActionType: selectedAction.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      lossConcern,
      selectedAction,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  lossConcern,
  selectedAction,
  reflectionScore
}) {
  const items = [];

  if (selectedAction.riskType === "calibrated") {
    items.push("Tu recomendación transforma el temor a perder en una estrategia con límites, aprendizaje y opcionalidad.");
  } else if (selectedAction.riskType === "loss-averse") {
    items.push("La recomendación parece dominada por evitar una pérdida visible, aunque exista retorno esperado atractivo.");
  } else {
    items.push("Aprobar todo puede capturar oportunidad, pero también ignora que el riesgo puede gestionarse por etapas.");
  }

  if (lossConcern >= 60) {
    items.push("Detectaste que la pérdida posible pesa mucho en la conversación; ese reconocimiento ayuda a corregir el sesgo.");
  } else {
    items.push("Podrías estar subestimando cuánto influye psicológicamente una pérdida visible en el comité.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para separar emoción de análisis económico y estratégico.");
  } else {
    items.push("La justificación es breve; agrega pérdida máxima, retorno esperado, probabilidad, piloto y costo de oportunidad.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones de riesgo, compara siempre tres números: pérdida máxima, ganancia esperada y costo de no actuar.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#lossAversionFeedback");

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
      Estimaste que la posible pérdida pesa <strong>${escapeHtml(result.lossConcern)}%</strong>
      en la conversación y recomendaste: <strong>${escapeHtml(result.selectedActionTitle)}</strong>.
      Tu puntaje de equilibrio riesgo-oportunidad fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const actionCards = root.querySelectorAll("[data-action-id]");
  const lossConcernInput = root.querySelector("#lossConcern");
  const reflectionInput = root.querySelector("#lossAversionReflection");
  const feedback = root.querySelector("#lossAversionFeedback");

  actionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (lossConcernInput) {
    lossConcernInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}