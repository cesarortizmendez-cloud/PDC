import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "falacia-costo-hundido";

const strategicKeywords = Object.freeze([
  "costo hundido",
  "evidencia",
  "futuro",
  "retorno",
  "riesgo",
  "cliente",
  "mercado",
  "alternativa",
  "oportunidad",
  "cancelar",
  "pausar",
  "rediseñar",
  "métrica",
  "supuesto",
  "aprendizaje",
  "presupuesto",
  "criterio"
]);

const decisionOptions = Object.freeze([
  {
    id: "seguir-igual",
    riskType: "sunk-cost",
    title: "Seguir financiando igual",
    description:
      "Mantener el proyecto completo porque ya se invirtió mucho dinero, tiempo del equipo y capital político interno."
  },
  {
    id: "cancelar-inmediato",
    riskType: "overcorrected",
    title: "Cancelar de inmediato",
    description:
      "Cerrar el proyecto sin revisar opciones intermedias porque los resultados actuales son decepcionantes."
  },
  {
    id: "revision-por-criterios",
    riskType: "calibrated",
    title: "Revisar con criterios futuros",
    description:
      "Evaluar el proyecto solo por retorno esperado futuro, evidencia actual, costo de oportunidad y opciones alternativas."
  },
  {
    id: "piloto-redisenado",
    riskType: "calibrated",
    title: "Rediseñar como piloto acotado",
    description:
      "Reducir alcance, definir métricas duras y liberar más presupuesto solo si se cumplen hitos verificables."
  }
]);

export const falaciaCostoHundidoModule = Object.freeze({
  id: MODULE_ID,
  order: 4,
  title: "Falacia del costo hundido",
  shortTitle: "Costo hundido",
  category: "Asignación de recursos",
  description:
    "Evalúa si una decisión se mantiene por inversiones pasadas en vez de por evidencia futura y costo de oportunidad.",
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

  const futureValue =
    typeof savedAnswer?.futureValue === "number" && Number.isFinite(savedAnswer.futureValue)
      ? String(savedAnswer.futureValue)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 04 · Asignación de recursos</p>
          <h2 id="moduleTitle" class="module-title">Falacia del costo hundido</h2>
          <p class="module-description">
            Este ejercicio evalúa si una decisión ejecutiva se sostiene por lo ya invertido,
            o si se revisa con base en evidencia futura, retorno esperado y costo de oportunidad.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="sunk-cost-scenario-title">
        <h3 id="sunk-cost-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa lleva 14 meses desarrollando una plataforma interna de analítica avanzada.
          Ya se invirtieron USD 850.000, tres áreas están involucradas y el proyecto fue anunciado
          como prioridad estratégica. Sin embargo, la adopción piloto es baja, varios usuarios prefieren
          herramientas existentes, el costo de mantenimiento está subiendo y una solución externa podría cubrir
          el 70% de las necesidades en menos tiempo. El comité debe decidir si sigue financiando el proyecto.
        </p>
      </section>

      <section class="form-block" aria-labelledby="sunk-cost-options-title">
        <h3 id="sunk-cost-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es separar lo ya invertido de la decisión racional sobre recursos futuros.
        </p>

        <div class="exercise-grid" id="sunkCostDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="futureValueEstimate">
          ¿Qué probabilidad estimas de que el proyecto genere valor neto positivo desde hoy?
        </label>

        <input
          class="form-control"
          id="futureValueEstimate"
          name="futureValueEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 45"
          value="${escapeHtml(futureValue)}"
        />

        <p class="form-hint">
          Evalúa solo desde hoy hacia adelante. No incluyas el dinero ya gastado como razón para continuar.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="sunkCostReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="sunkCostReflection"
          name="sunkCostReflection"
          maxlength="2000"
          placeholder="¿Qué criterios usarías para continuar, pausar, rediseñar o cancelar? ¿Qué costo de oportunidad estás considerando?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona retorno futuro, alternativas, métricas de avance y costo de oportunidad.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-sunk-cost">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-sunk-cost">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="sunkCostFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: el dinero, tiempo o reputación ya invertidos no deben justificar más inversión.
        La pregunta correcta es: desde hoy, ¿cuál alternativa crea más valor futuro con menor riesgo?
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

  const decisionContainer = root.querySelector("#sunkCostDecisionOptions");
  const futureValueInput = root.querySelector("#futureValueEstimate");
  const reflectionInput = root.querySelector("#sunkCostReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-sunk-cost']");
  const resetButton = root.querySelector("[data-action='reset-sunk-cost']");

  if (!decisionContainer || !futureValueInput || !reflectionInput || !evaluateButton || !resetButton) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      futureValue: parseFutureValue(futureValueInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  futureValueInput.addEventListener("input", persist);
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
      futureValue: parseFutureValue(futureValueInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        futureValue: parseFutureValue(futureValueInput.value),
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

function parseFutureValue(value) {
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

  const futureValue = answer?.futureValue;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof futureValue !== "number" || !Number.isFinite(futureValue)) {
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
    score += 42;
  } else if (selectedDecision.riskType === "overcorrected") {
    score += 18;
  } else {
    score += 6;
  }

  if (futureValue >= 35 && futureValue <= 60) {
    score += 22;
  } else if (futureValue > 60 && selectedDecision.riskType === "sunk-cost") {
    score -= 8;
  } else if (futureValue < 25 && selectedDecision.riskType === "calibrated") {
    score += 14;
  } else {
    score += 10;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "sunk-cost") {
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
    futureValue,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      futureValue,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  futureValue,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación separa la inversión pasada de la decisión futura, lo que reduce el riesgo de costo hundido.");
  } else if (selectedDecision.riskType === "sunk-cost") {
    items.push("La decisión parece proteger inversión pasada o capital político, más que maximizar valor futuro.");
  } else {
    items.push("Cancelar puede ser correcto, pero conviene revisar alternativas intermedias antes de descartar aprendizaje acumulado.");
  }

  if (futureValue > 70) {
    items.push("Tu estimación de valor futuro es alta para un proyecto con baja adopción y alternativas externas; revisa supuestos.");
  } else if (futureValue >= 35 && futureValue <= 60) {
    items.push("Tu probabilidad estimada reconoce incertidumbre y evita una lectura excesivamente optimista.");
  } else {
    items.push("Tu estimación es prudente; conecta esa prudencia con métricas de avance y costo de oportunidad.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación permite auditar criterios y reduce decisiones impulsadas por reputación o historia del proyecto.");
  } else {
    items.push("La justificación es breve; agrega criterios de continuidad, hitos, alternativas y costo de oportunidad.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En comité, formula la pregunta así: si este proyecto empezara hoy desde cero, ¿lo financiaríamos igual?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#sunkCostFeedback");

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
      Estimaste una probabilidad de valor futuro de <strong>${escapeHtml(result.futureValue)}%</strong>
      y recomendaste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de disciplina ante costo hundido fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const futureValueInput = root.querySelector("#futureValueEstimate");
  const reflectionInput = root.querySelector("#sunkCostReflection");
  const feedback = root.querySelector("#sunkCostFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (futureValueInput) {
    futureValueInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}