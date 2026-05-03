import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "falso-consenso";

const strategicKeywords = Object.freeze([
  "consenso",
  "cliente",
  "mercado",
  "equipo",
  "muestra",
  "segmento",
  "evidencia",
  "encuesta",
  "entrevista",
  "datos",
  "supuesto",
  "preferencia",
  "validación",
  "representativo",
  "sesgo",
  "divergencia",
  "stakeholder",
  "decisión",
  "hipótesis"
]);

const decisionOptions = Object.freeze([
  {
    id: "asumir-acuerdo-general",
    riskType: "false-consensus",
    title: "Asumir que la mayoría estará de acuerdo",
    description:
      "Avanzar porque el equipo directivo cree que clientes y áreas internas verán la propuesta como claramente conveniente."
  },
  {
    id: "validar-con-equipo-cercano",
    riskType: "partial",
    title: "Validar con el equipo más cercano",
    description:
      "Preguntar a líderes y clientes habituales, que suelen compartir la visión estratégica de la empresa."
  },
  {
    id: "medir-preferencias-segmentadas",
    riskType: "calibrated",
    title: "Medir preferencias por segmento",
    description:
      "Separar clientes, usuarios internos y stakeholders por segmento para detectar diferencias reales de percepción."
  },
  {
    id: "testear-hipotesis-consenso",
    riskType: "calibrated",
    title: "Testear la hipótesis de consenso",
    description:
      "Tratar el supuesto de acuerdo general como una hipótesis y validarlo con muestra representativa y evidencia externa."
  }
]);

export const falsoConsensoModule = Object.freeze({
  id: MODULE_ID,
  order: 20,
  title: "Efecto de falso consenso",
  shortTitle: "Falso consenso",
  category: "Validación de mercado",
  description:
    "Evalúa si el directivo sobreestima cuánto clientes, equipos o stakeholders comparten sus preferencias y supuestos.",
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

  const consensusEstimate =
    typeof savedAnswer?.consensusEstimate === "number" &&
    Number.isFinite(savedAnswer.consensusEstimate)
      ? String(savedAnswer.consensusEstimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 20 · Validación de mercado</p>
          <h2 id="moduleTitle" class="module-title">Efecto de falso consenso</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva asume que su visión es más compartida de lo que realmente es,
            especialmente cuando decide desde círculos cercanos o muestras poco representativas.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="false-consensus-scenario-title">
        <h3 id="false-consensus-scenario-title">Escenario directivo</h3>
        <p>
          El comité quiere rediseñar el modelo de atención al cliente, moviendo más interacciones hacia canales digitales
          y reduciendo soporte humano directo. Internamente, la idea parece obvia: es más eficiente, escalable y coherente
          con la estrategia. Sin embargo, no está claro si todos los segmentos de clientes valoran lo mismo. Algunos clientes
          grandes podrían preferir contacto humano, mientras clientes más pequeños podrían aceptar autoservicio si es rápido.
          Debes recomendar cómo validar si realmente existe consenso.
        </p>
      </section>

      <section class="form-block" aria-labelledby="false-consensus-options-title">
        <h3 id="false-consensus-options-title" class="form-label">
          Selecciona tu recomendación ejecutiva
        </h3>

        <p class="form-hint">
          La clave es no confundir acuerdo interno o cercanía con acuerdo real del mercado.
        </p>

        <div class="exercise-grid" id="falseConsensusDecisionOptions">
          ${decisionOptions.map(option => createDecisionCard(option, selectedDecisionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="consensusEstimate">
          ¿Qué porcentaje del mercado crees que comparte la preferencia del comité?
        </label>

        <input
          class="form-control"
          id="consensusEstimate"
          name="consensusEstimate"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 55"
          value="${escapeHtml(consensusEstimate)}"
        />

        <p class="form-hint">
          Considera que distintos segmentos pueden valorar canales, velocidad, costo y contacto humano de forma diferente.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="falseConsensusReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="falseConsensusReflection"
          name="falseConsensusReflection"
          maxlength="2000"
          placeholder="¿Cómo validarías si clientes y áreas internas realmente comparten esta preferencia? ¿Qué segmentos compararías?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona muestra representativa, segmentos, encuestas, entrevistas, datos de uso y divergencias de preferencia.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-false-consensus">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-false-consensus">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="falseConsensusFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando algo parece obvio para el comité, conviértelo en hipótesis.
        Pregunta quién podría no estar de acuerdo, por qué y en qué segmento.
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

  const decisionContainer = root.querySelector("#falseConsensusDecisionOptions");
  const consensusInput = root.querySelector("#consensusEstimate");
  const reflectionInput = root.querySelector("#falseConsensusReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-false-consensus']");
  const resetButton = root.querySelector("[data-action='reset-false-consensus']");

  if (
    !decisionContainer ||
    !consensusInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDecisionId: getSelectedDecisionId(decisionContainer),
      consensusEstimate: parseConsensusEstimate(consensusInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  consensusInput.addEventListener("input", persist);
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
      consensusEstimate: parseConsensusEstimate(consensusInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDecisionId: getSelectedDecisionId(decisionContainer),
        consensusEstimate: parseConsensusEstimate(consensusInput.value),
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

function parseConsensusEstimate(value) {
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

  const consensusEstimate = answer?.consensusEstimate;

  if (!selectedDecisionId) {
    return {
      score: 0,
      error: "Debes seleccionar una recomendación ejecutiva antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof consensusEstimate !== "number" || !Number.isFinite(consensusEstimate)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación de consenso entre 0 y 100.",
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

  if (consensusEstimate >= 35 && consensusEstimate <= 65) {
    score += 26;
  } else if (consensusEstimate > 65 && consensusEstimate <= 80) {
    score += 14;
  } else if (consensusEstimate > 80) {
    score += 4;
  } else {
    score += 16;
  }

  score += reflectionScore.score;

  if (selectedDecision.riskType === "false-consensus" && consensusEstimate > 70) {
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
    consensusEstimate,
    selectedDecisionTitle: selectedDecision.title,
    selectedDecisionType: selectedDecision.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      consensusEstimate,
      selectedDecision,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  consensusEstimate,
  selectedDecision,
  reflectionScore
}) {
  const items = [];

  if (selectedDecision.riskType === "calibrated") {
    items.push("Tu recomendación trata el acuerdo percibido como hipótesis y busca evidencia representativa por segmento.");
  } else if (selectedDecision.riskType === "partial") {
    items.push("Validar con el círculo cercano ayuda, pero puede reforzar falso consenso si no incluyes segmentos divergentes.");
  } else {
    items.push("La decisión parece asumir acuerdo amplio sin evidencia suficiente del mercado o stakeholders.");
  }

  if (consensusEstimate <= 65) {
    items.push("Tu estimación reconoce que la preferencia del comité podría no ser compartida por todos los segmentos.");
  } else if (consensusEstimate <= 80) {
    items.push("Tu estimación es alta; conviene demostrar representatividad antes de asumir consenso del mercado.");
  } else {
    items.push("Tu estimación sugiere posible falso consenso: estás atribuyendo acuerdo amplio a una preferencia interna.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta mecanismos para detectar divergencias entre segmentos y validar preferencias reales.");
  } else {
    items.push("La justificación es breve; agrega muestra representativa, segmentos, entrevistas, encuestas y datos de uso.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En validación de mercado, pregunta: ¿quién no piensa como nosotros y qué evidencia tenemos de eso?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#falseConsensusFeedback");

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
      Estimaste que <strong>${escapeHtml(result.consensusEstimate)}%</strong>
      del mercado comparte la preferencia del comité y elegiste:
      <strong>${escapeHtml(result.selectedDecisionTitle)}</strong>.
      Tu puntaje de validación de consenso fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const decisionCards = root.querySelectorAll("[data-decision-id]");
  const consensusInput = root.querySelector("#consensusEstimate");
  const reflectionInput = root.querySelector("#falseConsensusReflection");
  const feedback = root.querySelector("#falseConsensusFeedback");

  decisionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (consensusInput) {
    consensusInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}