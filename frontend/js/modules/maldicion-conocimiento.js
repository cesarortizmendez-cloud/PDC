import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "maldicion-conocimiento";

const strategicKeywords = Object.freeze([
  "conocimiento",
  "experto",
  "cliente",
  "equipo",
  "usuario",
  "comunicación",
  "lenguaje",
  "supuesto",
  "adopción",
  "claridad",
  "capacitación",
  "stakeholder",
  "entendimiento",
  "brecha",
  "validación",
  "feedback",
  "piloto",
  "proceso",
  "métrica"
]);

const decisionOptions = Object.freeze([
  {
    id: "comunicar-version-experta",
    riskType: "curse-knowledge",
    title: "Comunicar la versión experta",
    description:
      "Presentar la estrategia con el detalle técnico completo porque el equipo debe comprender la lógica profunda de la decisión."
  },
  {
    id: "hacer-presentacion-ejecutiva",
    riskType: "partial",
    title: "Hacer una presentación ejecutiva resumida",
    description:
      "Reducir la explicación a una presentación más breve, manteniendo los conceptos principales usados por el equipo experto."
  },
  {
    id: "testear-comprension",
    riskType: "calibrated",
    title: "Testear comprensión con usuarios reales",
    description:
      "Validar si equipos, clientes o usuarios entienden el mensaje usando lenguaje propio, preguntas y pruebas de comprensión."
  },
  {
    id: "traducir-por-audiencias",
    riskType: "calibrated",
    title: "Traducir el mensaje por audiencia",
    description:
      "Adaptar lenguaje, ejemplos, nivel de detalle y beneficios según cada stakeholder antes de escalar la comunicación."
  }
]);

export const maldicionConocimientoModule = Object.freeze({
  id: MODULE_ID,
  order: 21,
  title: "Maldición del conocimiento",
  shortTitle: "Conocimiento",
  category: "Comunicación ejecutiva",
  description:
    "Evalúa si el directivo asume que otros entienden lo que para él ya es evidente por experiencia o expertise.",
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

  const clarityEstimate =
    typeof savedAnswer?.clarityEstimate === "number" &&
    Number.isFinite(savedAnswer.clarityEstimate)
      ? String(savedAnswer.clarityEstimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 21 · Comunicación ejecutiva</p>
          <h2 id="moduleTitle" class="module-title">Maldición del conocimiento</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva asume que otros comprenden conceptos,
            prioridades o implicancias que para ella ya son obvias por experiencia.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="knowledge-curse-scenario-title">
        <h3 id="knowledge-curse-scenario-title">Escenario directivo</h3>
        <p>
          El comité ha diseñado una nueva estrategia comercial basada en segmentación avanzada,
          automatización de procesos y cambios en la forma de priorizar clientes. Para el equipo directivo,
          la lógica es evidente. Sin embargo, los equipos regionales muestran dudas, los vendedores interpretan
          distinto los nuevos criterios y algunos clientes no entienden por qué cambia el modelo de atención.
          Debes recomendar cómo comunicar e implementar la estrategia.
        </p>
      </section>

      <section class="form-block" aria-labelledby="knowledge-curse-options-title">
        <h3 id="knowledge-curse-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no asumir que claridad para el comité equivale a claridad para equipos, clientes o usuarios.
        </p>

        <div class="exercise-grid" id="knowledgeCurseDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="clarityEstimate">
          ¿Qué porcentaje de los equipos y clientes crees que entenderá la estrategia sin adaptación adicional?
        </label>

        <input
          class="form-control"
          id="clarityEstimate"
          name="clarityEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 45"
          value="${escapeHtml(clarityEstimate)}"
        />

        <p class="form-hint">
          Considera diferencias de contexto, lenguaje, incentivos, experiencia y exposición previa a la estrategia.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="knowledgeCurseReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="knowledgeCurseReflection"
          name="knowledgeCurseReflection"
          maxlength="2000"
          placeholder="¿Qué conceptos podrían no ser obvios para otros? ¿Cómo validarías comprensión antes de escalar?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona audiencias, lenguaje, ejemplos, pruebas de comprensión, feedback, capacitación y métricas de adopción.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-knowledge-curse">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-knowledge-curse">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="knowledgeCurseFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando algo parece obvio, probablemente estás viendo desde tu expertise.
        Antes de escalar, prueba si otros pueden explicarlo con sus propias palabras.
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

  const decisionContainer = root.querySelector("#knowledgeCurseDecisionOptions");
  const clarityInput = root.querySelector("#clarityEstimate");
  const reflectionInput = root.querySelector("#knowledgeCurseReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-knowledge-curse']");
  const resetButton = root.querySelector("[data-action='reset-knowledge-curse']");

  if (
    !decisionContainer ||
    !clarityInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      clarityEstimate: parseClarityEstimate(clarityInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  clarityInput.addEventListener("input", persist);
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
      clarityEstimate: parseClarityEstimate(clarityInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        clarityEstimate: parseClarityEstimate(clarityInput.value),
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

function parseClarityEstimate(value) {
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

  const clarityEstimate = answer?.clarityEstimate;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof clarityEstimate !== "number" || !Number.isFinite(clarityEstimate)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación de comprensión entre 0 y 100.",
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

  if (clarityEstimate >= 25 && clarityEstimate <= 60) {
    score += 26;
  } else if (clarityEstimate > 60 && clarityEstimate <= 80) {
    score += 14;
  } else if (clarityEstimate > 80) {
    score += 4;
  } else {
    score += 16;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "curse-knowledge" && clarityEstimate > 70) {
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
    clarityEstimate,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      clarityEstimate,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  clarityEstimate,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación valida comprensión real y adapta el mensaje según audiencias, reduciendo la maldición del conocimiento.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Resumir ayuda, pero puede seguir usando lenguaje experto si no se prueba comprensión con usuarios reales.");
  } else {
    items.push("La decisión parece asumir que otros entenderán lo que para el comité ya es evidente.");
  }

  if (clarityEstimate <= 60) {
    items.push("Tu estimación reconoce que la claridad del equipo experto no garantiza comprensión en otras audiencias.");
  } else if (clarityEstimate <= 80) {
    items.push("Tu estimación es alta; conviene validar si distintos segmentos realmente entienden la estrategia.");
  } else {
    items.push("Tu estimación sugiere posible maldición del conocimiento: podrías estar sobreestimando comprensión externa.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta mecanismos para adaptar lenguaje, recoger feedback y medir adopción.");
  } else {
    items.push("La justificación es breve; agrega audiencias, lenguaje simple, pruebas de comprensión, capacitación y métricas.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("Antes de escalar una comunicación estratégica, pide a usuarios reales explicar qué entendieron y qué harían distinto.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#knowledgeCurseFeedback");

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
      Estimaste que <strong>${escapeHtml(result.clarityEstimate)}%</strong>
      de equipos y clientes entenderá sin adaptación adicional, y elegiste:
      <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de comunicación ejecutiva fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const clarityInput = root.querySelector("#clarityEstimate");
  const reflectionInput = root.querySelector("#knowledgeCurseReflection");
  const feedback = root.querySelector("#knowledgeCurseFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (clarityInput) {
    clarityInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}