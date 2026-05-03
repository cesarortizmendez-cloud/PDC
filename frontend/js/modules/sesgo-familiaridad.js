import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-familiaridad";

const strategicKeywords = Object.freeze([
  "familiaridad",
  "proveedor",
  "alternativa",
  "evidencia",
  "criterios",
  "comparación",
  "benchmark",
  "riesgo",
  "costo",
  "desempeño",
  "cliente",
  "mercado",
  "innovación",
  "supuesto",
  "validación",
  "métrica",
  "evaluación",
  "competidor",
  "decisión"
]);

const decisionOptions = Object.freeze([
  {
    id: "mantener-proveedor-conocido",
    riskType: "familiarity",
    title: "Mantener el proveedor conocido",
    description:
      "Continuar con el proveedor actual porque ya conoce la empresa, los equipos confían en él y cambiar podría generar incertidumbre."
  },
  {
    id: "pedir-descuento-actual",
    riskType: "partial",
    title: "Pedir una mejora al proveedor actual",
    description:
      "Negociar precio y condiciones con el proveedor conocido antes de evaluar alternativas externas."
  },
  {
    id: "comparar-con-criterios",
    riskType: "calibrated",
    title: "Comparar alternativas con criterios objetivos",
    description:
      "Evaluar proveedor actual y alternativas con la misma matriz: costo, desempeño, riesgo, soporte, innovación e integración."
  },
  {
    id: "piloto-alternativa",
    riskType: "calibrated",
    title: "Ejecutar piloto con una alternativa",
    description:
      "Probar una opción nueva en un entorno controlado para medir desempeño real antes de decidir una migración completa."
  }
]);

export const sesgoFamiliaridadModule = Object.freeze({
  id: MODULE_ID,
  order: 23,
  title: "Sesgo de familiaridad",
  shortTitle: "Familiaridad",
  category: "Evaluación de alternativas",
  description:
    "Evalúa si el directivo prefiere opciones conocidas por comodidad, confianza o hábito, aunque existan alternativas superiores.",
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

  const familiarityInfluence =
    typeof savedAnswer?.familiarityInfluence === "number" &&
    Number.isFinite(savedAnswer.familiarityInfluence)
      ? String(savedAnswer.familiarityInfluence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 24 · Evaluación de alternativas</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de familiaridad</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva favorece una opción conocida por confianza,
            historia o comodidad, sin compararla con alternativas usando evidencia equivalente.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="familiarity-scenario-title">
        <h3 id="familiarity-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa lleva cinco años trabajando con el mismo proveedor de tecnología comercial.
          El proveedor conoce bien los procesos internos y tiene buena relación con los equipos.
          Sin embargo, en el último año aumentaron los costos, la innovación se estancó y aparecieron
          nuevas soluciones con mejor automatización, analítica y soporte. Varias áreas prefieren no cambiar
          porque “ya sabemos cómo trabajar con ellos”. Debes recomendar cómo decidir.
        </p>
      </section>

      <section class="form-block" aria-labelledby="familiarity-options-title">
        <h3 id="familiarity-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no confundir confianza por familiaridad con desempeño superior.
        </p>

        <div class="exercise-grid" id="familiarityDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="familiarityInfluence">
          ¿Cuánto crees que la familiaridad con el proveedor actual está influyendo en la decisión?
        </label>

        <input
          class="form-control"
          id="familiarityInfluence"
          name="familiarityInfluence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 75"
          value="${escapeHtml(familiarityInfluence)}"
        />

        <p class="form-hint">
          0 significa influencia mínima. 100 significa que la familiaridad domina casi toda la decisión.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="familiarityReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="familiarityReflection"
          name="familiarityReflection"
          maxlength="2000"
          placeholder="¿Cómo compararías proveedor actual y alternativas sin dejar que la familiaridad domine?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona criterios objetivos, benchmark, costos, desempeño, innovación, riesgo, piloto y métricas.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-familiarity">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-familiarity">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="familiarityFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: lo conocido reduce ansiedad, pero no siempre maximiza valor.
        Evalúa lo familiar y lo nuevo con la misma matriz de criterios.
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

  const decisionContainer = root.querySelector("#familiarityDecisionOptions");
  const familiarityInput = root.querySelector("#familiarityInfluence");
  const reflectionInput = root.querySelector("#familiarityReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-familiarity']");
  const resetButton = root.querySelector("[data-action='reset-familiarity']");

  if (
    !decisionContainer ||
    !familiarityInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      familiarityInfluence: parseFamiliarityInfluence(familiarityInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  familiarityInput.addEventListener("input", persist);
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
      familiarityInfluence: parseFamiliarityInfluence(familiarityInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        familiarityInfluence: parseFamiliarityInfluence(familiarityInput.value),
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

function parseFamiliarityInfluence(value) {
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

  const familiarityInfluence = answer?.familiarityInfluence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof familiarityInfluence !== "number" || !Number.isFinite(familiarityInfluence)) {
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

  if (familiarityInfluence >= 55 && familiarityInfluence <= 90) {
    score += 24;
  } else if (familiarityInfluence > 90) {
    score += 16;
  } else if (familiarityInfluence >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "familiarity") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && familiarityInfluence >= 55) {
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
    familiarityInfluence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      familiarityInfluence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  familiarityInfluence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación compara lo conocido y lo nuevo con criterios equivalentes, reduciendo sesgo de familiaridad.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Negociar con el proveedor actual puede ser útil, pero no reemplaza una comparación objetiva con alternativas.");
  } else {
    items.push("La decisión parece favorecer la opción conocida por confianza o comodidad, más que por evidencia comparativa.");
  }

  if (familiarityInfluence >= 55) {
    items.push("Detectaste que la familiaridad pesa mucho en la decisión; reconocerlo permite corregir la evaluación.");
  } else {
    items.push("Podrías estar subestimando cuánto la relación histórica reduce la percepción de riesgo del proveedor actual.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para separar confianza relacional de desempeño verificable.");
  } else {
    items.push("La justificación es breve; agrega criterios, benchmark, costo total, desempeño, innovación, riesgo y piloto.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En compras estratégicas, pregunta: si no conociéramos al proveedor actual, ¿lo elegiríamos hoy frente a las alternativas?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#familiarityFeedback");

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
      Estimaste que la familiaridad influye <strong>${escapeHtml(result.familiarityInfluence)}%</strong>
      en la decisión y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de evaluación objetiva de alternativas fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const familiarityInput = root.querySelector("#familiarityInfluence");
  const reflectionInput = root.querySelector("#familiarityReflection");
  const feedback = root.querySelector("#familiarityFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (familiarityInput) {
    familiarityInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}