import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-disponibilidad";

const strategicKeywords = Object.freeze([
  "muestra",
  "datos",
  "frecuencia",
  "base",
  "tasa base",
  "evidencia",
  "segmento",
  "cliente",
  "mercado",
  "histórico",
  "anécdota",
  "representativo",
  "probabilidad",
  "riesgo",
  "sesgo",
  "validación",
  "comparación",
  "tendencia"
]);

const decisionOptions = Object.freeze([
  {
    id: "reaccionar-caso-reciente",
    riskType: "availability",
    title: "Reaccionar al caso reciente",
    description:
      "Ajustar la estrategia porque el último incidente con un cliente grande parece revelar un problema urgente del mercado."
  },
  {
    id: "pedir-mas-casos-similares",
    riskType: "partial",
    title: "Buscar más casos similares",
    description:
      "Pedir al equipo que encuentre más ejemplos parecidos para confirmar si el incidente reciente se está repitiendo."
  },
  {
    id: "analizar-tasa-base",
    riskType: "calibrated",
    title: "Comparar contra tasa base histórica",
    description:
      "Revisar frecuencia histórica, tamaño de muestra, segmentos afectados y tendencia antes de cambiar la estrategia."
  },
  {
    id: "triangular-fuentes",
    riskType: "calibrated",
    title: "Triangular fuentes independientes",
    description:
      "Cruzar CRM, soporte, ventas, churn, encuestas y benchmark externo para distinguir señal real de anécdota visible."
  }
]);

export const sesgoDisponibilidadModule = Object.freeze({
  id: MODULE_ID,
  order: 7,
  title: "Sesgo de disponibilidad",
  shortTitle: "Disponibilidad",
  category: "Lectura de señales",
  description:
    "Evalúa si el directivo sobrepondera información reciente, visible o emocionalmente intensa frente a datos representativos.",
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

  const representativeness =
    typeof savedAnswer?.representativeness === "number" &&
    Number.isFinite(savedAnswer.representativeness)
      ? String(savedAnswer.representativeness)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 07 · Lectura de señales</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de disponibilidad</h2>
          <p class="module-description">
            Este ejercicio evalúa si una señal reciente o muy visible domina la lectura del entorno,
            aunque todavía no sepamos si representa una tendencia real.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="availability-scenario-title">
        <h3 id="availability-scenario-title">Escenario directivo</h3>
        <p>
          Durante la última semana, un cliente grande publicó una queja visible en redes sociales
          sobre el servicio posventa. El caso escaló internamente porque fue compartido por varios ejecutivos.
          Algunas personas proponen redirigir presupuesto desde innovación hacia soporte inmediato.
          Sin embargo, los datos trimestrales muestran satisfacción estable, churn sin cambios relevantes
          y solo tres incidentes similares en los últimos seis meses. Debes recomendar cómo interpretar la señal.
        </p>
      </section>

      <section class="form-block" aria-labelledby="availability-options-title">
        <h3 id="availability-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es distinguir una señal visible de una señal representativa del entorno.
        </p>

        <div class="exercise-grid" id="availabilityDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="representativenessEstimate">
          ¿Qué tan representativo crees que es este incidente del mercado completo?
        </label>

        <input
          class="form-control"
          id="representativenessEstimate"
          name="representativenessEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 25"
          value="${escapeHtml(representativeness)}"
        />

        <p class="form-hint">
          0 significa caso aislado. 100 significa señal totalmente representativa de una tendencia amplia.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="availabilityReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="availabilityReflection"
          name="availabilityReflection"
          maxlength="2000"
          placeholder="¿Qué datos pedirías para saber si es una tendencia real? ¿Cómo evitarías reaccionar solo a lo más visible?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona tasa base, tamaño de muestra, datos históricos, segmentos y fuentes independientes.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-availability">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-availability">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="availabilityFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: una señal visible no siempre es una señal representativa.
        Antes de cambiar estrategia, compara frecuencia, tendencia, tamaño de muestra y fuentes independientes.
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

  const decisionContainer = root.querySelector("#availabilityDecisionOptions");
  const representativenessInput = root.querySelector("#representativenessEstimate");
  const reflectionInput = root.querySelector("#availabilityReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-availability']");
  const resetButton = root.querySelector("[data-action='reset-availability']");

  if (
    !decisionContainer ||
    !representativenessInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      representativeness: parseRepresentativeness(representativenessInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  representativenessInput.addEventListener("input", persist);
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
      representativeness: parseRepresentativeness(representativenessInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        representativeness: parseRepresentativeness(representativenessInput.value),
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

function parseRepresentativeness(value) {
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

  const representativeness = answer?.representativeness;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof representativeness !== "number" || !Number.isFinite(representativeness)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación numérica entre 0 y 100.",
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

  if (representativeness >= 0 && representativeness <= 35) {
    score += 24;
  } else if (representativeness > 35 && representativeness <= 60) {
    score += 16;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "availability" && representativeness > 60) {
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
    representativeness,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      representativeness,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  representativeness,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación evita reaccionar solo a lo reciente y busca contrastar la señal con datos representativos.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Buscar más casos ayuda, pero si solo buscas casos similares puedes reforzar disponibilidad en vez de medir frecuencia real.");
  } else {
    items.push("La decisión parece dominada por un evento visible y reciente, lo que aumenta el riesgo de sesgo de disponibilidad.");
  }

  if (representativeness <= 35) {
    items.push("Tu estimación reconoce que un incidente visible no necesariamente representa una tendencia amplia.");
  } else if (representativeness <= 60) {
    items.push("Tu estimación es moderada; conviene respaldarla con tasa base, segmentos y datos históricos.");
  } else {
    items.push("Estás atribuyendo alta representatividad a una señal limitada; revisa tamaño de muestra y frecuencia histórica.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para separar anécdota, señal débil y tendencia real.");
  } else {
    items.push("La justificación es breve; agrega tasa base, frecuencia histórica, tamaño de muestra y fuentes independientes.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones ejecutivas, pregunta siempre: ¿esto es frecuente o solo es fácil de recordar?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#availabilityFeedback");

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
      Estimaste que el incidente es <strong>${escapeHtml(result.representativeness)}%</strong>
      representativo del mercado y recomendaste:
      <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de lectura de señales fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const representativenessInput = root.querySelector("#representativenessEstimate");
  const reflectionInput = root.querySelector("#availabilityReflection");
  const feedback = root.querySelector("#availabilityFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (representativenessInput) {
    representativenessInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}