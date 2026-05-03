import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "falacia-planificacion";

const strategicKeywords = Object.freeze([
  "planificación",
  "plazo",
  "presupuesto",
  "histórico",
  "dependencia",
  "riesgo",
  "buffer",
  "escenario",
  "supuesto",
  "contingencia",
  "recursos",
  "capacidad",
  "integración",
  "métrica",
  "hito",
  "desviación",
  "estimación",
  "complejidad",
  "ejecución"
]);

const decisionOptions = Object.freeze([
  {
    id: "aprobar-plazo-equipo",
    riskType: "planning-fallacy",
    title: "Aprobar el plazo estimado por el equipo",
    description:
      "Aceptar el cronograma de 10 semanas porque el equipo conoce el proyecto, está comprometido y quiere acelerar resultados."
  },
  {
    id: "sumar-buffer-generico",
    riskType: "partial",
    title: "Sumar un buffer genérico",
    description:
      "Agregar dos semanas extra al plan, manteniendo el mismo alcance, recursos y dependencias principales."
  },
  {
    id: "usar-historico-proyectos",
    riskType: "calibrated",
    title: "Usar histórico de proyectos comparables",
    description:
      "Comparar el plan con proyectos similares, desviaciones pasadas, dependencias reales y capacidad disponible."
  },
  {
    id: "planificar-por-hitos",
    riskType: "calibrated",
    title: "Planificar por hitos y riesgos",
    description:
      "Dividir el proyecto en hitos, identificar dependencias críticas, asignar buffers específicos y revisar avance por evidencia."
  }
]);

export const falaciaPlanificacionModule = Object.freeze({
  id: MODULE_ID,
  order: 16,
  title: "Falacia de planificación",
  shortTitle: "Planificación",
  category: "Ejecución estratégica",
  description:
    "Evalúa si el directivo subestima tiempos, costos y complejidad al planificar proyectos estratégicos.",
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

  const timelineEstimate =
    typeof savedAnswer?.timelineEstimate === "number" &&
    Number.isFinite(savedAnswer.timelineEstimate)
      ? String(savedAnswer.timelineEstimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 16 · Ejecución estratégica</p>
          <h2 id="moduleTitle" class="module-title">Falacia de planificación</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva acepta plazos optimistas sin contrastarlos
            contra históricos, dependencias, capacidad real y riesgos de ejecución.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="planning-fallacy-scenario-title">
        <h3 id="planning-fallacy-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa debe implementar una nueva herramienta de gestión comercial integrada con CRM, finanzas
          y soporte. El equipo propone terminar en 10 semanas. Sin embargo, proyectos similares anteriores
          tomaron entre 16 y 24 semanas por ajustes de datos, capacitación, integración, aprobaciones internas
          y cambios de alcance. El comité quiere aprobar el plazo para anunciarlo al directorio.
        </p>
      </section>

      <section class="form-block" aria-labelledby="planning-fallacy-options-title">
        <h3 id="planning-fallacy-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no estimar solo desde el plan ideal, sino desde evidencia histórica y dependencias reales.
        </p>

        <div class="exercise-grid" id="planningFallacyDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="timelineEstimate">
          ¿Cuál sería tu estimación realista de duración total en semanas?
        </label>

        <input
          class="form-control"
          id="timelineEstimate"
          name="timelineEstimate"
          type="number"
          min="1"
          max="52"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 18"
          value="${escapeHtml(timelineEstimate)}"
        />

        <p class="form-hint">
          El equipo propone 10 semanas. El histórico comparable está entre 16 y 24 semanas.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="planningFallacyReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="planningFallacyReflection"
          name="planningFallacyReflection"
          maxlength="2000"
          placeholder="¿Qué históricos, dependencias, riesgos, buffers e hitos usarías para estimar mejor?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona histórico, dependencias, integración, capacidad, buffers, hitos y desviaciones esperables.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-planning-fallacy">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-planning-fallacy">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="planningFallacyFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: usa la vista externa. Antes de aprobar un plazo, pregunta cuánto tardaron
        proyectos comparables y qué dependencias hicieron desviarse los planes anteriores.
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

  const decisionContainer = root.querySelector("#planningFallacyDecisionOptions");
  const timelineInput = root.querySelector("#timelineEstimate");
  const reflectionInput = root.querySelector("#planningFallacyReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-planning-fallacy']");
  const resetButton = root.querySelector("[data-action='reset-planning-fallacy']");

  if (
    !decisionContainer ||
    !timelineInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      timelineEstimate: parseTimelineEstimate(timelineInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  timelineInput.addEventListener("input", persist);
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
      timelineEstimate: parseTimelineEstimate(timelineInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        timelineEstimate: parseTimelineEstimate(timelineInput.value),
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

function parseTimelineEstimate(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(1, Math.min(52, Math.round(number)));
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

  const timelineEstimate = answer?.timelineEstimate;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof timelineEstimate !== "number" || !Number.isFinite(timelineEstimate)) {
    return {
      score: 0,
      error: "Debes ingresar una duración estimada en semanas.",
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

  if (timelineEstimate >= 16 && timelineEstimate <= 24) {
    score += 26;
  } else if (timelineEstimate >= 13 && timelineEstimate < 16) {
    score += 14;
  } else if (timelineEstimate < 13) {
    score += 4;
  } else {
    score += 18;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "planning-fallacy" && timelineEstimate < 13) {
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
    timelineEstimate,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      timelineEstimate,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  timelineEstimate,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación usa una vista externa basada en históricos, dependencias y riesgos reales.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Un buffer genérico ayuda, pero puede ser insuficiente si no está conectado a riesgos específicos.");
  } else {
    items.push("La decisión parece aceptar un cronograma optimista sin contrastarlo contra proyectos comparables.");
  }

  if (timelineEstimate >= 16 && timelineEstimate <= 24) {
    items.push("Tu estimación se alinea con el rango histórico comparable, reduciendo riesgo de subestimación.");
  } else if (timelineEstimate < 13) {
    items.push("Tu estimación se mantiene cerca del plan ideal y podría subestimar integración, capacitación y cambios de alcance.");
  } else {
    items.push("Tu estimación se aleja del optimismo inicial; conviene justificarla con hitos y dependencias concretas.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta trazabilidad para revisar supuestos, dependencias, buffers e hitos.");
  } else {
    items.push("La justificación es breve; agrega históricos, integración, capacidad, riesgos, buffers y desviaciones esperables.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En proyectos estratégicos, estima desde lo que ocurrió en proyectos comparables, no desde el cronograma ideal.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#planningFallacyFeedback");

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
      Estimaste una duración de <strong>${escapeHtml(result.timelineEstimate)} semanas</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de planificación realista fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const timelineInput = root.querySelector("#timelineEstimate");
  const reflectionInput = root.querySelector("#planningFallacyReflection");
  const feedback = root.querySelector("#planningFallacyFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (timelineInput) {
    timelineInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}