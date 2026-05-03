import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-statu-quo";

const strategicKeywords = Object.freeze([
  "cambio",
  "statu quo",
  "riesgo",
  "costo",
  "beneficio",
  "alternativa",
  "evidencia",
  "cliente",
  "mercado",
  "proceso",
  "proveedor",
  "transición",
  "piloto",
  "métrica",
  "impacto",
  "fricción",
  "oportunidad",
  "escenario",
  "supuesto"
]);

const decisionOptions = Object.freeze([
  {
    id: "mantener-sistema-actual",
    riskType: "status-quo",
    title: "Mantener el sistema actual",
    description:
      "Evitar cambios porque el sistema todavía funciona, el equipo lo conoce y migrar podría generar fricción operativa."
  },
  {
    id: "cambiar-todo-inmediato",
    riskType: "overaggressive",
    title: "Cambiar todo de inmediato",
    description:
      "Reemplazar el sistema completo cuanto antes para eliminar ineficiencias y mostrar velocidad de transformación."
  },
  {
    id: "piloto-comparativo",
    riskType: "calibrated",
    title: "Ejecutar piloto comparativo",
    description:
      "Comparar el sistema actual con una alternativa en un área controlada, midiendo productividad, riesgo y adopción."
  },
  {
    id: "analisis-costo-inaccion",
    riskType: "calibrated",
    title: "Analizar costo de inacción",
    description:
      "Evaluar no solo el costo de cambiar, sino también el costo acumulado de mantener procesos obsoletos."
  }
]);

export const sesgoStatuQuoModule = Object.freeze({
  id: MODULE_ID,
  order: 8,
  title: "Sesgo de statu quo",
  shortTitle: "Statu quo",
  category: "Cambio organizacional",
  description:
    "Evalúa si el directivo prefiere mantener la situación actual por familiaridad, fricción o costo político, aunque existan alternativas superiores.",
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

  const changeResistance =
    typeof savedAnswer?.changeResistance === "number" &&
    Number.isFinite(savedAnswer.changeResistance)
      ? String(savedAnswer.changeResistance)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 08 · Cambio organizacional</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de statu quo</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva mantiene una práctica actual por familiaridad
            o costo político, en vez de compararla objetivamente contra alternativas y costo de inacción.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="status-quo-scenario-title">
        <h3 id="status-quo-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa usa desde hace siete años un sistema interno para gestión comercial. El sistema es estable,
          pero lento, poco integrado y exige mucho trabajo manual. Una nueva plataforma externa promete automatizar
          reportes, mejorar seguimiento de oportunidades y reducir errores, aunque requiere migración, capacitación
          y ajustes de procesos. Varias áreas prefieren “seguir como estamos” porque el sistema actual ya es conocido.
          Debes recomendar cómo avanzar.
        </p>
      </section>

      <section class="form-block" aria-labelledby="status-quo-options-title">
        <h3 id="status-quo-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es comparar cambio e inacción con el mismo rigor, no solo mirar el costo visible de cambiar.
        </p>

        <div class="exercise-grid" id="statusQuoDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="changeResistance">
          ¿Qué tan fuerte crees que es la resistencia al cambio en esta decisión?
        </label>

        <input
          class="form-control"
          id="changeResistance"
          name="changeResistance"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 70"
          value="${escapeHtml(changeResistance)}"
        />

        <p class="form-hint">
          0 significa baja resistencia. 100 significa que la preferencia por lo conocido domina la decisión.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="statusQuoReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="statusQuoReflection"
          name="statusQuoReflection"
          maxlength="2000"
          placeholder="¿Cómo compararías el costo de cambiar contra el costo de no cambiar? ¿Qué piloto o métricas usarías?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona costo de inacción, piloto, métricas, transición, riesgo operativo y adopción.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-status-quo">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-status-quo">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="statusQuoFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: no compares “cambiar” contra “no hacer nada”.
        Compara dos inversiones: el costo de transición y el costo acumulado de mantener el sistema actual.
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

  const decisionContainer = root.querySelector("#statusQuoDecisionOptions");
  const changeResistanceInput = root.querySelector("#changeResistance");
  const reflectionInput = root.querySelector("#statusQuoReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-status-quo']");
  const resetButton = root.querySelector("[data-action='reset-status-quo']");

  if (
    !decisionContainer ||
    !changeResistanceInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      changeResistance: parseChangeResistance(changeResistanceInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  changeResistanceInput.addEventListener("input", persist);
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
      changeResistance: parseChangeResistance(changeResistanceInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        changeResistance: parseChangeResistance(changeResistanceInput.value),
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

function parseChangeResistance(value) {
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

  const changeResistance = answer?.changeResistance;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof changeResistance !== "number" || !Number.isFinite(changeResistance)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación numérica entre 0 y 100.",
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
  } else if (selectedDecision.riskType === "overaggressive") {
    score += 18;
  } else {
    score += 6;
  }

  if (changeResistance >= 55 && changeResistance <= 90) {
    score += 22;
  } else if (changeResistance > 90) {
    score += 14;
  } else if (changeResistance < 30) {
    score += 10;
  } else {
    score += 18;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "status-quo") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && changeResistance >= 55) {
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
    changeResistance,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      changeResistance,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  changeResistance,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación compara alternativas y reduce el riesgo de mantener lo conocido por simple familiaridad.");
  } else if (selectedDecision.riskType === "status-quo") {
    items.push("La recomendación parece favorecer la situación actual por comodidad, fricción o costo político del cambio.");
  } else {
    items.push("Cambiar todo de inmediato puede corregir inercia, pero también introducir riesgo operativo si no hay transición controlada.");
  }

  if (changeResistance >= 55) {
    items.push("Detectaste una resistencia relevante al cambio; reconocerla permite diseñar transición, pilotos y comunicación.");
  } else {
    items.push("Podrías estar subestimando la fuerza de la preferencia organizacional por lo conocido.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para comparar el costo de transición contra el costo acumulado de inacción.");
  } else {
    items.push("La justificación es breve; agrega costo de inacción, métricas de adopción, piloto y riesgos operativos.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En transformación, pregunta: ¿mantendríamos este sistema si hoy tuviéramos que elegir desde cero?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#statusQuoFeedback");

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
      Estimaste que la resistencia al cambio pesa <strong>${escapeHtml(result.changeResistance)}%</strong>
      y recomendaste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de disciplina frente al statu quo fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const changeResistanceInput = root.querySelector("#changeResistance");
  const reflectionInput = root.querySelector("#statusQuoReflection");
  const feedback = root.querySelector("#statusQuoFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (changeResistanceInput) {
    changeResistanceInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}