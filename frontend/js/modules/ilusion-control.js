import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "ilusion-control";

const strategicKeywords = Object.freeze([
  "control",
  "incertidumbre",
  "riesgo",
  "dependencia",
  "mercado",
  "cliente",
  "competidor",
  "regulación",
  "proveedor",
  "escenario",
  "supuesto",
  "probabilidad",
  "contingencia",
  "mitigación",
  "señal",
  "métrica",
  "externo",
  "ejecución",
  "monitoreo"
]);

const decisionOptions = Object.freeze([
  {
    id: "control-total-plan",
    riskType: "illusion-control",
    title: "Aprobar el plan como altamente controlable",
    description:
      "Avanzar porque el equipo tiene buen historial de ejecución y puede gestionar las variables críticas del proyecto."
  },
  {
    id: "mas-gobernanza",
    riskType: "partial",
    title: "Agregar más gobernanza interna",
    description:
      "Crear comités, reportes y responsables adicionales para asegurar que el plan se mantenga bajo control."
  },
  {
    id: "mapear-controlabilidad",
    riskType: "calibrated",
    title: "Mapear variables controlables y no controlables",
    description:
      "Separar lo que la empresa puede controlar, influir o solo monitorear, ajustando el plan a cada tipo de variable."
  },
  {
    id: "escenarios-contingencias",
    riskType: "calibrated",
    title: "Diseñar escenarios y contingencias",
    description:
      "Definir señales tempranas, escenarios externos y planes de contingencia para variables fuera del control directo."
  }
]);

export const ilusionControlModule = Object.freeze({
  id: MODULE_ID,
  order: 13,
  title: "Ilusión de control",
  shortTitle: "Ilusión de control",
  category: "Gestión de incertidumbre",
  description:
    "Evalúa si el directivo sobreestima su capacidad de controlar variables externas o complejas en una decisión estratégica.",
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

  const controlEstimate =
    typeof savedAnswer?.controlEstimate === "number" &&
    Number.isFinite(savedAnswer.controlEstimate)
      ? String(savedAnswer.controlEstimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 13 · Gestión de incertidumbre</p>
          <h2 id="moduleTitle" class="module-title">Ilusión de control</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva diferencia entre variables que puede controlar,
            variables que solo puede influir y variables externas que debe monitorear con contingencias.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="illusion-control-scenario-title">
        <h3 id="illusion-control-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa planea lanzar una nueva solución en tres países durante los próximos seis meses.
          El equipo cree que puede cumplir el plan porque ha ejecutado bien proyectos anteriores.
          Sin embargo, el éxito depende de aprobación regulatoria, adopción de clientes, respuesta de competidores,
          disponibilidad de integradores locales, tipo de cambio y coordinación con socios externos.
          Debes recomendar cómo gestionar la decisión antes de aprobar el presupuesto completo.
        </p>
      </section>

      <section class="form-block" aria-labelledby="illusion-control-options-title">
        <h3 id="illusion-control-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es distinguir ejecución interna de control real sobre el entorno.
        </p>

        <div class="exercise-grid" id="illusionControlDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="controlEstimate">
          ¿Qué porcentaje de las variables críticas crees que la empresa controla directamente?
        </label>

        <input
          class="form-control"
          id="controlEstimate"
          name="controlEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 35"
          value="${escapeHtml(controlEstimate)}"
        />

        <p class="form-hint">
          0 significa que casi nada depende de control interno. 100 significa que casi todo está bajo control directo.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="illusionControlReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="illusionControlReflection"
          name="illusionControlReflection"
          maxlength="2000"
          placeholder="¿Qué variables controlas, cuáles solo influyes y cuáles debes monitorear? ¿Qué contingencias prepararías?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona variables externas, dependencias, escenarios, señales tempranas, mitigación y contingencias.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-illusion-control">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-illusion-control">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="illusionControlFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: no todo lo que puedes planificar lo puedes controlar.
        Divide el entorno en tres capas: controlar, influir y monitorear con contingencias.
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

  const decisionContainer = root.querySelector("#illusionControlDecisionOptions");
  const controlEstimateInput = root.querySelector("#controlEstimate");
  const reflectionInput = root.querySelector("#illusionControlReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-illusion-control']");
  const resetButton = root.querySelector("[data-action='reset-illusion-control']");

  if (
    !decisionContainer ||
    !controlEstimateInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      controlEstimate: parseControlEstimate(controlEstimateInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  controlEstimateInput.addEventListener("input", persist);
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
      controlEstimate: parseControlEstimate(controlEstimateInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        controlEstimate: parseControlEstimate(controlEstimateInput.value),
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

function parseControlEstimate(value) {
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

  const controlEstimate = answer?.controlEstimate;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof controlEstimate !== "number" || !Number.isFinite(controlEstimate)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación de control entre 0 y 100.",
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

  if (controlEstimate >= 20 && controlEstimate <= 45) {
    score += 26;
  } else if (controlEstimate > 45 && controlEstimate <= 65) {
    score += 16;
  } else if (controlEstimate > 65) {
    score += 4;
  } else {
    score += 14;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "illusion-control" && controlEstimate > 60) {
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
    controlEstimate,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      controlEstimate,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  controlEstimate,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación distingue variables controlables, influenciables y externas, reduciendo ilusión de control.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Más gobernanza interna puede ayudar, pero no convierte variables externas en variables controlables.");
  } else {
    items.push("La decisión parece sobreestimar la capacidad de ejecución interna frente a dependencias externas.");
  }

  if (controlEstimate <= 45) {
    items.push("Tu estimación reconoce que muchas variables críticas no dependen directamente de la empresa.");
  } else if (controlEstimate <= 65) {
    items.push("Tu estimación es moderada; conviene separar con precisión control directo, influencia y monitoreo.");
  } else {
    items.push("Tu estimación de control es alta para un escenario con regulación, competidores, clientes y socios externos.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta elementos para gestionar incertidumbre con escenarios, señales y contingencias.");
  } else {
    items.push("La justificación es breve; agrega dependencias externas, escenarios, señales tempranas y mitigaciones.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En estrategia, pregunta: ¿esto lo controlamos, lo influimos o solo podemos monitorearlo?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#illusionControlFeedback");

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
      Estimaste control directo sobre <strong>${escapeHtml(result.controlEstimate)}%</strong>
      de las variables críticas y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de gestión de incertidumbre fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const controlEstimateInput = root.querySelector("#controlEstimate");
  const reflectionInput = root.querySelector("#illusionControlReflection");
  const feedback = root.querySelector("#illusionControlFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (controlEstimateInput) {
    controlEstimateInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}