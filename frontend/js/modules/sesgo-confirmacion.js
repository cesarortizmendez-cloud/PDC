import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-confirmacion";

const evidenceOptions = Object.freeze([
  {
    id: "clientes-interesados",
    type: "confirming",
    title: "Entrevistar a los clientes más interesados",
    description:
      "Profundizar con los tres clientes grandes que solicitaron funciones premium y parecen validar la oportunidad."
  },
  {
    id: "negocios-perdidos",
    type: "disconfirming",
    title: "Analizar negocios perdidos",
    description:
      "Revisar clientes que rechazaron propuestas similares para entender por qué no percibieron valor suficiente."
  },
  {
    id: "riesgo-fuga-precio",
    type: "disconfirming",
    title: "Medir sensibilidad al precio",
    description:
      "Simular escenarios de aumento de precio para detectar fricción, objeciones y riesgo de pérdida de clientes."
  },
  {
    id: "equipo-comercial-optimista",
    type: "confirming",
    title: "Consultar al equipo comercial más optimista",
    description:
      "Pedir estimaciones al grupo que defiende con más fuerza el lanzamiento de la suscripción premium."
  },
  {
    id: "fracaso-competidores",
    type: "disconfirming",
    title: "Estudiar fracasos de competidores",
    description:
      "Investigar ofertas premium similares que no despegaron y mapear las causas de adopción débil."
  },
  {
    id: "narrativa-directorio",
    type: "confirming",
    title: "Construir narrativa para el directorio",
    description:
      "Preparar argumentos que conecten el lanzamiento con innovación, diferenciación y crecimiento estratégico."
  }
]);

const strategicKeywords = Object.freeze([
  "refutar",
  "contradecir",
  "riesgo",
  "hipótesis",
  "evidencia",
  "cliente",
  "mercado",
  "precio",
  "competidor",
  "cancelar",
  "pausar",
  "rediseñar",
  "supuesto",
  "validar"
]);

export const sesgoConfirmacionModule = Object.freeze({
  id: MODULE_ID,
  order: 1,
  title: "Sesgo de confirmación",
  shortTitle: "Confirmación",
  category: "Percepción del entorno",
  description:
    "Evalúa si el directivo busca evidencia que desafía su hipótesis estratégica o si privilegia información que la confirma.",
  estimatedTime: "6–8 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedIds = Array.isArray(savedAnswer?.selectedEvidenceIds)
    ? savedAnswer.selectedEvidenceIds
    : [];

  const reflection = typeof savedAnswer?.reflection === "string"
    ? savedAnswer.reflection
    : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 01 · Percepción estratégica</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de confirmación</h2>
          <p class="module-description">
            Este ejercicio observa si, ante una hipótesis atractiva, buscas evidencia crítica
            capaz de invalidarla antes de comprometer recursos ejecutivos.
          </p>
        </div>

        <span class="module-badge">6–8 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="confirmation-scenario-title">
        <h3 id="confirmation-scenario-title">Escenario directivo</h3>
        <p>
          Tu empresa B2B evalúa lanzar una plataforma de suscripción premium para clientes corporativos.
          El equipo comercial afirma que “el mercado está listo” porque tres clientes grandes pidieron
          más funciones. Antes de aprobar una inversión relevante, debes decidir qué evidencia solicitarás
          para leer mejor el entorno.
        </p>
      </section>

      <section aria-labelledby="confirmation-evidence-title">
        <h3 id="confirmation-evidence-title" class="form-label">
          Selecciona hasta 3 evidencias antes de decidir
        </h3>

        <p class="form-hint">
          El objetivo no es elegir lo más cómodo, sino lo que mejora la calidad de la percepción estratégica.
        </p>

        <div class="exercise-grid" id="confirmationEvidenceOptions">
          ${evidenceOptions.map(option => createEvidenceCard(option, selectedIds)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="confirmationReflection">
          Reflexión directiva
        </label>

        <textarea
          class="form-control"
          id="confirmationReflection"
          name="confirmationReflection"
          maxlength="2000"
          placeholder="¿Qué dato podría demostrar que la hipótesis de lanzamiento está equivocada? ¿Qué decisión tomarías si aparece ese dato?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta explicita qué evidencia podría refutar, pausar o rediseñar la iniciativa.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-confirmation">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-confirmation">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="confirmationFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: antes de aprobar una iniciativa, define qué evidencia haría cancelar,
        pausar o rediseñar la decisión. Eso reduce la tendencia a confirmar la narrativa favorita.
      </p>
    </article>
  `;
}

function createEvidenceCard(option, selectedIds) {
  const isSelected = selectedIds.includes(option.id);

  return `
    <button
      class="option-card"
      type="button"
      data-evidence-id="${escapeHtml(option.id)}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      <h4>${escapeHtml(option.title)}</h4>
      <p>${escapeHtml(option.description)}</p>
    </button>
  `;
}

function hydrate(context) {
  const { root, saveAnswer, completeModule, resetModule, refreshDashboard } = context;

  const evidenceContainer = root.querySelector("#confirmationEvidenceOptions");
  const reflectionInput = root.querySelector("#confirmationReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-confirmation']");
  const resetButton = root.querySelector("[data-action='reset-confirmation']");

  if (!evidenceContainer || !reflectionInput || !evaluateButton || !resetButton) {
    return;
  }

  evidenceContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-evidence-id]");

    if (!card) {
      return;
    }

    const selectedCards = Array.from(
      evidenceContainer.querySelectorAll("[aria-pressed='true']")
    );

    const isPressed = card.getAttribute("aria-pressed") === "true";

    if (!isPressed && selectedCards.length >= 3) {
      window.alert("Selecciona máximo 3 evidencias para forzar priorización ejecutiva.");
      return;
    }

    card.setAttribute("aria-pressed", String(!isPressed));
    persistCurrentAnswer(evidenceContainer, reflectionInput, saveAnswer);
  });

  reflectionInput.addEventListener("input", () => {
    persistCurrentAnswer(evidenceContainer, reflectionInput, saveAnswer);
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedEvidenceIds: getSelectedEvidenceIds(evidenceContainer),
      reflection: reflectionInput.value
    });

    completeModule(MODULE_ID, buildScorePayload(result.score));
    saveAnswer(MODULE_ID, {
      selectedEvidenceIds: getSelectedEvidenceIds(evidenceContainer),
      reflection: normalizeText(reflectionInput.value, 2000),
      lastResult: result
    });

    renderFeedback(root, result);
    refreshDashboard();
  });

  resetButton.addEventListener("click", () => {
    reset(root);
    resetModule(MODULE_ID);
    refreshDashboard();
  });
}

function persistCurrentAnswer(evidenceContainer, reflectionInput, saveAnswer) {
  saveAnswer(MODULE_ID, {
    selectedEvidenceIds: getSelectedEvidenceIds(evidenceContainer),
    reflection: normalizeText(reflectionInput.value, 2000)
  });
}

function getSelectedEvidenceIds(evidenceContainer) {
  return Array.from(evidenceContainer.querySelectorAll("[aria-pressed='true']"))
    .map(card => card.dataset.evidenceId)
    .filter(Boolean);
}

function evaluate(answer) {
  const selectedEvidenceIds = Array.isArray(answer?.selectedEvidenceIds)
    ? answer.selectedEvidenceIds
    : [];

  if (selectedEvidenceIds.length === 0) {
    return {
      score: 0,
      error: "Debes seleccionar al menos una evidencia antes de evaluar.",
      feedbackItems: []
    };
  }

  const selectedOptions = evidenceOptions.filter(option =>
    selectedEvidenceIds.includes(option.id)
  );

  const disconfirmingCount = selectedOptions.filter(
    option => option.type === "disconfirming"
  ).length;

  const confirmingCount = selectedOptions.filter(
    option => option.type === "confirming"
  ).length;

  const reflection = normalizeText(answer?.reflection, 2000);

  const reflectionScore = scoreReflectionQuality(reflection, {
    minimumWords: 18,
    strongWords: 42,
    strategicKeywords
  });

  let score = 0;

  score += disconfirmingCount * 24;
  score -= confirmingCount >= 2 ? 12 : 0;
  score += selectedEvidenceIds.length === 3 ? 8 : 3;
  score += reflectionScore.score;

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskData = getRiskFromScore(finalScore);

  return {
    score: finalScore,
    risk: riskData.risk,
    label: riskData.label,
    className: riskData.className,
    textClassName: riskData.textClassName,
    selectedCount: selectedEvidenceIds.length,
    disconfirmingCount,
    confirmingCount,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      disconfirmingCount,
      confirmingCount,
      reflectionScore
    })
  };
}

function buildFeedbackItems({ disconfirmingCount, confirmingCount, reflectionScore }) {
  const items = [];

  if (disconfirmingCount >= 2) {
    items.push("Incluiste evidencia capaz de tensionar o refutar la hipótesis inicial.");
  } else {
    items.push("Faltó seleccionar más evidencia contraria a la hipótesis favorita.");
  }

  if (confirmingCount >= 2) {
    items.push("Hay riesgo de privilegiar señales cómodas o políticamente convenientes.");
  } else {
    items.push("Tu selección no depende excesivamente de evidencia confirmatoria.");
  }

  if (reflectionScore.wordCount >= 18) {
    items.push("La reflexión agrega contexto útil para convertir el ejercicio en aprendizaje ejecutivo.");
  } else {
    items.push("La reflexión es breve; conviene explicitar qué dato haría cancelar, pausar o rediseñar.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu reflexión: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#confirmationFeedback");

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
      Seleccionaste <strong>${result.selectedCount}</strong> evidencias:
      <strong>${result.disconfirmingCount}</strong> tensionan la hipótesis y
      <strong>${result.confirmingCount}</strong> tienden a reforzarla.
      Tu puntaje de disciplina crítica fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const evidenceCards = root.querySelectorAll("[data-evidence-id]");
  const reflectionInput = root.querySelector("#confirmationReflection");
  const feedback = root.querySelector("#confirmationFeedback");

  evidenceCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}