import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-proyeccion";

const strategicKeywords = Object.freeze([
  "proyección",
  "cliente",
  "mercado",
  "equipo",
  "stakeholder",
  "preferencia",
  "supuesto",
  "evidencia",
  "segmento",
  "entrevista",
  "encuesta",
  "datos",
  "validación",
  "muestra",
  "perspectiva",
  "necesidad",
  "comportamiento",
  "decisión",
  "usuario"
]);

const decisionOptions = Object.freeze([
  {
    id: "asumir-misma-preferencia",
    riskType: "projection",
    title: "Asumir que otros valoran lo mismo",
    description:
      "Avanzar porque la propuesta parece claramente valiosa desde la mirada del comité y debería ser igual de atractiva para clientes."
  },
  {
    id: "validar-con-clientes-cercanos",
    riskType: "partial",
    title: "Validar con clientes cercanos",
    description:
      "Preguntar a clientes conocidos y confiables si la propuesta les parece tan valiosa como al equipo directivo."
  },
  {
    id: "investigar-preferencias-reales",
    riskType: "calibrated",
    title: "Investigar preferencias reales",
    description:
      "Levantar evidencia directa sobre necesidades, prioridades, fricciones y disposición a pagar de distintos segmentos."
  },
  {
    id: "testear-comportamiento-observable",
    riskType: "calibrated",
    title: "Testear comportamiento observable",
    description:
      "Validar la hipótesis con pruebas de uso, pilotos, experimentos o señales reales de adopción, no solo opiniones declaradas."
  }
]);

export const sesgoProyeccionModule = Object.freeze({
  id: MODULE_ID,
  order: 28,
  title: "Sesgo de proyección",
  shortTitle: "Proyección",
  category: "Comprensión del cliente",
  description:
    "Evalúa si el directivo asume que clientes, equipos o mercado comparten sus preferencias, prioridades o forma de interpretar valor.",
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

  const projectionRisk =
    typeof savedAnswer?.projectionRisk === "number" &&
    Number.isFinite(savedAnswer.projectionRisk)
      ? String(savedAnswer.projectionRisk)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 28 · Comprensión del cliente</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de proyección</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva proyecta sus propias preferencias
            sobre clientes, usuarios o equipos, asumiendo que otros valoran lo mismo que ella.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="projection-scenario-title">
        <h3 id="projection-scenario-title">Escenario directivo</h3>
        <p>
          El comité está diseñando una nueva versión premium de un servicio. Para el equipo directivo,
          la propuesta es muy atractiva porque incluye reportes avanzados, mayor personalización y acceso
          prioritario a soporte. Sin embargo, no está claro si los clientes realmente valoran esas mejoras
          o si prefieren simplicidad, menor precio, menor carga administrativa y resultados más rápidos.
          Debes recomendar cómo validar la oportunidad antes de invertir.
        </p>
      </section>

      <section class="form-block" aria-labelledby="projection-options-title">
        <h3 id="projection-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no asumir que lo valioso para el comité es automáticamente valioso para el cliente.
        </p>

        <div class="exercise-grid" id="projectionDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="projectionRisk">
          ¿Cuánto riesgo ves de que el comité esté proyectando sus propias preferencias?
        </label>

        <input
          class="form-control"
          id="projectionRisk"
          name="projectionRisk"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 75"
          value="${escapeHtml(projectionRisk)}"
        />

        <p class="form-hint">
          0 significa bajo riesgo de proyección. 100 significa que la decisión parece basada casi totalmente en preferencias internas.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="projectionReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="projectionReflection"
          name="projectionReflection"
          maxlength="2000"
          placeholder="¿Qué preferencias reales de clientes validarías? ¿Qué evidencia demostraría que no estás proyectando la mirada interna?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona segmentos, entrevistas, datos de uso, disposición a pagar, pilotos, fricciones y comportamiento observable.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-projection">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-projection">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="projectionFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: no preguntes solo “¿a nosotros nos parece valioso?”.
        Pregunta: “¿qué evidencia muestra que el cliente lo valora, lo usa y pagaría por ello?”.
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

  const decisionContainer = root.querySelector("#projectionDecisionOptions");
  const projectionInput = root.querySelector("#projectionRisk");
  const reflectionInput = root.querySelector("#projectionReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-projection']");
  const resetButton = root.querySelector("[data-action='reset-projection']");

  if (
    !decisionContainer ||
    !projectionInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      projectionRisk: parseProjectionRisk(projectionInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  projectionInput.addEventListener("input", persist);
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
      projectionRisk: parseProjectionRisk(projectionInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        projectionRisk: parseProjectionRisk(projectionInput.value),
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

function parseProjectionRisk(value) {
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

  const projectionRisk = answer?.projectionRisk;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof projectionRisk !== "number" || !Number.isFinite(projectionRisk)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de riesgo de proyección entre 0 y 100.",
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

  if (projectionRisk >= 55 && projectionRisk <= 90) {
    score += 24;
  } else if (projectionRisk > 90) {
    score += 16;
  } else if (projectionRisk >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "projection") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && projectionRisk >= 55) {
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
    projectionRisk,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      projectionRisk,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  projectionRisk,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación valida preferencias reales y reduce el riesgo de proyectar la mirada interna sobre el cliente.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Validar con clientes cercanos ayuda, pero puede seguir sesgado si esos clientes no representan al mercado completo.");
  } else {
    items.push("La decisión parece asumir que clientes valoran lo mismo que el comité, aumentando el riesgo de sesgo de proyección.");
  }

  if (projectionRisk >= 55) {
    items.push("Detectaste un riesgo relevante de proyección; eso permite diseñar validaciones más objetivas.");
  } else {
    items.push("Podrías estar subestimando cuánto las preferencias internas contaminan la interpretación del valor para clientes.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para separar preferencias internas, señales declaradas y comportamiento observable.");
  } else {
    items.push("La justificación es breve; agrega segmentos, entrevistas, datos de uso, disposición a pagar, fricciones y pilotos.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En diseño de propuestas, pregunta: ¿esto lo quiere el cliente o solo nos gusta a nosotros?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#projectionFeedback");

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
      Estimaste un riesgo de proyección de <strong>${escapeHtml(result.projectionRisk)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de comprensión del cliente fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const projectionInput = root.querySelector("#projectionRisk");
  const reflectionInput = root.querySelector("#projectionReflection");
  const feedback = root.querySelector("#projectionFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (projectionInput) {
    projectionInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}