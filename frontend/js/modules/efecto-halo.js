import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "efecto-halo";

const strategicKeywords = Object.freeze([
  "evidencia",
  "criterios",
  "marca",
  "reputación",
  "desempeño",
  "riesgo",
  "proveedor",
  "cliente",
  "métrica",
  "benchmark",
  "referencia",
  "supuesto",
  "validación",
  "comparación",
  "contrato",
  "costo",
  "capacidad",
  "implementación",
  "independiente"
]);

const decisionOptions = Object.freeze([
  {
    id: "aprobar-por-reputacion",
    riskType: "halo",
    title: "Aprobar por reputación del proveedor",
    description:
      "Elegir al proveedor porque es una marca reconocida, tiene clientes famosos y genera confianza inmediata en el comité."
  },
  {
    id: "pedir-demo-adicional",
    riskType: "partial",
    title: "Pedir una demo más completa",
    description:
      "Solicitar una presentación más detallada del proveedor para confirmar que la solución se ve sólida."
  },
  {
    id: "evaluacion-criterios-ciegos",
    riskType: "calibrated",
    title: "Evaluar con criterios comparables",
    description:
      "Comparar proveedores con una matriz ponderada: costo, implementación, soporte, integración, seguridad y evidencia de resultados."
  },
  {
    id: "piloto-con-metricas",
    riskType: "calibrated",
    title: "Ejecutar piloto con métricas duras",
    description:
      "Probar la solución en un entorno controlado y decidir según métricas de adopción, desempeño, riesgo y costo total."
  }
]);

export const efectoHaloModule = Object.freeze({
  id: MODULE_ID,
  order: 11,
  title: "Efecto halo",
  shortTitle: "Efecto halo",
  category: "Evaluación ejecutiva",
  description:
    "Evalúa si una impresión positiva dominante contamina la valoración completa de un proveedor, persona o iniciativa.",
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

  const haloInfluence =
    typeof savedAnswer?.haloInfluence === "number" &&
    Number.isFinite(savedAnswer.haloInfluence)
      ? String(savedAnswer.haloInfluence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 11 · Evaluación ejecutiva</p>
          <h2 id="moduleTitle" class="module-title">Efecto halo</h2>
          <p class="module-description">
            Este ejercicio evalúa si una impresión positiva —marca, prestigio, carisma o reputación—
            está influyendo de forma excesiva sobre una decisión que debería basarse en criterios comparables.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="halo-scenario-title">
        <h3 id="halo-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa está seleccionando una nueva plataforma tecnológica para automatizar procesos comerciales.
          Uno de los proveedores tiene una marca global muy reconocida, una presentación impecable y casos de éxito
          con empresas famosas. El comité se muestra entusiasmado. Sin embargo, su propuesta es 35% más costosa,
          la integración con tus sistemas aún no está demostrada y las referencias disponibles provienen de clientes
          mucho más grandes que tu organización. Debes recomendar cómo avanzar.
        </p>
      </section>

      <section class="form-block" aria-labelledby="halo-options-title">
        <h3 id="halo-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es separar reputación general de evidencia específica para tu contexto.
        </p>

        <div class="exercise-grid" id="haloDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="haloInfluence">
          ¿Cuánto crees que la reputación del proveedor está influyendo en el comité?
        </label>

        <input
          class="form-control"
          id="haloInfluence"
          name="haloInfluence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 75"
          value="${escapeHtml(haloInfluence)}"
        />

        <p class="form-hint">
          0 significa influencia mínima. 100 significa que la reputación domina casi toda la evaluación.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="haloReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="haloReflection"
          name="haloReflection"
          maxlength="2000"
          placeholder="¿Qué criterios objetivos usarías para separar prestigio de desempeño real? ¿Qué evidencia pedirías?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona criterios comparables, benchmark, costo total, referencias equivalentes, seguridad, integración y piloto.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-halo">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-halo">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="haloFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: una marca fuerte puede reducir incertidumbre, pero no reemplaza evidencia.
        Evalúa con criterios comparables antes de dejar que el prestigio incline la decisión.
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

  const decisionContainer = root.querySelector("#haloDecisionOptions");
  const haloInfluenceInput = root.querySelector("#haloInfluence");
  const reflectionInput = root.querySelector("#haloReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-halo']");
  const resetButton = root.querySelector("[data-action='reset-halo']");

  if (
    !decisionContainer ||
    !haloInfluenceInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      haloInfluence: parseHaloInfluence(haloInfluenceInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  haloInfluenceInput.addEventListener("input", persist);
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
      haloInfluence: parseHaloInfluence(haloInfluenceInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        haloInfluence: parseHaloInfluence(haloInfluenceInput.value),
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

function parseHaloInfluence(value) {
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

  const haloInfluence = answer?.haloInfluence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof haloInfluence !== "number" || !Number.isFinite(haloInfluence)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de influencia entre 0 y 100.",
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

  if (haloInfluence >= 55 && haloInfluence <= 90) {
    score += 24;
  } else if (haloInfluence > 90) {
    score += 16;
  } else if (haloInfluence >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "halo") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && haloInfluence >= 55) {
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
    haloInfluence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      haloInfluence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  haloInfluence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación separa reputación general de desempeño verificable en el contexto específico.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Una demo adicional puede ayudar, pero también puede reforzar la impresión positiva si no usas criterios objetivos.");
  } else {
    items.push("La decisión parece dominada por prestigio o reputación, lo que aumenta el riesgo de efecto halo.");
  }

  if (haloInfluence >= 55) {
    items.push("Detectaste que la reputación está pesando mucho en el comité; ese reconocimiento permite corregir la evaluación.");
  } else {
    items.push("Podrías estar subestimando cuánto influye una marca fuerte en la percepción de calidad, seguridad y bajo riesgo.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para auditar proveedor, costo total, implementación y referencias comparables.");
  } else {
    items.push("La justificación es breve; agrega criterios, benchmark, referencias equivalentes, costo total y piloto con métricas.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En selección de proveedores, evalúa primero con matriz ciega de criterios y después revisa marca o reputación.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#haloFeedback");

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
      Estimaste que la reputación influye <strong>${escapeHtml(result.haloInfluence)}%</strong>
      en el comité y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de evaluación objetiva fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const haloInfluenceInput = root.querySelector("#haloInfluence");
  const reflectionInput = root.querySelector("#haloReflection");
  const feedback = root.querySelector("#haloFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (haloInfluenceInput) {
    haloInfluenceInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}