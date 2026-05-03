import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "sesgo-atribucion-fundamental";

const strategicKeywords = Object.freeze([
  "sistema",
  "proceso",
  "incentivos",
  "carga",
  "contexto",
  "información",
  "recursos",
  "capacidad",
  "equipo",
  "liderazgo",
  "métrica",
  "causa raíz",
  "evidencia",
  "cliente",
  "operación",
  "supuesto",
  "estructura",
  "responsabilidad",
  "aprendizaje"
]);

const diagnosisOptions = Object.freeze([
  {
    id: "culpar-equipo",
    riskType: "attribution-error",
    title: "Atribuirlo a bajo compromiso del equipo",
    description:
      "Concluir que el equipo no ejecutó con suficiente disciplina, foco o sentido de responsabilidad."
  },
  {
    id: "cambiar-lider",
    riskType: "partial",
    title: "Cambiar al líder responsable",
    description:
      "Reemplazar a la persona a cargo para elevar exigencia y enviar una señal clara de accountability."
  },
  {
    id: "analizar-causa-raiz",
    riskType: "calibrated",
    title: "Analizar causa raíz sistémica",
    description:
      "Investigar procesos, incentivos, carga de trabajo, recursos, información disponible y coordinación entre áreas."
  },
  {
    id: "revisar-sistema-metricas",
    riskType: "calibrated",
    title: "Revisar sistema de métricas e incentivos",
    description:
      "Evaluar si los indicadores, metas y prioridades empujaron conductas contrarias al resultado esperado."
  }
]);

export const sesgoAtribucionFundamentalModule = Object.freeze({
  id: MODULE_ID,
  order: 12,
  title: "Sesgo de atribución fundamental",
  shortTitle: "Atribución",
  category: "Diagnóstico organizacional",
  description:
    "Evalúa si el directivo explica fallas por rasgos personales, ignorando factores de sistema, contexto e incentivos.",
  estimatedTime: "7–9 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const selectedDiagnosisId =
    typeof savedAnswer?.selectedDiagnosisId === "string"
      ? savedAnswer.selectedDiagnosisId
      : "";

  const systemWeight =
    typeof savedAnswer?.systemWeight === "number" &&
    Number.isFinite(savedAnswer.systemWeight)
      ? String(savedAnswer.systemWeight)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 12 · Diagnóstico organizacional</p>
          <h2 id="moduleTitle" class="module-title">Sesgo de atribución fundamental</h2>
          <p class="module-description">
            Este ejercicio evalúa si una persona directiva explica un fallo por rasgos del equipo,
            o si investiga causas sistémicas antes de intervenir.
          </p>
        </div>

        <span class="module-badge">7–9 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="attribution-scenario-title">
        <h3 id="attribution-scenario-title">Escenario directivo</h3>
        <p>
          Una unidad comercial no cumplió la meta trimestral. En el comité, algunos ejecutivos dicen que
          el equipo “no tuvo suficiente hambre comercial”. Sin embargo, durante el trimestre hubo cambios
          en la política de precios, retrasos de producto, menor disponibilidad de soporte técnico, metas
          cruzadas entre áreas y clientes que pidieron más validaciones antes de comprar. Debes diagnosticar
          qué ocurrió antes de decidir medidas.
        </p>
      </section>

      <section class="form-block" aria-labelledby="attribution-options-title">
        <h3 id="attribution-options-title" class="form-label">
          Selecciona tu diagnóstico ejecutivo inicial
        </h3>

        <p class="form-hint">
          La clave es distinguir responsabilidad individual de condiciones del sistema que pudieron moldear la conducta.
        </p>

        <div class="exercise-grid" id="attributionDiagnosisOptions">
          ${diagnosisOptions.map(option => createDiagnosisCard(option, selectedDiagnosisId)).join("")}
        </div>
      </section>

      <section class="form-block">
        <label class="form-label" for="systemWeight">
          ¿Cuánto peso crees que tuvieron factores sistémicos en el resultado?
        </label>

        <input
          class="form-control"
          id="systemWeight"
          name="systemWeight"
          type="number"
          min="0"
          max="100"
          step="1"
          inputmode="numeric"
          placeholder="Ejemplo: 70"
          value="${escapeHtml(systemWeight)}"
        />

        <p class="form-hint">
          0 significa que fue casi todo responsabilidad personal. 100 significa que el sistema explicó casi todo el resultado.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="attributionReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="attributionReflection"
          name="attributionReflection"
          maxlength="2000"
          placeholder="¿Qué causas del sistema revisarías antes de culpar al equipo? ¿Qué evidencia permitiría separar desempeño, contexto e incentivos?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una buena respuesta menciona proceso, incentivos, carga, recursos, información, coordinación, métricas y causa raíz.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-attribution">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-attribution">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="attributionFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: antes de concluir que alguien “falló”, pregunta qué condiciones hicieron
        más probable ese resultado. La responsabilidad individual se evalúa mejor después del análisis del sistema.
      </p>
    </article>
  `;
}

function createDiagnosisCard(option, selectedDiagnosisId) {
  const isSelected = selectedDiagnosisId === option.id;

  return `
    <button
      class="option-card"
      type="button"
      data-diagnosis-id="${escapeHtml(option.id)}"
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

  const diagnosisContainer = root.querySelector("#attributionDiagnosisOptions");
  const systemWeightInput = root.querySelector("#systemWeight");
  const reflectionInput = root.querySelector("#attributionReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-attribution']");
  const resetButton = root.querySelector("[data-action='reset-attribution']");

  if (
    !diagnosisContainer ||
    !systemWeightInput ||
    !reflectionInput ||
    !evaluateButton ||
    !resetButton
  ) {
    return;
  }

  const persist = () => {
    saveAnswer(MODULE_ID, {
      selectedDiagnosisId: getSelectedDiagnosisId(diagnosisContainer),
      systemWeight: parseSystemWeight(systemWeightInput.value),
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  systemWeightInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  diagnosisContainer.addEventListener("click", event => {
    const card = event.target.closest("[data-diagnosis-id]");

    if (!card) {
      return;
    }

    diagnosisContainer.querySelectorAll("[data-diagnosis-id]").forEach(item => {
      item.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");
    persist();
  });

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      selectedDiagnosisId: getSelectedDiagnosisId(diagnosisContainer),
      systemWeight: parseSystemWeight(systemWeightInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        selectedDiagnosisId: getSelectedDiagnosisId(diagnosisContainer),
        systemWeight: parseSystemWeight(systemWeightInput.value),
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

function parseSystemWeight(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getSelectedDiagnosisId(diagnosisContainer) {
  const selectedCard = diagnosisContainer.querySelector("[aria-pressed='true']");
  return selectedCard?.dataset?.diagnosisId ?? "";
}

function evaluate(answer) {
  const selectedDiagnosisId =
    typeof answer?.selectedDiagnosisId === "string"
      ? answer.selectedDiagnosisId
      : "";

  const systemWeight = answer?.systemWeight;

  if (!selectedDiagnosisId) {
    return {
      score: 0,
      error: "Debes seleccionar un diagnóstico ejecutivo antes de evaluar.",
      feedbackItems: []
    };
  }

  if (typeof systemWeight !== "number" || !Number.isFinite(systemWeight)) {
    return {
      score: 0,
      error: "Debes ingresar un peso sistémico entre 0 y 100.",
      feedbackItems: []
    };
  }

  const selectedDiagnosis = diagnosisOptions.find(option => option.id === selectedDiagnosisId);

  if (!selectedDiagnosis) {
    return {
      score: 0,
      error: "El diagnóstico seleccionado no es válido.",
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

  if (selectedDiagnosis.riskType === "calibrated") {
    score += 44;
  } else if (selectedDiagnosis.riskType === "partial") {
    score += 18;
  } else {
    score += 6;
  }

  if (systemWeight >= 55 && systemWeight <= 90) {
    score += 24;
  } else if (systemWeight > 90) {
    score += 16;
  } else if (systemWeight >= 35) {
    score += 14;
  } else {
    score += 4;
  }

  score += reflectionScore.score;

  if (selectedDiagnosis.riskType === "attribution-error") {
    score -= 18;
  }

  if (selectedDiagnosis.riskType === "calibrated" && systemWeight >= 55) {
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
    systemWeight,
    selectedDiagnosisTitle: selectedDiagnosis.title,
    selectedDiagnosisType: selectedDiagnosis.riskType,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      systemWeight,
      selectedDiagnosis,
      reflectionScore
    })
  };
}

function buildFeedbackItems({
  systemWeight,
  selectedDiagnosis,
  reflectionScore
}) {
  const items = [];

  if (selectedDiagnosis.riskType === "calibrated") {
    items.push("Tu diagnóstico considera causas sistémicas antes de atribuir el resultado a rasgos o motivación del equipo.");
  } else if (selectedDiagnosis.riskType === "partial") {
    items.push("Cambiar al líder puede ser necesario en algunos casos, pero sin causa raíz puede ocultar problemas de sistema.");
  } else {
    items.push("La explicación parece centrarse demasiado en actitud o compromiso, aumentando el riesgo de atribución fundamental.");
  }

  if (systemWeight >= 55) {
    items.push("Reconoces que el sistema pudo pesar bastante en el resultado; eso mejora la calidad del diagnóstico ejecutivo.");
  } else {
    items.push("Podrías estar subestimando cuánto influyen procesos, incentivos, recursos e información disponible.");
  }

  if (reflectionScore.wordCount >= 20) {
    items.push("La justificación aporta elementos para separar responsabilidad individual, contexto operativo y diseño organizacional.");
  } else {
    items.push("La justificación es breve; agrega procesos, incentivos, carga, recursos, coordinación y métricas.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En diagnóstico ejecutivo, pregunta: ¿qué tendría que cambiar en el sistema para que este resultado no se repita?");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#attributionFeedback");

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
      Estimaste que factores sistémicos pesaron <strong>${escapeHtml(result.systemWeight)}%</strong>
      y elegiste: <strong>${escapeHtml(result.selectedDiagnosisTitle)}</strong>.
      Tu puntaje de diagnóstico organizacional fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const diagnosisCards = root.querySelectorAll("[data-diagnosis-id]");
  const systemWeightInput = root.querySelector("#systemWeight");
  const reflectionInput = root.querySelector("#attributionReflection");
  const feedback = root.querySelector("#attributionFeedback");

  diagnosisCards.forEach(card => {
    card.setAttribute("aria-pressed", "false");
  });

  if (systemWeightInput) {
    systemWeightInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}