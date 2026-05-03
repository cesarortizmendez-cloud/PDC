import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-omision";

const strategicKeywords = Object.freeze([
  "omisión",
  "inacción",
  "acción",
  "riesgo",
  "costo",
  "beneficio",
  "cliente",
  "mercado",
  "competidor",
  "oportunidad",
  "responsabilidad",
  "impacto",
  "evidencia",
  "escenario",
  "probabilidad",
  "decisión",
  "deterioro",
  "alternativa",
  "criterio",
  "contingencia"
]);

const decisionOptions = Object.freeze([
  {
    id: "no-actuar-por-riesgo",
    riskType: "omission",
    title: "No actuar para evitar riesgo visible",
    description:
      "Mantener la situación actual porque intervenir podría generar errores, críticas internas o responsabilidad directa."
  },
  {
    id: "postergar-decision",
    riskType: "partial",
    title: "Postergar la decisión",
    description:
      "Esperar más información antes de decidir, evitando comprometer recursos o asumir una intervención todavía incierta."
  },
  {
    id: "comparar-accion-inaccion",
    riskType: "calibrated",
    title: "Comparar acción versus inacción",
    description:
      "Evaluar explícitamente el costo, riesgo e impacto esperado tanto de actuar como de no actuar."
  },
  {
    id: "intervencion-gradual",
    riskType: "calibrated",
    title: "Diseñar intervención gradual",
    description:
      "Actuar en una escala limitada, medir efectos, reducir exposición y ajustar según evidencia."
  }
]);

export const sesgoOmisionModule = Object.freeze({
  id: MODULE_ID,
  order: 30,
  title: "Sesgo de omisión",
  shortTitle: "Omisión",
  category: "Responsabilidad decisional",
  description:
    "Evalúa si el directivo prefiere no actuar para evitar responsabilidad visible, aunque la inacción también genere riesgos o pérdidas.",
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

  const omissionRisk =
    typeof savedAnswer?.omissionRisk === "number" &&
    Number.isFinite(savedAnswer.omissionRisk)
      ? String(savedAnswer.omissionRisk)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 30 · Responsabilidad decisional</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de omisión</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva evita actuar porque el daño de una acción
            parece más atribuible que el daño producido por no hacer nada.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="omission-scenario-title">
        <h3 id="omission-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa detecta que un producto clave está perdiendo competitividad. Los clientes todavía no abandonan
          masivamente, pero el uso cae lentamente, los competidores incorporan mejores funcionalidades y el equipo de producto
          advierte que esperar seis meses podría aumentar el costo de recuperación. Una intervención ahora requeriría reasignar
          presupuesto, cambiar prioridades y asumir riesgo de ejecución. Parte del comité prefiere no tocar el producto todavía
          para evitar errores visibles.
        </p>
      </section>

      <section class="form-block" aria-labelledby="omission-options-title">
        <h3 id="omission-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es evaluar la inacción como una decisión con costos, riesgos y responsables, no como una opción neutra.
        </p>

        <div class="exercise-grid" id="omissionDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="omissionRisk">
          ¿Qué riesgo ves de que el comité esté prefiriendo no actuar para evitar responsabilidad visible?
        </label>

        <input
          class="form-control"
          id="omissionRisk"
          name="omissionRisk"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 75"
          value="${escapeHtml(omissionRisk)}"
        />

        <p class="form-hint">
          0 significa bajo riesgo de omisión. 100 significa que la inacción parece dominar por miedo a la responsabilidad.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="omissionReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="omissionReflection"
          name="omissionReflection"
          maxlength="2000"
          placeholder="¿Cómo compararías el costo de actuar versus el costo de no actuar? ¿Qué intervención gradual reduciría riesgo?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona costo de inacción, deterioro competitivo, responsabilidad, escenarios, intervención gradual y métricas.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-omission">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-omission">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="omissionFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: no actuar también es decidir. Evalúa siempre el daño potencial de la acción
        y el daño potencial de la inacción con el mismo rigor.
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

  const decisionContainer = root.querySelector("#omissionDecisionOptions");
  const omissionInput = root.querySelector("#omissionRisk");
  const reflectionInput = root.querySelector("#omissionReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-omission']");
  const resetButton = root.querySelector("[data-action='reset-omission']");

  if (
    !decisionContainer ||
    !omissionInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      omissionRisk: parseOmissionRisk(omissionInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  omissionInput.addEventListener("input", persist);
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
      omissionRisk: parseOmissionRisk(omissionInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        omissionRisk: parseOmissionRisk(omissionInput.value),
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

function parseOmissionRisk(value) {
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

  const omissionRisk = answer?.omissionRisk;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof omissionRisk !== "number" || !Number.isFinite(omissionRisk)) {
    return {
      score: 0,
      error: "Debes ingresar un riesgo de omisión entre 0 y 100.",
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

  if (omissionRisk >= 55 && omissionRisk <= 90) {
    score += 24;
  } else if (omissionRisk > 90) {
    score += 16;
  } else if (omissionRisk >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "omission") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && omissionRisk >= 55) {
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
    omissionRisk,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      omissionRisk,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  omissionRisk,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación trata la inacción como una decisión con costos y riesgos, reduciendo el sesgo de omisión.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Postergar puede ser prudente si se define qué información falta, pero puede ocultar deterioro si no hay umbrales claros.");
  } else {
    items.push("La decisión parece preferir no actuar para evitar responsabilidad visible, aumentando el riesgo de omisión.");
  }

  if (omissionRisk >= 55) {
    items.push("Detectaste que la inacción puede estar siendo elegida por comodidad o miedo a responsabilidad directa.");
  } else {
    items.push("Podrías estar subestimando cuánto la inacción se percibe como más segura solo porque sus daños son menos atribuibles.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para comparar acción, inacción, escenarios y respuesta gradual.");
  } else {
    items.push("La justificación es breve; agrega costo de inacción, deterioro competitivo, impacto cliente, escenarios y métricas.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En comités, pregunta: si no hacemos nada y el problema empeora, ¿también asumimos esa decisión como nuestra?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#omissionFeedback");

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
      Estimaste un riesgo de omisión de <strong>${escapeHtml(result.omissionRisk)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de responsabilidad decisional fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const omissionInput = root.querySelector("#omissionRisk");
  const reflectionInput = root.querySelector("#omissionReflection");
  const feedback = root.querySelector("#omissionFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (omissionInput) {
    omissionInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}