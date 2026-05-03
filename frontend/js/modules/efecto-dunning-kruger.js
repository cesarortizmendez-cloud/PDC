import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "efecto-dunning-kruger";

const strategicKeywords = Object.freeze([
  "competencia",
  "experiencia",
  "evidencia",
  "experto",
  "brecha",
  "conocimiento",
  "riesgo",
  "validación",
  "supuesto",
  "datos",
  "benchmark",
  "cliente",
  "mercado",
  "técnico",
  "aprendizaje",
  "criterio",
  "limitación",
  "incertidumbre",
  "asesoría",
  "decisión"
]);

const decisionOptions = Object.freeze([
  {
    id: "decidir-con-criterio-propio",
    riskType: "dunning-kruger",
    title: "Decidir principalmente con criterio propio",
    description:
      "Avanzar porque el comité entiende suficientemente el tema y puede tomar una decisión ejecutiva sin profundizar demasiado."
  },
  {
    id: "pedir-resumen-tecnico",
    riskType: "partial",
    title: "Pedir un resumen técnico breve",
    description:
      "Solicitar una explicación ejecutiva para confirmar que no existen riesgos mayores antes de decidir."
  },
  {
    id: "mapear-brechas-conocimiento",
    riskType: "calibrated",
    title: "Mapear brechas de conocimiento",
    description:
      "Identificar qué no sabe el comité, qué supuestos requieren validación y qué expertise falta antes de aprobar."
  },
  {
    id: "integrar-expertos-independientes",
    riskType: "calibrated",
    title: "Integrar expertos independientes",
    description:
      "Contrastar la decisión con especialistas internos y externos, evidencia técnica, benchmarks y riesgos no visibles."
  }
]);

export const efectoDunningKrugerModule = Object.freeze({
  id: MODULE_ID,
  order: 32,
  title: "Efecto Dunning-Kruger",
  shortTitle: "Dunning-Kruger",
  category: "Autocalibración directiva",
  description:
    "Evalúa si el directivo sobreestima su dominio sobre un tema complejo y subestima brechas de conocimiento o necesidad de expertos.",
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

  const selfConfidence =
    typeof savedAnswer?.selfConfidence === "number" &&
    Number.isFinite(savedAnswer.selfConfidence)
      ? String(savedAnswer.selfConfidence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 32 · Autocalibración directiva</p>
          <h2 id="moduleTitle" class="module-title">Efecto Dunning-Kruger</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva reconoce límites de conocimiento
            antes de decidir sobre un tema técnico, regulatorio o estratégico complejo.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="dunning-kruger-scenario-title">
        <h3 id="dunning-kruger-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa evalúa implementar una solución avanzada de inteligencia artificial para automatizar decisiones
          comerciales. El comité entiende los beneficios generales y algunos ejecutivos consideran que el tema es
          suficientemente claro para aprobar el proyecto. Sin embargo, existen riesgos técnicos, regulatorios,
          éticos, de calidad de datos, explicabilidad, sesgos del modelo, ciberseguridad e integración operativa.
          Debes recomendar cómo decidir sin sobreestimar el dominio interno del tema.
        </p>
      </section>

      <section class="form-block" aria-labelledby="dunning-kruger-options-title">
        <h3 id="dunning-kruger-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es distinguir confianza ejecutiva de competencia real sobre un problema complejo.
        </p>

        <div class="exercise-grid" id="dunningKrugerDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="selfConfidence">
          ¿Qué nivel de confianza tiene el comité en su comprensión del tema?
        </label>

        <input
          class="form-control"
          id="selfConfidence"
          name="selfConfidence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 80"
          value="${escapeHtml(selfConfidence)}"
        />

        <p class="form-hint">
          0 significa baja confianza. 100 significa que el comité cree dominar casi completamente el tema.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="dunningKrugerReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="dunningKrugerReflection"
          name="dunningKrugerReflection"
          maxlength="2000"
          placeholder="¿Qué brechas de conocimiento identificarías? ¿Qué expertos, evidencia o validaciones pedirías antes de decidir?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona límites de conocimiento, expertos, evidencia técnica, riesgos, validación, supuestos y benchmarks.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-dunning-kruger">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-dunning-kruger">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="dunningKrugerFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: mientras más complejo es el tema, más importante es preguntar:
        ¿qué no sabemos todavía y quién puede detectar riesgos que nosotros no vemos?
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

  const decisionContainer = root.querySelector("#dunningKrugerDecisionOptions");
  const confidenceInput = root.querySelector("#selfConfidence");
  const reflectionInput = root.querySelector("#dunningKrugerReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-dunning-kruger']");
  const resetButton = root.querySelector("[data-action='reset-dunning-kruger']");

  if (
    !decisionContainer ||
    !confidenceInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      selfConfidence: parseSelfConfidence(confidenceInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  confidenceInput.addEventListener("input", persist);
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
      selfConfidence: parseSelfConfidence(confidenceInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        selfConfidence: parseSelfConfidence(confidenceInput.value),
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

function parseSelfConfidence(value) {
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

  const selfConfidence = answer?.selfConfidence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof selfConfidence !== "number" || !Number.isFinite(selfConfidence)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de confianza entre 0 y 100.",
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

  if (selfConfidence >= 55 && selfConfidence <= 90) {
    score += 24;
  } else if (selfConfidence > 90) {
    score += 16;
  } else if (selfConfidence >= 30) {
    score += 14;
  } else {
    score += 8;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "dunning-kruger") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && selfConfidence >= 55) {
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
    selfConfidence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      selfConfidence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  selfConfidence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación reconoce límites de conocimiento y busca evidencia o expertos antes de cerrar la decisión.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Un resumen técnico ayuda, pero puede ser insuficiente si el comité no sabe qué riesgos debería preguntar.");
  } else {
    items.push("La decisión parece apoyarse demasiado en confianza ejecutiva sin validar competencia real sobre el tema.");
  }

  if (selfConfidence >= 55) {
    items.push("Detectaste alta confianza del comité; en temas complejos conviene contrastarla con brechas explícitas de conocimiento.");
  } else {
    items.push("La confianza declarada es moderada o baja; úsala como señal para estructurar aprendizaje y validación antes de decidir.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para separar intuición ejecutiva, expertise real, evidencia técnica y validación externa.");
  } else {
    items.push("La justificación es breve; agrega brechas de conocimiento, expertos, riesgos técnicos, benchmarks y supuestos críticos.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En decisiones técnicas, pregunta: ¿qué tendría que saber un experto para detectar riesgos que el comité no está viendo?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#dunningKrugerFeedback");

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
      Estimaste que el comité tiene <strong>${escapeHtml(result.selfConfidence)}%</strong>
      de confianza en su comprensión del tema y elegiste:
      <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de autocalibración directiva fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const confidenceInput = root.querySelector("#selfConfidence");
  const reflectionInput = root.querySelector("#dunningKrugerReflection");
  const feedback = root.querySelector("#dunningKrugerFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (confidenceInput) {
    confidenceInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}