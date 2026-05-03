import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-representatividad";

const strategicKeywords = Object.freeze([
  "representatividad",
  "muestra",
  "tasa base",
  "evidencia",
  "datos",
  "probabilidad",
  "cliente",
  "mercado",
  "segmento",
  "histórico",
  "benchmark",
  "comparación",
  "supuesto",
  "patrón",
  "validación",
  "riesgo",
  "señal",
  "caso",
  "criterio"
]);

const decisionOptions = Object.freeze([
  {
    id: "concluir-por-parecido",
    riskType: "representativeness",
    title: "Concluir por parecido con casos exitosos",
    description:
      "Avanzar porque el cliente, mercado o perfil observado se parece mucho a casos anteriores que funcionaron bien."
  },
  {
    id: "buscar-mas-parecidos",
    riskType: "partial",
    title: "Buscar más casos parecidos",
    description:
      "Revisar otros ejemplos similares para reforzar si el patrón observado realmente se repite."
  },
  {
    id: "contrastar-con-tasa-base",
    riskType: "calibrated",
    title: "Contrastar con tasa base",
    description:
      "Comparar el caso observado con probabilidades históricas, frecuencia real, muestra y segmentos equivalentes."
  },
  {
    id: "validar-muestra-representativa",
    riskType: "calibrated",
    title: "Validar con muestra representativa",
    description:
      "Diseñar una validación más amplia que incluya casos favorables, neutros y desfavorables antes de escalar."
  }
]);

export const sesgoRepresentatividadModule = Object.freeze({
  id: MODULE_ID,
  order: 27,
  title: "Sesgo de representatividad",
  shortTitle: "Representatividad",
  category: "Evaluación probabilística",
  description:
    "Evalúa si el directivo juzga una situación por su parecido con un patrón conocido, ignorando tasa base, muestra o evidencia estadística.",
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

  const patternConfidence =
    typeof savedAnswer?.patternConfidence === "number" &&
    Number.isFinite(savedAnswer.patternConfidence)
      ? String(savedAnswer.patternConfidence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 27 · Evaluación probabilística</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de representatividad</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva confunde parecido con probabilidad,
            asumiendo que un caso será exitoso porque se parece a casos anteriores que funcionaron.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="representativeness-scenario-title">
        <h3 id="representativeness-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa evalúa vender una solución premium a un nuevo tipo de cliente. El primer prospecto entrevistado
          se parece mucho a los clientes más rentables actuales: tiene tamaño similar, habla el mismo lenguaje,
          declara dolores parecidos y muestra entusiasmo. El equipo comercial concluye que este nuevo segmento
          “es igual al segmento ganador” y propone invertir fuerte. Sin embargo, solo se han entrevistado cinco empresas,
          tres fueron referidas por socios cercanos y no hay datos suficientes sobre conversión, presupuesto real ni ciclo de compra.
        </p>
      </section>

      <section class="form-block" aria-labelledby="representativeness-options-title">
        <h3 id="representativeness-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no confundir similitud superficial con probabilidad real de éxito comercial.
        </p>

        <div class="exercise-grid" id="representativenessDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="patternConfidence">
          ¿Qué tan confiable crees que es el parecido observado como predictor de éxito?
        </label>

        <input
          class="form-control"
          id="patternConfidence"
          name="patternConfidence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 45"
          value="${escapeHtml(patternConfidence)}"
        />

        <p class="form-hint">
          0 significa que el parecido no predice casi nada. 100 significa que el parecido basta para decidir.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="representativenessReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="representativenessReflection"
          name="representativenessReflection"
          maxlength="2000"
          placeholder="¿Qué datos pedirías para saber si el parecido representa probabilidad real? ¿Cómo validarías la muestra?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona tasa base, muestra, conversión, presupuesto, segmento, evidencia histórica y validación.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-representativeness">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-representativeness">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="representativenessFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando algo “se parece” a un caso exitoso, pregunta qué tasa base,
        muestra y evidencia demostrarían que el parecido predice realmente el resultado.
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

  const decisionContainer = root.querySelector("#representativenessDecisionOptions");
  const patternInput = root.querySelector("#patternConfidence");
  const reflectionInput = root.querySelector("#representativenessReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-representativeness']");
  const resetButton = root.querySelector("[data-action='reset-representativeness']");

  if (
    !decisionContainer ||
    !patternInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      patternConfidence: parsePatternConfidence(patternInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  patternInput.addEventListener("input", persist);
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
      patternConfidence: parsePatternConfidence(patternInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        patternConfidence: parsePatternConfidence(patternInput.value),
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

function parsePatternConfidence(value) {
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

  const patternConfidence = answer?.patternConfidence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof patternConfidence !== "number" || !Number.isFinite(patternConfidence)) {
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

  if (patternConfidence >= 25 && patternConfidence <= 55) {
    score += 26;
  } else if (patternConfidence > 55 && patternConfidence <= 75) {
    score += 14;
  } else if (patternConfidence > 75) {
    score += 4;
  } else {
    score += 16;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "representativeness" && patternConfidence > 65) {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && patternConfidence <= 55) {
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
    patternConfidence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      patternConfidence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  patternConfidence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación evita decidir solo por parecido y exige tasa base, muestra y validación representativa.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Buscar más casos parecidos puede ayudar, pero también puede reforzar el sesgo si no incluyes casos diferentes o desfavorables.");
  } else {
    items.push("La decisión parece asumir que el parecido con casos exitosos predice éxito, aumentando riesgo de representatividad.");
  }

  if (patternConfidence <= 55) {
    items.push("Tu estimación reconoce que el parecido observado no basta para inferir probabilidad real de éxito.");
  } else if (patternConfidence <= 75) {
    items.push("Tu confianza en el patrón es moderadamente alta; conviene reforzar con datos de conversión y muestra más amplia.");
  } else {
    items.push("Tu confianza en el parecido es alta para una muestra pequeña y sesgada; revisa tasa base y casos no favorables.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para separar señal superficial, muestra limitada y evidencia predictiva.");
  } else {
    items.push("La justificación es breve; agrega tasa base, muestra, histórico, conversión, presupuesto, benchmark y validación.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En evaluación comercial, pregunta: ¿el caso se parece a un ganador o realmente pertenece a una población con alta probabilidad de éxito?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#representativenessFeedback");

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
      Estimaste que el parecido observado es confiable en <strong>${escapeHtml(result.patternConfidence)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de evaluación probabilística fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const patternInput = root.querySelector("#patternConfidence");
  const reflectionInput = root.querySelector("#representativenessReflection");
  const feedback = root.querySelector("#representativenessFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (patternInput) {
    patternInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}