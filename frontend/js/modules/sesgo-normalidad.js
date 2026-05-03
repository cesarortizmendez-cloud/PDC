import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-normalidad";

const strategicKeywords = Object.freeze([
  "normalidad",
  "crisis",
  "cambio",
  "disrupción",
  "riesgo",
  "señal",
  "mercado",
  "cliente",
  "competidor",
  "escenario",
  "contingencia",
  "resiliencia",
  "preparación",
  "probabilidad",
  "impacto",
  "monitoreo",
  "alerta",
  "supuesto",
  "tendencia"
]);

const decisionOptions = Object.freeze([
  {
    id: "mantener-plan-actual",
    riskType: "normalcy",
    title: "Mantener el plan actual",
    description:
      "Continuar con la estrategia vigente porque la empresa ha superado ciclos difíciles antes y probablemente la situación se estabilice."
  },
  {
    id: "monitorear-sin-cambios",
    riskType: "partial",
    title: "Monitorear sin hacer cambios",
    description:
      "Seguir observando señales del entorno, pero sin modificar presupuesto, prioridades ni planes de contingencia todavía."
  },
  {
    id: "activar-escenarios-contingencia",
    riskType: "calibrated",
    title: "Activar escenarios de contingencia",
    description:
      "Diseñar escenarios base, adverso y extremo, con señales tempranas, responsables y decisiones predefinidas."
  },
  {
    id: "preparar-resiliencia-operativa",
    riskType: "calibrated",
    title: "Preparar resiliencia operativa",
    description:
      "Revisar liquidez, proveedores críticos, capacidad operativa, clientes vulnerables y alternativas de continuidad."
  }
]);

export const sesgoNormalidadModule = Object.freeze({
  id: MODULE_ID,
  order: 29,
  title: "Sesgo de normalidad",
  shortTitle: "Normalidad",
  category: "Gestión de crisis",
  description:
    "Evalúa si el directivo subestima señales de disrupción porque espera que el entorno continúe funcionando como de costumbre.",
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

  const disruptionRisk =
    typeof savedAnswer?.disruptionRisk === "number" &&
    Number.isFinite(savedAnswer.disruptionRisk)
      ? String(savedAnswer.disruptionRisk)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 29 · Gestión de crisis</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de normalidad</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva minimiza señales de disrupción
            porque asume que el negocio, el mercado o la operación seguirán funcionando como siempre.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="normalcy-scenario-title">
        <h3 id="normalcy-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa observa señales tempranas de disrupción: clientes grandes están retrasando decisiones,
          proveedores críticos reportan problemas de capacidad, un competidor está recortando precios y algunos
          indicadores macro muestran deterioro. Parte del comité cree que no conviene sobrerreaccionar porque
          “estas señales aparecen todos los años” y el negocio siempre se normaliza. Debes recomendar cómo preparar
          a la organización sin caer en alarma excesiva ni complacencia.
        </p>
      </section>

      <section class="form-block" aria-labelledby="normalcy-options-title">
        <h3 id="normalcy-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no asumir continuidad automática cuando aparecen señales que podrían cambiar el entorno.
        </p>

        <div class="exercise-grid" id="normalcyDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="disruptionRisk">
          ¿Qué nivel de riesgo de disrupción real percibes en esta situación?
        </label>

        <input
          class="form-control"
          id="disruptionRisk"
          name="disruptionRisk"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 70"
          value="${escapeHtml(disruptionRisk)}"
        />

        <p class="form-hint">
          0 significa riesgo mínimo. 100 significa riesgo alto de cambio estructural o crisis relevante.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="normalcyReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="normalcyReflection"
          name="normalcyReflection"
          maxlength="2000"
          placeholder="¿Qué señales tempranas revisarías? ¿Qué contingencias prepararías antes de que el entorno cambie más?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona escenarios, señales tempranas, proveedores críticos, liquidez, clientes vulnerables y planes de contingencia.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-normalcy">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-normalcy">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="normalcyFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: preparar escenarios no significa asumir catástrofe.
        Significa comprar tiempo decisional antes de que la crisis obligue a actuar tarde.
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

  const decisionContainer = root.querySelector("#normalcyDecisionOptions");
  const disruptionInput = root.querySelector("#disruptionRisk");
  const reflectionInput = root.querySelector("#normalcyReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-normalcy']");
  const resetButton = root.querySelector("[data-action='reset-normalcy']");

  if (
    !decisionContainer ||
    !disruptionInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      disruptionRisk: parseDisruptionRisk(disruptionInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  disruptionInput.addEventListener("input", persist);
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
      disruptionRisk: parseDisruptionRisk(disruptionInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        disruptionRisk: parseDisruptionRisk(disruptionInput.value),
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

function parseDisruptionRisk(value) {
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

  const disruptionRisk = answer?.disruptionRisk;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof disruptionRisk !== "number" || !Number.isFinite(disruptionRisk)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de riesgo entre 0 y 100.",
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

  if (disruptionRisk >= 55 && disruptionRisk <= 90) {
    score += 24;
  } else if (disruptionRisk > 90) {
    score += 16;
  } else if (disruptionRisk >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "normalcy") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && disruptionRisk >= 55) {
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
    disruptionRisk,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      disruptionRisk,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  disruptionRisk,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación reconoce señales de disrupción sin caer en pánico, preparando escenarios y contingencias.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Monitorear ayuda, pero puede ser insuficiente si no defines umbrales, responsables y acciones preacordadas.");
  } else {
    items.push("La decisión parece asumir continuidad del entorno, aumentando el riesgo de sesgo de normalidad.");
  }

  if (disruptionRisk >= 55) {
    items.push("Detectaste un riesgo relevante de disrupción; eso permite preparar respuestas antes de que la presión aumente.");
  } else {
    items.push("Podrías estar subestimando señales tempranas porque el negocio ha resistido ciclos anteriores.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para preparar resiliencia, señales tempranas y planes de contingencia.");
  } else {
    items.push("La justificación es breve; agrega escenarios, liquidez, proveedores críticos, clientes vulnerables y señales de alerta.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En gestión de crisis, pregunta: ¿qué haríamos hoy si aceptáramos que el entorno puede no volver a la normalidad?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#normalcyFeedback");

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
      Estimaste un riesgo de disrupción de <strong>${escapeHtml(result.disruptionRisk)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de preparación ante crisis fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const disruptionInput = root.querySelector("#disruptionRisk");
  const reflectionInput = root.querySelector("#normalcyReflection");
  const feedback = root.querySelector("#normalcyFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (disruptionInput) {
    disruptionInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}