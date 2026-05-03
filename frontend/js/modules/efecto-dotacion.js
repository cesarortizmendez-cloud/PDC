import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "efecto-dotacion";

const strategicKeywords = Object.freeze([
  "dotación",
  "valor",
  "activo",
  "mercado",
  "evidencia",
  "costo",
  "oportunidad",
  "cliente",
  "precio",
  "benchmark",
  "alternativa",
  "desinvertir",
  "vender",
  "mantener",
  "retorno",
  "riesgo",
  "comparación",
  "criterio",
  "supuesto",
  "portafolio"
]);

const decisionOptions = Object.freeze([
  {
    id: "mantener-activo-propio",
    riskType: "endowment",
    title: "Mantener el activo porque es estratégico",
    description:
      "Conservar la unidad o producto porque ha sido construido internamente, tiene historia y representa capacidades propias."
  },
  {
    id: "pedir-mayor-valoracion",
    riskType: "partial",
    title: "Exigir una valoración más alta",
    description:
      "No vender ni cerrar a menos que el mercado reconozca un valor mucho mayor al ofrecido actualmente."
  },
  {
    id: "comparar-valor-mercado",
    riskType: "calibrated",
    title: "Comparar valor interno con valor de mercado",
    description:
      "Evaluar el activo con benchmarks, flujos futuros, costo de oportunidad, riesgo y alternativas de uso de capital."
  },
  {
    id: "evaluar-portafolio",
    riskType: "calibrated",
    title: "Evaluar como decisión de portafolio",
    description:
      "Decidir si mantener, vender, cerrar o rediseñar según retorno esperado frente a otras oportunidades estratégicas."
  }
]);

export const efectoDotacionModule = Object.freeze({
  id: MODULE_ID,
  order: 31,
  title: "Efecto dotación",
  shortTitle: "Dotación",
  category: "Gestión de portafolio",
  description:
    "Evalúa si el directivo sobrevalora activos, proyectos o unidades por pertenencia, historia o inversión emocional.",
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

  const ownershipInfluence =
    typeof savedAnswer?.ownershipInfluence === "number" &&
    Number.isFinite(savedAnswer.ownershipInfluence)
      ? String(savedAnswer.ownershipInfluence)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 31 · Gestión de portafolio</p>
          <h2 id="moduleTitle" class="module-title">Efecto dotación</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva sobrevalora un activo o proyecto
            porque pertenece a la empresa, fue construido internamente o tiene valor simbólico.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="endowment-scenario-title">
        <h3 id="endowment-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa posee una unidad de negocio creada hace ocho años. Fue importante para el crecimiento inicial,
          pero hoy consume capital, crece poco y tiene márgenes decrecientes. Un competidor ofrece comprarla por un valor
          razonable según múltiplos de mercado. Parte del comité rechaza la oferta porque “esta unidad es parte de nuestra identidad”
          y porque internamente se cree que vale mucho más. Debes recomendar cómo evaluar la decisión.
        </p>
      </section>

      <section class="form-block" aria-labelledby="endowment-options-title">
        <h3 id="endowment-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es separar valor emocional o histórico de valor económico y estratégico futuro.
        </p>

        <div class="exercise-grid" id="endowmentDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="ownershipInfluence">
          ¿Cuánto crees que la pertenencia e historia del activo influyen en la valoración del comité?
        </label>

        <input
          class="form-control"
          id="ownershipInfluence"
          name="ownershipInfluence"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 80"
          value="${escapeHtml(ownershipInfluence)}"
        />

        <p class="form-hint">
          0 significa baja influencia emocional. 100 significa que la pertenencia domina casi toda la valoración.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="endowmentReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="endowmentReflection"
          name="endowmentReflection"
          maxlength="2000"
          placeholder="¿Cómo separarías valor de mercado, valor estratégico futuro y apego interno al activo?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona valor de mercado, flujos futuros, costo de oportunidad, alternativas, benchmark, riesgo y portafolio.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-endowment">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-endowment">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="endowmentFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: pregúntate si comprarías hoy ese mismo activo al precio que crees que vale.
        Si la respuesta es no, probablemente estás sobrevalorando lo que ya posees.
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

  const decisionContainer = root.querySelector("#endowmentDecisionOptions");
  const ownershipInput = root.querySelector("#ownershipInfluence");
  const reflectionInput = root.querySelector("#endowmentReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-endowment']");
  const resetButton = root.querySelector("[data-action='reset-endowment']");

  if (
    !decisionContainer ||
    !ownershipInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      ownershipInfluence: parseOwnershipInfluence(ownershipInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  ownershipInput.addEventListener("input", persist);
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
      ownershipInfluence: parseOwnershipInfluence(ownershipInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        ownershipInfluence: parseOwnershipInfluence(ownershipInput.value),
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

function parseOwnershipInfluence(value) {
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

  const ownershipInfluence = answer?.ownershipInfluence;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof ownershipInfluence !== "number" || !Number.isFinite(ownershipInfluence)) {
    return {
      score: 0,
      error: "Debes ingresar una influencia de pertenencia entre 0 y 100.",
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

  if (ownershipInfluence >= 55 && ownershipInfluence <= 90) {
    score += 24;
  } else if (ownershipInfluence > 90) {
    score += 16;
  } else if (ownershipInfluence >= 30) {
    score += 14;
  } else {
    score += 6;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "endowment") {
    score -= 18;
  }

  if (selectedDecision.riskType === "calibrated" && ownershipInfluence >= 55) {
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
    ownershipInfluence,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      ownershipInfluence,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  ownershipInfluence,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación separa valor histórico o emocional de valor económico futuro.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Exigir mayor valoración puede ser razonable, pero debe justificarse con mercado, flujos y alternativas reales.");
  } else {
    items.push("La decisión parece sobrevalorar el activo por pertenencia, identidad o historia interna.");
  }

  if (ownershipInfluence >= 55) {
    items.push("Detectaste que la propiedad del activo influye mucho en la valoración; ese reconocimiento ayuda a corregir el sesgo.");
  } else {
    items.push("Podrías estar subestimando cuánto el apego interno eleva la valoración percibida del activo.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta criterios para comparar valor de mercado, retorno futuro y costo de oportunidad.");
  } else {
    items.push("La justificación es breve; agrega benchmark, flujos futuros, costo de oportunidad, riesgo y alternativas de portafolio.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En gestión de portafolio, pregunta: si este activo no fuera nuestro, ¿cuánto estaríamos dispuestos a pagar por él hoy?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#endowmentFeedback");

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
      Estimaste que la pertenencia influye <strong>${escapeHtml(result.ownershipInfluence)}%</strong>
      en la valoración y elegiste: <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de gestión objetiva de portafolio fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const ownershipInput = root.querySelector("#ownershipInfluence");
  const reflectionInput = root.querySelector("#endowmentReflection");
  const feedback = root.querySelector("#endowmentFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (ownershipInput) {
    ownershipInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}