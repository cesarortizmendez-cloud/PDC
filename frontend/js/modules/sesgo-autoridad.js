import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-autoridad";

const strategicKeywords = Object.freeze([
  "autoridad",
  "evidencia",
  "criterios",
  "experto",
  "ceo",
  "directorio",
  "consultor",
  "datos",
  "supuesto",
  "riesgo",
  "alternativa",
  "decisión",
  "independiente",
  "validación",
  "benchmark",
  "cliente",
  "mercado",
  "contraste",
  "disenso"
]);

const decisionOptions = Object.freeze([
  {
    id: "seguir-recomendacion-autoridad",
    riskType: "authority",
    title: "Seguir la recomendación de la autoridad",
    description:
      "Avanzar porque la recomendación viene del CEO y de una consultora reconocida con experiencia en el sector."
  },
  {
    id: "pedir-mas-presentacion",
    riskType: "partial",
    title: "Pedir una presentación más detallada",
    description:
      "Solicitar a la consultora más slides, argumentos y casos de éxito para reforzar la decisión ante el comité."
  },
  {
    id: "evaluar-evidencia-independiente",
    riskType: "calibrated",
    title: "Evaluar evidencia independiente",
    description:
      "Separar el peso de la fuente del contenido, contrastando la recomendación con datos internos, clientes y benchmarks."
  },
  {
    id: "crear-revision-critica",
    riskType: "calibrated",
    title: "Crear revisión crítica anónima",
    description:
      "Pedir evaluación individual y anónima de supuestos, riesgos y alternativas antes de discutir con la autoridad presente."
  }
]);

export const sesgoAutoridadModule = Object.freeze({
  id: MODULE_ID,
  order: 18,
  title: "Sesgo de autoridad",
  shortTitle: "Autoridad",
  category: "Gobernanza de decisión",
  description:
    "Evalúa si el directivo acepta una recomendación por la jerarquía, prestigio o experticia percibida de quien la propone.",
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

  const authorityInfluence =
    typeof savedAnswer?.authorityInfluence === "number" &&
    Number.isFinite(savedAnswer.authorityInfluence)
      ? String(savedAnswer.authorityInfluence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 18 · Gobernanza de decisión</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de autoridad</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva diferencia la calidad de una recomendación
            del prestigio, cargo o autoridad de quien la presenta.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="authority-scenario-title">
        <h3 id="authority-scenario-title">Escenario directivo</h3>
        <p>
          El CEO propone entrar agresivamente a un nuevo mercado después de una reunión con una consultora
          internacional muy reconocida. La consultora muestra casos de éxito globales y recomienda actuar rápido.
          En el comité, pocas personas cuestionan la propuesta porque el CEO está convencido y la firma asesora
          tiene alto prestigio. Sin embargo, los datos internos sobre capacidad comercial, regulación local y
          adopción de clientes todavía son incompletos.
        </p>
      </section>

      <section class="form-block" aria-labelledby="authority-options-title">
        <h3 id="authority-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es respetar la experiencia sin reemplazar el análisis crítico por deferencia jerárquica.
        </p>

        <div class="exercise-grid" id="authorityDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="authorityInfluence">
          ¿Cuánto crees que la autoridad del CEO/consultora está influyendo en el comité?
        </label>

        <input
          class="form-control"
          id="authorityInfluence"
          name="authorityInfluence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 85"
          value="${escapeHtml(authorityInfluence)}"
        />

        <p class="form-hint">
          0 significa influencia mínima. 100 significa que la jerarquía o prestigio domina casi toda la decisión.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="authorityReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="authorityReflection"
          name="authorityReflection"
          maxlength="2000"
          placeholder="¿Cómo separarías autoridad de evidencia? ¿Qué datos, supuestos y riesgos revisarías antes de aprobar?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona evidencia independiente, criterios, supuestos, benchmarks, datos internos, riesgos y disenso seguro.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-authority">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-authority">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="authorityFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: la autoridad puede aportar experiencia, pero no debe cerrar la investigación.
        Evalúa la recomendación como si viniera de una fuente anónima y luego considera el valor experto.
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

  const decisionContainer = root.querySelector("#authorityDecisionOptions");
  const authorityInfluenceInput = root.querySelector("#authorityInfluence");
  const reflectionInput = root.querySelector("#authorityReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-authority']");
  const resetButton = root.querySelector("[data-action='reset-authority']");

  if (
    !decisionContainer ||
    !authorityInfluenceInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      authorityInfluence: parseAuthorityInfluence(authorityInfluenceInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  authorityInfluenceInput.addEventListener("input", persist);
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
      authorityInfluence: parseAuthorityInfluence(authorityInfluenceInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        authorityInfluence: parseAuthorityInfluence(authorityInfluenceInput.value),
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

function parseAuthorityInfluence(value) {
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

  const authorityInfluence = answer?.authorityInfluence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof authorityInfluence !== "number" || !Number.isFinite(authorityInfluence)) {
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

  if (authorityInfluence >= 55 && authorityInfluence <= 90) {
    score += 24;
  } else if (authorityInfluence > 90) {
    score += 16;
  } else if (authorityInfluence >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "authority") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && authorityInfluence >= 55) {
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
    authorityInfluence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      authorityInfluence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  authorityInfluence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación separa jerarquía o prestigio de evidencia verificable y criterios de decisión.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Pedir más presentación puede ampliar información, pero también puede reforzar deferencia si no hay contraste independiente.");
  } else {
    items.push("La decisión parece aceptar la recomendación por autoridad, aumentando el riesgo de análisis insuficiente.");
  }

  if (authorityInfluence >= 55) {
    items.push("Detectaste que la autoridad pesa mucho en el comité; ese reconocimiento ayuda a abrir espacio para evaluación crítica.");
  } else {
    items.push("Podrías estar subestimando cuánto inhibe el disenso la presencia de una figura jerárquica o experta.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta mecanismos para contrastar datos, supuestos y riesgos sin desestimar la experiencia experta.");
  } else {
    items.push("La justificación es breve; agrega evidencia independiente, benchmarks, supuestos, riesgos y revisión crítica.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones con figuras fuertes, pide primero juicios individuales por escrito y después discusión abierta.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#authorityFeedback");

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
      Estimaste que la autoridad influye <strong>${escapeHtml(result.authorityInfluence)}%</strong>
      en el comité y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de independencia crítica fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const authorityInfluenceInput = root.querySelector("#authorityInfluence");
  const reflectionInput = root.querySelector("#authorityReflection");
  const feedback = root.querySelector("#authorityFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (authorityInfluenceInput) {
    authorityInfluenceInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}