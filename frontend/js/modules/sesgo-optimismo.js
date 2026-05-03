import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-optimismo";

const strategicKeywords = Object.freeze([
  "optimismo",
  "riesgo",
  "escenario",
  "probabilidad",
  "supuesto",
  "contingencia",
  "plazo",
  "presupuesto",
  "adopción",
  "cliente",
  "mercado",
  "competidor",
  "métrica",
  "validación",
  "sensibilidad",
  "desviación",
  "buffer",
  "premortem",
  "histórico"
]);

const decisionOptions = Object.freeze([
  {
    id: "aprobar-plan-optimista",
    riskType: "optimism",
    title: "Aprobar el plan optimista",
    description:
      "Avanzar con el escenario más ambicioso porque el equipo está motivado, el mercado parece atractivo y hay presión por crecer."
  },
  {
    id: "agregar-buffer-menor",
    riskType: "partial",
    title: "Agregar un pequeño buffer",
    description:
      "Mantener el plan principal, pero sumar algo de margen en presupuesto y plazo para cubrir desviaciones menores."
  },
  {
    id: "usar-escenarios",
    riskType: "calibrated",
    title: "Trabajar con escenarios base, negativo y positivo",
    description:
      "Aprobar con rangos de resultado, gatillos de revisión, supuestos explícitos y métricas para ajustar el plan."
  },
  {
    id: "premortem-validacion",
    riskType: "calibrated",
    title: "Realizar premortem y validación por etapas",
    description:
      "Imaginar que el plan falló, identificar causas probables y liberar recursos por hitos verificables."
  }
]);

export const sesgoOptimismoModule = Object.freeze({
  id: MODULE_ID,
  order: 14,
  title: "Sesgo de optimismo",
  shortTitle: "Optimismo",
  category: "Planificación estratégica",
  description:
    "Evalúa si el directivo sobreestima resultados favorables y subestima plazos, costos, fricciones o escenarios negativos.",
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

  const successProbability =
    typeof savedAnswer?.successProbability === "number" &&
    Number.isFinite(savedAnswer.successProbability)
      ? String(savedAnswer.successProbability)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 14 · Planificación estratégica</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de optimismo</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva sobreestima el escenario favorable
            y subestima costos, plazos, fricciones internas o respuestas del entorno.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="optimism-scenario-title">
        <h3 id="optimism-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa planea lanzar una nueva línea de servicios en cuatro meses. El equipo estima
          que alcanzará el punto de equilibrio en el primer semestre, con adopción rápida de clientes
          actuales y bajo costo comercial. Sin embargo, proyectos similares anteriores tardaron entre
          ocho y doce meses en estabilizarse, tuvieron sobrecostos de implementación y enfrentaron más
          resistencia comercial de la esperada. El comité debe aprobar presupuesto, plazo y forma de ejecución.
        </p>
      </section>

      <section class="form-block" aria-labelledby="optimism-options-title">
        <h3 id="optimism-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es transformar entusiasmo en supuestos verificables, escenarios y mecanismos de ajuste.
        </p>

        <div class="exercise-grid" id="optimismDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="successProbability">
          ¿Qué probabilidad estimas de cumplir el plan optimista original?
        </label>

        <input
          class="form-control"
          id="successProbability"
          name="successProbability"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 45"
          value="${escapeHtml(successProbability)}"
        />

        <p class="form-hint">
          Considera el historial de proyectos similares, posibles sobrecostos, adopción real y fricciones comerciales.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="optimismReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="optimismReflection"
          name="optimismReflection"
          maxlength="2000"
          placeholder="¿Qué supuestos podrían fallar? ¿Qué escenario negativo prepararías? ¿Qué buffers o hitos usarías?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona histórico, escenarios, plazos, presupuesto, contingencias, métricas y premortem.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-optimism">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-optimism">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="optimismFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: no elimines el optimismo; conviértelo en escenarios,
        supuestos explícitos, buffers, señales tempranas y criterios de ajuste.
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

  const decisionContainer = root.querySelector("#optimismDecisionOptions");
  const successProbabilityInput = root.querySelector("#successProbability");
  const reflectionInput = root.querySelector("#optimismReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-optimism']");
  const resetButton = root.querySelector("[data-action='reset-optimism']");

  if (
    !decisionContainer ||
    !successProbabilityInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      successProbability: parseSuccessProbability(successProbabilityInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  successProbabilityInput.addEventListener("input", persist);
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
      successProbability: parseSuccessProbability(successProbabilityInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        successProbability: parseSuccessProbability(successProbabilityInput.value),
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

function parseSuccessProbability(value) {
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

  const successProbability = answer?.successProbability;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof successProbability !== "number" || !Number.isFinite(successProbability)) {
    return {
      score: 0,
      error: "Debes ingresar una probabilidad entre 0 y 100.",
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
    score += 20;
  } else {
    score += 6;
  }

  if (successProbability >= 30 && successProbability <= 55) {
    score += 26;
  } else if (successProbability > 55 && successProbability <= 70) {
    score += 14;
  } else if (successProbability > 70) {
    score += 4;
  } else {
    score += 14;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "optimism" && successProbability > 70) {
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
    successProbability,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      successProbability,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  successProbability,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación transforma el optimismo inicial en escenarios, supuestos y aprendizaje por etapas.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Agregar buffer ayuda, pero puede ser insuficiente si no revisas supuestos, histórico y escenarios.");
  } else {
    items.push("La decisión parece apoyarse demasiado en el escenario favorable, aumentando el riesgo de sesgo de optimismo.");
  }

  if (successProbability <= 55) {
    items.push("Tu probabilidad reconoce que el plan original enfrenta incertidumbre relevante y posibles desviaciones.");
  } else if (successProbability <= 70) {
    items.push("Tu probabilidad es moderadamente alta; exige evidencia clara de por qué este proyecto superaría el histórico.");
  } else {
    items.push("Tu probabilidad es alta para un plan que contradice experiencias previas de plazo, adopción y costo.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta mecanismos para auditar supuestos, escenarios, buffers y señales tempranas.");
  } else {
    items.push("La justificación es breve; agrega histórico, premortem, escenario negativo, presupuesto, plazo y métricas.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En planificación ejecutiva, pregunta: ¿qué tendría que salir mal para que este plan deje de ser realista?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#optimismFeedback");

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
      Estimaste una probabilidad de cumplir el plan optimista de <strong>${escapeHtml(result.successProbability)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de planificación realista fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const successProbabilityInput = root.querySelector("#successProbability");
  const reflectionInput = root.querySelector("#optimismReflection");
  const feedback = root.querySelector("#optimismFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (successProbabilityInput) {
    successProbabilityInput.value = "";
  }

  if (reflectionInput) {
  reflectionInput.value = "";
}

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}