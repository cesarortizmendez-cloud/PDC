import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-retrospectivo";

const strategicKeywords = Object.freeze([
  "retrospectivo",
  "evidencia",
  "decisión",
  "información disponible",
  "incertidumbre",
  "probabilidad",
  "supuesto",
  "riesgo",
  "aprendizaje",
  "postmortem",
  "premortem",
  "registro",
  "señales",
  "contexto",
  "alternativa",
  "criterios",
  "resultado",
  "trazabilidad"
]);

const reviewOptions = Object.freeze([
  {
    id: "culpar-por-obvio",
    riskType: "hindsight",
    title: "Concluir que el error era obvio",
    description:
      "Evaluar negativamente al equipo porque, viendo el resultado actual, parece claro que la decisión debió evitarse."
  },
  {
    id: "premiar-por-resultado",
    riskType: "partial",
    title: "Premiar la decisión porque salió bien",
    description:
      "Considerar que la decisión fue correcta principalmente porque el resultado final fue favorable."
  },
  {
    id: "auditar-informacion-disponible",
    riskType: "calibrated",
    title: "Auditar información disponible en ese momento",
    description:
      "Revisar qué datos, supuestos, probabilidades y señales existían cuando se tomó la decisión, antes de juzgarla."
  },
  {
    id: "crear-bitacora-decision",
    riskType: "calibrated",
    title: "Crear bitácora de decisiones",
    description:
      "Registrar hipótesis, evidencias, alternativas y criterios antes de decidir para aprender sin reescribir la historia."
  }
]);

export const sesgoRetrospectivoModule = Object.freeze({
  id: MODULE_ID,
  order: 15,
  title: "Sesgo retrospectivo",
  shortTitle: "Retrospectivo",
  category: "Aprendizaje ejecutivo",
  description:
    "Evalúa si el directivo juzga decisiones pasadas como obvias después de conocer el resultado, distorsionando el aprendizaje.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedReviewId =
    typeof savedAnswer?.selectedReviewId === "string"
      ? savedAnswer.selectedReviewId
      : "";

  const predictabilityEstimate =
    typeof savedAnswer?.predictabilityEstimate === "number" &&
    Number.isFinite(savedAnswer.predictabilityEstimate)
      ? String(savedAnswer.predictabilityEstimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 15 · Aprendizaje ejecutivo</p>
          <h2 id="moduleTitle" class="module-title">Sesgo retrospectivo</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva juzga una decisión pasada desde el resultado conocido,
            o si reconstruye qué era razonable saber en el momento de decidir.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="hindsight-scenario-title">
        <h3 id="hindsight-scenario-title">Escenario directivo</h3>
        <p>
          Hace nueve meses, el comité aprobó entrar a un nuevo segmento de clientes. En ese momento había señales mixtas:
          algunos clientes piloto mostraban interés, pero el ciclo de venta era incierto y había riesgo de adaptación operativa.
          Hoy el proyecto no alcanzó sus metas y varios ejecutivos dicen que “era evidente que iba a fallar”.
          Debes liderar la revisión para aprender sin convertir el resultado en una falsa certeza retrospectiva.
        </p>
      </section>

      <section class="form-block" aria-labelledby="hindsight-options-title">
        <h3 id="hindsight-options-title" class="form-label">
          Selecciona tu enfoque de revisión ejecutiva
        </h3>

        <p class="form-hint">
          La clave es evaluar la calidad de la decisión con la información disponible entonces, no solo con el resultado actual.
        </p>

        <div class="exercise-grid" id="hindsightReviewOptions">
          ${reviewOptions.map(option => createReviewCard(option, selectedReviewId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="predictabilityEstimate">
          Viendo solo la información disponible en ese momento, ¿qué tan predecible era el fracaso?
        </label>

        <input
          class="form-control"
          id="predictabilityEstimate"
          name="predictabilityEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 45"
          value="${escapeHtml(predictabilityEstimate)}"
        />

        <p class="form-hint">
          0 significa nada predecible. 100 significa que el fracaso era prácticamente seguro con la información de entonces.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="hindsightReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="hindsightReflection"
          name="hindsightReflection"
          maxlength="2000"
          placeholder="¿Qué información existía en ese momento? ¿Qué señales fueron ignoradas? ¿Cómo evitarías reescribir la historia?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona información disponible, incertidumbre, supuestos, señales, bitácora y criterios de aprendizaje.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-hindsight">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-hindsight">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="hindsightFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: separa calidad de decisión y calidad de resultado.
        Un buen proceso puede producir un mal resultado, y un mal proceso puede terminar bien por azar.
      </p>
    </article>
  `;
}

function createReviewCard(option, selectedReviewId) {
  const isSelected = selectedReviewId === option.id;

  return `
    <button
      class="option-card"
      type="button"
      data-review-id="${escapeHtml(option.id)}"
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

  const reviewContainer = root.querySelector("#hindsightReviewOptions");
  const predictabilityInput = root.querySelector("#predictabilityEstimate");
  const reflectionInput = root.querySelector("#hindsightReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-hindsight']");
  const resetButton = root.querySelector("[data-action='reset-hindsight']");

  if (
    !reviewContainer ||
    !predictabilityInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedReviewId: getSelectedReviewId(reviewContainer),
      predictabilityEstimate: parsePredictability(predictabilityInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  predictabilityInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  reviewContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-review-id]");

    if (!card) {
      return;
    }

    reviewContainer.querySelectorAll("[data-review-id]").forEach(item => {
      item.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");
    persist();
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedReviewId: getSelectedReviewId(reviewContainer),
      predictabilityEstimate: parsePredictability(predictabilityInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedReviewId: getSelectedReviewId(reviewContainer),
        predictabilityEstimate: parsePredictability(predictabilityInput.value),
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

function parsePredictability(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getSelectedReviewId(reviewContainer) {
  const selectedCard = reviewContainer.querySelector("[aria-pressed='true']");
  return selectedCard?.dataset?.reviewId ?? "";
}

function evaluate(answer) {
  const selectedReviewId =
    typeof answer?.selectedReviewId === "string"
      ? answer.selectedReviewId
      : "";

  const predictabilityEstimate = answer?.predictabilityEstimate;

  if (!selectedReviewId) {
    return {
      score: 0,
      error: "Debes seleccionar un enfoque de revisión antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof predictabilityEstimate !== "number" || !Number.isFinite(predictabilityEstimate)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedReview = reviewOptions.find(option => option.id === selectedReviewId);

  if (!selectedReview) {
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

  if (selectedReview.riskType === "calibrated") {
    score += 44;
  } else if (selectedReview.riskType === "partial") {
    score += 18;
  } else {
    score += 6;
  }

  if (predictabilityEstimate >= 25 && predictabilityEstimate <= 60) {
    score += 26;
  } else if (predictabilityEstimate > 60 && predictabilityEstimate <= 80) {
    score += 14;
  } else if (predictabilityEstimate > 80) {
    score += 4;
  } else {
    score += 14;
  }

  score += reflectionScore.score;

  if (selectedReview.riskType === "hindsight" && predictabilityEstimate > 70) {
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
    predictabilityEstimate,
    selectedReviewTitle: selectedReview.title,
    selectedReviewType: selectedReview.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      predictabilityEstimate,
      selectedReview,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  predictabilityEstimate,
  selectedReview,
  reflectionScore
}) {
  const items = [];

  if (selectedReview.riskType === "calibrated") {
    items.push("Tu enfoque separa el resultado conocido de la información disponible al momento de decidir.");
  } else if (selectedReview.riskType === "partial") {
    items.push("Premiar solo por resultado puede confundir buena decisión con buena suerte o condiciones externas favorables.");
  } else {
    items.push("Concluir que el error era obvio puede reescribir la historia y reducir aprendizaje real.");
  }

  if (predictabilityEstimate <= 60) {
    items.push("Tu estimación reconoce que el fracaso no necesariamente era evidente con la información de entonces.");
  } else if (predictabilityEstimate <= 80) {
    items.push("Tu estimación sugiere alta predictibilidad; conviene demostrar qué señales estaban disponibles antes del resultado.");
  } else {
    items.push("Tu estimación es muy alta; revisa si el resultado actual está haciendo que el pasado parezca más obvio.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta trazabilidad para distinguir señales ignoradas, incertidumbre real y aprendizaje posterior.");
  } else {
    items.push("La justificación es breve; agrega información disponible, supuestos, alternativas, señales y criterios usados entonces.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En postmortem ejecutivo, pregunta: ¿qué sabíamos entonces y qué creemos saber solo porque ya ocurrió?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#hindsightFeedback");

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
      Estimaste que el fracaso era predecible en <strong>${escapeHtml(result.predictabilityEstimate)}%</strong>
      con la información de entonces y elegiste: <strong>${escapeHtml(result.selectedReviewTitle)}</strong>.
      Tu puntaje de aprendizaje retrospectivo fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const reviewCards = root.querySelectorAll("[data-review-id]");
  const predictabilityInput = root.querySelector("#predictabilityEstimate");
  const reflectionInput = root.querySelector("#hindsightReflection");
  const feedback = root.querySelector("#hindsightFeedback");

  reviewCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (predictabilityInput) {
    predictabilityInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}