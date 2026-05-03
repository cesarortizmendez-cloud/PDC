import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-accion";

const strategicKeywords = Object.freeze([
  "acción",
  "inacción",
  "evidencia",
  "riesgo",
  "urgencia",
  "proporcional",
  "cliente",
  "mercado",
  "impacto",
  "métrica",
  "señal",
  "prioridad",
  "experimento",
  "piloto",
  "decisión",
  "costo",
  "beneficio",
  "esperar",
  "validación",
  "intervención"
]);

const decisionOptions = Object.freeze([
  {
    id: "actuar-inmediatamente",
    riskType: "action-bias",
    title: "Actuar inmediatamente",
    description:
      "Lanzar una intervención visible de inmediato para mostrar control, velocidad y capacidad de respuesta ante el problema."
  },
  {
    id: "reunion-crisis",
    riskType: "partial",
    title: "Convocar comité de crisis",
    description:
      "Reunir a líderes clave para demostrar urgencia, ordenar información y decidir una acción rápida."
  },
  {
    id: "diagnostico-proporcional",
    riskType: "calibrated",
    title: "Hacer diagnóstico proporcional",
    description:
      "Medir severidad, frecuencia, impacto y tendencia antes de decidir si corresponde actuar, esperar o intervenir parcialmente."
  },
  {
    id: "experimento-controlado",
    riskType: "calibrated",
    title: "Diseñar experimento controlado",
    description:
      "Probar una intervención pequeña, medir resultados y escalar solo si la evidencia muestra impacto real."
  }
]);

export const sesgoAccionModule = Object.freeze({
  id: MODULE_ID,
  order: 25,
  title: "Sesgo de acción",
  shortTitle: "Sesgo de acción",
  category: "Gestión de urgencia",
  description:
    "Evalúa si el directivo actúa por presión de hacer algo visible, aunque la mejor decisión requiera diagnóstico, espera activa o intervención proporcional.",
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

  const urgencyPressure =
    typeof savedAnswer?.urgencyPressure === "number" &&
    Number.isFinite(savedAnswer.urgencyPressure)
      ? String(savedAnswer.urgencyPressure)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 25 · Gestión de urgencia</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de acción</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva siente presión por actuar rápido
            para mostrar control, aun cuando la situación podría requerir diagnóstico, espera activa
            o una intervención limitada.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="action-bias-scenario-title">
        <h3 id="action-bias-scenario-title">Escenario directivo</h3>
        <p>
          En las últimas dos semanas, una métrica comercial cayó por debajo del objetivo. El directorio pregunta
          qué hará la empresa para corregirlo. Algunas personas del comité proponen lanzar inmediatamente una campaña
          agresiva de descuentos, reasignar presupuesto y exigir nuevas metas semanales. Sin embargo, todavía no está claro
          si la caída responde a estacionalidad, cambios de mix de clientes, retrasos temporales, presión competitiva
          o problemas reales de propuesta de valor. Debes recomendar cómo actuar.
        </p>
      </section>

      <section class="form-block" aria-labelledby="action-bias-options-title">
        <h3 id="action-bias-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es distinguir acción útil de acción impulsada por presión, ansiedad o necesidad de mostrar control.
        </p>

        <div class="exercise-grid" id="actionBiasDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="urgencyPressure">
          ¿Cuánta presión por “hacer algo ya” percibes en el comité?
        </label>

        <input
          class="form-control"
          id="urgencyPressure"
          name="urgencyPressure"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 85"
          value="${escapeHtml(urgencyPressure)}"
        />

        <p class="form-hint">
          0 significa baja presión. 100 significa que la urgencia domina casi toda la conversación.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="actionBiasReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="actionBiasReflection"
          name="actionBiasReflection"
          maxlength="2000"
          placeholder="¿Qué datos revisarías antes de intervenir? ¿Cómo distinguirías acción proporcional de sobrerreacción?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona evidencia, severidad, frecuencia, impacto, tendencia, costo de actuar y costo de esperar.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-action-bias">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-action-bias">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="actionBiasFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: actuar rápido no siempre equivale a decidir bien.
        Una buena respuesta ejecutiva puede ser actuar, esperar activamente o probar en pequeño.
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

  const decisionContainer = root.querySelector("#actionBiasDecisionOptions");
  const urgencyInput = root.querySelector("#urgencyPressure");
  const reflectionInput = root.querySelector("#actionBiasReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-action-bias']");
  const resetButton = root.querySelector("[data-action='reset-action-bias']");

  if (
    !decisionContainer ||
    !urgencyInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      urgencyPressure: parseUrgencyPressure(urgencyInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  urgencyInput.addEventListener("input", persist);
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
      urgencyPressure: parseUrgencyPressure(urgencyInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        urgencyPressure: parseUrgencyPressure(urgencyInput.value),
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

function parseUrgencyPressure(value) {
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

  const urgencyPressure = answer?.urgencyPressure;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof urgencyPressure !== "number" || !Number.isFinite(urgencyPressure)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de presión entre 0 y 100.",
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

  if (urgencyPressure >= 60 && urgencyPressure <= 90) {
    score += 24;
  } else if (urgencyPressure > 90) {
    score += 16;
  } else if (urgencyPressure >= 35) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "action-bias") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && urgencyPressure >= 60) {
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
    urgencyPressure,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      urgencyPressure,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  urgencyPressure,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación resiste la presión de actuar por actuar y propone una respuesta proporcional basada en evidencia.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Convocar comité puede ordenar la urgencia, pero también puede amplificar ansiedad si no se estructura con datos y criterios.");
  } else {
    items.push("La decisión parece impulsada por la necesidad de mostrar acción visible, aumentando el riesgo de sobrerreacción.");
  }

  if (urgencyPressure >= 60) {
    items.push("Detectaste una presión alta por actuar; reconocerla permite separar urgencia real de urgencia psicológica.");
  } else {
    items.push("Podrías estar subestimando cuánto influye la presión externa en la necesidad de hacer algo visible.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para comparar costo de actuar, costo de esperar e impacto esperado.");
  } else {
    items.push("La justificación es breve; agrega evidencia, frecuencia, severidad, impacto, tendencia y experimento controlado.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En crisis ejecutivas, pregunta: ¿esta acción mejora el resultado o solo reduce nuestra ansiedad?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#actionBiasFeedback");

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
      Estimaste una presión de acción de <strong>${escapeHtml(result.urgencyPressure)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de gestión de urgencia fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const urgencyInput = root.querySelector("#urgencyPressure");
  const reflectionInput = root.querySelector("#actionBiasReflection");
  const feedback = root.querySelector("#actionBiasFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (urgencyInput) {
    urgencyInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}