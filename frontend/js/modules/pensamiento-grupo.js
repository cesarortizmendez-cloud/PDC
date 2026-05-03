import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "pensamiento-grupo";

const strategicKeywords = Object.freeze([
  "disenso",
  "evidencia",
  "riesgo",
  "alternativa",
  "supuesto",
  "cliente",
  "mercado",
  "competidor",
  "escenario",
  "premortem",
  "abogado del diablo",
  "señales",
  "incentivos",
  "decisión",
  "independiente",
  "criterios",
  "sesgo"
]);

const interventionOptions = Object.freeze([
  {
    id: "seguir-consenso",
    riskType: "groupthink",
    title: "Seguir el consenso del comité",
    description:
      "Avanzar con la decisión porque todos parecen alineados y cuestionarla podría retrasar la ejecución."
  },
  {
    id: "pedir-votacion-publica",
    riskType: "partial",
    title: "Pedir votación pública inmediata",
    description:
      "Solicitar que cada ejecutivo vote frente al grupo para cerrar rápido la decisión."
  },
  {
    id: "disenso-estructurado",
    riskType: "calibrated",
    title: "Activar disenso estructurado",
    description:
      "Asignar roles críticos, pedir evidencia contraria y separar evaluación individual de discusión grupal."
  },
  {
    id: "premortem-estrategico",
    riskType: "calibrated",
    title: "Realizar premortem estratégico",
    description:
      "Imaginar que la decisión fracasó dentro de 12 meses y mapear causas probables antes de aprobar."
  }
]);

export const pensamientoGrupoModule = Object.freeze({
  id: MODULE_ID,
  order: 5,
  title: "Pensamiento de grupo",
  shortTitle: "Pensamiento de grupo",
  category: "Decisión colectiva",
  description:
    "Evalúa si el directivo protege el consenso del grupo o crea condiciones para disenso, evidencia contraria y análisis independiente.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedInterventionId =
    typeof savedAnswer?.selectedInterventionId === "string"
      ? savedAnswer.selectedInterventionId
      : "";

  const dissentScore =
    typeof savedAnswer?.dissentScore === "number" && Number.isFinite(savedAnswer.dissentScore)
      ? String(savedAnswer.dissentScore)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 05 · Decisión colectiva</p>
          <h2 id="moduleTitle" class="module-title">Pensamiento de grupo</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva detecta conformidad excesiva
            y crea mecanismos para que emerjan dudas, riesgos y alternativas antes de decidir.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="groupthink-scenario-title">
        <h3 id="groupthink-scenario-title">Escenario directivo</h3>
        <p>
          El comité ejecutivo está evaluando adquirir una startup para acelerar la entrada a un nuevo mercado.
          El CEO se muestra muy entusiasmado, el director comercial apoya la compra y nadie quiere parecer
          demasiado conservador. En la reunión, varias personas asienten rápidamente, pero hay poca discusión
          sobre integración cultural, riesgos tecnológicos, dependencia de fundadores y supuestos de crecimiento.
          Debes intervenir antes de que el comité apruebe la operación.
        </p>
      </section>

      <section class="form-block" aria-labelledby="groupthink-options-title">
        <h3 id="groupthink-options-title" class="form-label">
          Selecciona tu intervención en el comité
        </h3>

        <p class="form-hint">
          El objetivo es observar si proteges el consenso o si mejoras la calidad del desacuerdo productivo.
        </p>

        <div class="exercise-grid" id="groupthinkInterventionOptions">
          ${interventionOptions.map(option => createInterventionCard(option, selectedInterventionId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="dissentScore">
          ¿Qué tan sano percibes el nivel actual de disenso en la reunión?
        </label>

        <input
          class="form-control"
          id="dissentScore"
          name="dissentScore"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 35"
          value="${escapeHtml(dissentScore)}"
        />

        <p class="form-hint">
          0 significa ausencia total de cuestionamiento. 100 significa debate robusto, seguro y basado en evidencia.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="groupthinkReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="groupthinkReflection"
          name="groupthinkReflection"
          maxlength="2000"
          placeholder="¿Qué señales indican conformidad excesiva? ¿Cómo crearías disenso seguro sin bloquear la decisión?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona disenso, evidencia contraria, roles críticos, votación independiente y supuestos.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-groupthink">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-groupthink">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="groupthinkFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: un comité sano no es el que evita el conflicto, sino el que transforma
        el desacuerdo en información útil antes de comprometer recursos estratégicos.
      </p>
    </article>
  `;
}

function createInterventionCard(option, selectedInterventionId) {
  const isSelected = selectedInterventionId === option.id;

  return `
    <button
      class="option-card"
      type="button"
      data-intervention-id="${escapeHtml(option.id)}"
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

  const interventionContainer = root.querySelector("#groupthinkInterventionOptions");
  const dissentScoreInput = root.querySelector("#dissentScore");
  const reflectionInput = root.querySelector("#groupthinkReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-groupthink']");
  const resetButton = root.querySelector("[data-action='reset-groupthink']");

  if (!interventionContainer || !dissentScoreInput || !reflectionInput || !evaluateButton || !resetButton) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedInterventionId: getSelectedInterventionId(interventionContainer),
      dissentScore: parseDissentScore(dissentScoreInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  dissentScoreInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  interventionContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-intervention-id]");

    if (!card) {
      return;
    }

    interventionContainer.querySelectorAll("[data-intervention-id]").forEach(item => {
      item.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");
    persist();
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedInterventionId: getSelectedInterventionId(interventionContainer),
      dissentScore: parseDissentScore(dissentScoreInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedInterventionId: getSelectedInterventionId(interventionContainer),
        dissentScore: parseDissentScore(dissentScoreInput.value),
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

function parseDissentScore(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getSelectedInterventionId(interventionContainer) {
  const selectedCard = interventionContainer.querySelector("[aria-pressed='true']");
  return selectedCard?.dataset?.interventionId ?? "";
}

function evaluate(answer) {
  const selectedInterventionId =
    typeof answer?.selectedInterventionId === "string"
      ? answer.selectedInterventionId
      : "";

  const dissentScore = answer?.dissentScore;

  if (!selectedInterventionId) {
    return {
      score: 0,
      error: "Debes seleccionar una intervención antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof dissentScore !== "number" || !Number.isFinite(dissentScore)) {
    return {
      score: 0,
      error: "Debes ingresar un nivel de disenso entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedIntervention = interventionOptions.find(
    option => option.id === selectedInterventionId
  );

  if (!selectedIntervention) {
    return {
      score: 0,
      error: "La intervención seleccionada no es válida.",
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

  if (selectedIntervention.riskType === "calibrated") {
    score += 44;
  } else if (selectedIntervention.riskType === "partial") {
    score += 18;
  } else {
    score += 4;
  }

  if (dissentScore >= 20 && dissentScore <= 45) {
    score += 24;
  } else if (dissentScore < 20) {
    score += 16;
  } else if (dissentScore > 75) {
    score += 8;
  } else {
    score += 14;
  }

  score += reflectionScore.score;

  if (selectedIntervention.riskType === "groupthink") {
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
    dissentScore,
    selectedInterventionTitle: selectedIntervention.title,
    selectedInterventionType: selectedIntervention.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      dissentScore,
      selectedIntervention,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  dissentScore,
  selectedIntervention,
  reflectionScore
}) {
  const items = [];

  if (selectedIntervention.riskType === "calibrated") {
    items.push("Tu intervención crea disenso estructurado sin bloquear la decisión, lo que mejora la calidad del juicio colectivo.");
  } else if (selectedIntervention.riskType === "partial") {
    items.push("Una votación pública puede acelerar la decisión, pero también reforzar presión social y conformidad.");
  } else {
    items.push("Seguir el consenso sin tensión crítica aumenta el riesgo de pensamiento de grupo.");
  }

  if (dissentScore <= 45) {
    items.push("Detectaste que el nivel de disenso es bajo o insuficiente; esa es una señal crítica en decisiones de alto impacto.");
  } else if (dissentScore > 75) {
    items.push("Percibiste mucho disenso; revisa si realmente existe debate profundo o si estás sobreestimando la calidad del desacuerdo.");
  } else {
    items.push("Percibiste un disenso moderado; conviene convertirlo en evidencia, escenarios y criterios explícitos.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta mecanismos concretos para transformar desacuerdo en aprendizaje ejecutivo.");
  } else {
    items.push("La justificación es breve; agrega cómo recogerías opiniones independientes y evidencia contraria.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En comités estratégicos, pide primero opiniones individuales por escrito y luego abre discusión grupal.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#groupthinkFeedback");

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
      Evaluaste el disenso actual en <strong>${escapeHtml(result.dissentScore)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedInterventionTitle)}</strong>.
      Tu puntaje de protección contra pensamiento de grupo fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const interventionCards = root.querySelectorAll("[data-intervention-id]");
  const dissentScoreInput = root.querySelector("#dissentScore");
  const reflectionInput = root.querySelector("#groupthinkReflection");
  const feedback = root.querySelector("#groupthinkFeedback");

  interventionCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (dissentScoreInput) {
    dissentScoreInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}