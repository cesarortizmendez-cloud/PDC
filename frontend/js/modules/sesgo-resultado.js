import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-resultado";

const strategicKeywords = Object.freeze([
  "resultado",
  "proceso",
  "decisión",
  "evidencia",
  "riesgo",
  "probabilidad",
  "incertidumbre",
  "supuesto",
  "criterio",
  "aprendizaje",
  "azar",
  "métrica",
  "trazabilidad",
  "alternativa",
  "calidad",
  "evaluación",
  "postmortem",
  "información",
  "contexto"
]);

const decisionOptions = Object.freeze([
  {
    id: "premiar-por-exito",
    riskType: "outcome-bias",
    title: "Premiar porque el resultado fue exitoso",
    description:
      "Concluir que la decisión fue buena porque la iniciativa superó las metas, aunque el proceso haya sido poco riguroso."
  },
  {
    id: "castigar-por-fracaso",
    riskType: "outcome-bias",
    title: "Castigar porque el resultado fue malo",
    description:
      "Concluir que la decisión fue deficiente porque el resultado no cumplió expectativas, aunque el proceso haya sido razonable."
  },
  {
    id: "evaluar-proceso-y-resultado",
    riskType: "calibrated",
    title: "Evaluar proceso y resultado por separado",
    description:
      "Distinguir calidad del proceso decisional, calidad de ejecución, condiciones externas y resultado final."
  },
  {
    id: "crear-matriz-aprendizaje",
    riskType: "calibrated",
    title: "Crear matriz de aprendizaje",
    description:
      "Clasificar decisiones según buen/mal proceso y buen/mal resultado para aprender sin confundir acierto con suerte."
  }
]);

export const sesgoResultadoModule = Object.freeze({
  id: MODULE_ID,
  order: 26,
  title: "Sesgo de resultado",
  shortTitle: "Resultado",
  category: "Evaluación de decisiones",
  description:
    "Evalúa si el directivo juzga la calidad de una decisión solo por su resultado final, ignorando proceso, incertidumbre y azar.",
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

  const outcomeInfluence =
    typeof savedAnswer?.outcomeInfluence === "number" &&
    Number.isFinite(savedAnswer.outcomeInfluence)
      ? String(savedAnswer.outcomeInfluence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 26 · Evaluación de decisiones</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de resultado</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva juzga una decisión únicamente por el resultado final,
            o si distingue proceso, evidencia, incertidumbre, ejecución y factores externos.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="outcome-bias-scenario-title">
        <h3 id="outcome-bias-scenario-title">Escenario directivo</h3>
        <p>
          Hace seis meses, el comité aprobó una campaña comercial agresiva. La decisión se tomó con poca evidencia,
          sin pruebas previas y con supuestos optimistas sobre adopción. Aun así, el resultado fue excelente porque
          un competidor tuvo problemas de servicio y varios clientes migraron inesperadamente. Ahora algunas personas
          quieren usar este caso como ejemplo de “gran decisión estratégica”. Debes liderar la evaluación.
        </p>
      </section>

      <section class="form-block" aria-labelledby="outcome-bias-options-title">
        <h3 id="outcome-bias-options-title" class="form-label">
          Selecciona tu enfoque de evaluación
        </h3>

        <p class="form-hint">
          La clave es no confundir buen resultado con buen proceso decisional.
        </p>

        <div class="exercise-grid" id="outcomeBiasDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="outcomeInfluence">
          ¿Cuánto crees que el resultado final está influyendo en la evaluación del comité?
        </label>

        <input
          class="form-control"
          id="outcomeInfluence"
          name="outcomeInfluence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 85"
          value="${escapeHtml(outcomeInfluence)}"
        />

        <p class="form-hint">
          0 significa que casi no influye. 100 significa que el resultado domina completamente la evaluación.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="outcomeBiasReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="outcomeBiasReflection"
          name="outcomeBiasReflection"
          maxlength="2000"
          placeholder="¿Cómo separarías calidad del proceso, resultado, azar y condiciones externas?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona proceso, evidencia, supuestos, incertidumbre, azar, ejecución, métricas y aprendizaje.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-outcome-bias">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-outcome-bias">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="outcomeBiasFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: evalúa decisiones en dos dimensiones separadas:
        calidad del proceso y calidad del resultado. Eso permite aprender incluso cuando hubo suerte o mala fortuna.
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

  const decisionContainer = root.querySelector("#outcomeBiasDecisionOptions");
  const outcomeInput = root.querySelector("#outcomeInfluence");
  const reflectionInput = root.querySelector("#outcomeBiasReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-outcome-bias']");
  const resetButton = root.querySelector("[data-action='reset-outcome-bias']");

  if (
    !decisionContainer ||
    !outcomeInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      outcomeInfluence: parseOutcomeInfluence(outcomeInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  outcomeInput.addEventListener("input", persist);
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
      outcomeInfluence: parseOutcomeInfluence(outcomeInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        outcomeInfluence: parseOutcomeInfluence(outcomeInput.value),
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

function parseOutcomeInfluence(value) {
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

  const outcomeInfluence = answer?.outcomeInfluence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar un enfoque de evaluación antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof outcomeInfluence !== "number" || !Number.isFinite(outcomeInfluence)) {
    return {
      score: 0,
      error: "Debes ingresar una influencia del resultado entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedDecision = decisionOptions.find(option => option.id === selectedDecisionId);

  if (!selectedDecision) {
    return {
      score: 0,
      error: "El enfoque seleccionado no es válido.",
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

  if (outcomeInfluence >= 60 && outcomeInfluence <= 90) {
    score += 24;
  } else if (outcomeInfluence > 90) {
    score += 16;
  } else if (outcomeInfluence >= 35) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "outcome-bias") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && outcomeInfluence >= 60) {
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
    outcomeInfluence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      outcomeInfluence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  outcomeInfluence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu enfoque separa calidad del proceso y calidad del resultado, reduciendo el sesgo de resultado.");
  } else {
    items.push("El enfoque parece juzgar la decisión principalmente por el resultado final, no por la calidad del proceso.");
  }

  if (outcomeInfluence >= 60) {
    items.push("Detectaste que el resultado final pesa mucho en la evaluación; reconocerlo permite analizar con más justicia.");
  } else {
    items.push("Podrías estar subestimando cuánto un buen o mal resultado distorsiona la evaluación posterior.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para distinguir evidencia, incertidumbre, ejecución, azar y aprendizaje.");
  } else {
    items.push("La justificación es breve; agrega proceso, supuestos, evidencia, probabilidades, azar y trazabilidad.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En evaluación ejecutiva, pregunta: ¿habríamos considerado buena esta decisión si el resultado hubiese sido distinto?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#outcomeBiasFeedback");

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
      Estimaste que el resultado final influye <strong>${escapeHtml(result.outcomeInfluence)}%</strong>
      en el comité y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de evaluación decisional fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const outcomeInput = root.querySelector("#outcomeInfluence");
  const reflectionInput = root.querySelector("#outcomeBiasReflection");
  const feedback = root.querySelector("#outcomeBiasFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (outcomeInput) {
    outcomeInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}