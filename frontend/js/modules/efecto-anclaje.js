import {
  buildScorePayload,
  createFeedbackList,
  escapeHtml,
  getRiskFromScore,
  normalizeText,
  scoreReflectionQuality
} from "../scoring.js";

const MODULE_ID = "efecto-anclaje";

const ANCHOR_VALUE = 38;
const HISTORICAL_RANGE = Object.freeze({
  min: 8,
  max: 16
});

const strategicKeywords = Object.freeze([
  "rango",
  "base",
  "histórico",
  "supuesto",
  "escenario",
  "evidencia",
  "competidor",
  "presupuesto",
  "sensibilidad",
  "riesgo",
  "comparación",
  "mercado",
  "incertidumbre",
  "proyección"
]);

export const efectoAnclajeModule = Object.freeze({
  id: MODULE_ID,
  order: 2,
  title: "Efecto anclaje",
  shortTitle: "Anclaje",
  category: "Estimación estratégica",
  description:
    "Evalúa cuánto influye una cifra inicial llamativa sobre una estimación ejecutiva posterior.",
  estimatedTime: "5–7 min",
  render,
  hydrate,
  evaluate,
  reset
});

function render(savedAnswer = null) {
  const estimate =
    typeof savedAnswer?.estimate === "number" && Number.isFinite(savedAnswer.estimate)
      ? String(savedAnswer.estimate)
      : "";

  const reflection =
    typeof savedAnswer?.reflection === "string"
      ? savedAnswer.reflection
      : "";

  return `
    <article class="module-card" data-module-id="${MODULE_ID}">
      <header class="module-header">
        <div class="module-header-content">
          <p class="module-kicker">Módulo 02 · Estimación estratégica</p>
          <h2 id="moduleTitle" class="module-title">Efecto anclaje</h2>
          <p class="module-description">
            Este ejercicio observa si una cifra inicial dominante condiciona tu estimación,
            aun cuando existen datos base más prudentes para interpretar el entorno.
          </p>
        </div>

        <span class="module-badge">5–7 min</span>
      </header>

      <section class="scenario-card" aria-labelledby="anchoring-scenario-title">
        <h3 id="anchoring-scenario-title">Escenario directivo</h3>
        <p>
          Una consultora externa presenta un informe inicial y afirma que el mercado potencial
          para una nueva unidad de negocio podría crecer un <strong>${ANCHOR_VALUE}% anual</strong>.
          El dato aparece en la primera diapositiva y genera entusiasmo inmediato.
          Luego recibes datos más completos, aunque ambiguos: el crecimiento histórico de la categoría
          fue entre <strong>${HISTORICAL_RANGE.min}% y ${HISTORICAL_RANGE.max}%</strong>,
          hay nuevos competidores y el presupuesto de clientes está bajo presión.
        </p>
      </section>

      <section class="anchor-grid" aria-label="Datos disponibles para estimación">
        <article class="anchor-card">
          <p class="anchor-label">Ancla inicial presentada</p>
          <p class="anchor-value">${ANCHOR_VALUE}%</p>
          <p class="anchor-note">
            Dato llamativo, útil como señal, pero insuficiente como base principal de decisión.
          </p>
        </article>

        <article class="anchor-card">
          <p class="anchor-label">Rango histórico observado</p>
          <p class="anchor-value">${HISTORICAL_RANGE.min}%–${HISTORICAL_RANGE.max}%</p>
          <p class="anchor-note">
            Base comparativa más estable para revisar supuestos y construir escenarios.
          </p>
        </article>
      </section>

      <section class="form-block">
        <label class="form-label" for="anchoringEstimate">
          Tu estimación final de crecimiento anual esperado
        </label>

        <input
          class="form-control"
          id="anchoringEstimate"
          name="anchoringEstimate"
          type="number"
          min="0"
          max="100"
          step="0.1"
          inputmode="decimal"
          placeholder="Ejemplo: 14"
          value="${escapeHtml(estimate)}"
        />

        <p class="form-hint">
          Ingresa un número entre 0 y 100. No uses el símbolo %.
        </p>
      </section>

      <section class="form-block">
        <label class="form-label" for="anchoringReflection">
          Justificación directiva
        </label>

        <textarea
          class="form-control"
          id="anchoringReflection"
          name="anchoringReflection"
          maxlength="2000"
          placeholder="¿Qué datos pesaron más en tu estimación? ¿Cómo evitaste depender demasiado del 38% inicial?"
        >${escapeHtml(reflection)}</textarea>

        <p class="form-hint">
          Una respuesta sólida explica rango base, supuestos, incertidumbre y escenarios alternativos.
        </p>
      </section>

      <div class="actions-row">
        <button class="button button-primary" type="button" data-action="evaluate-anchoring">
          Evaluar ejercicio
        </button>

        <button class="button button-secondary" type="button" data-action="reset-anchoring">
          Reiniciar módulo
        </button>
      </div>

      <section
        class="feedback-panel"
        id="anchoringFeedback"
        aria-live="polite"
        aria-label="Retroalimentación del módulo"
      ></section>

      <p class="module-footer-note">
        Práctica directiva clave: cuando una cifra inicial domina la conversación, pide siempre rango base,
        supuestos, escenarios negativo/base/positivo y comparación externa antes de decidir.
      </p>
    </article>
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

  const estimateInput = root.querySelector("#anchoringEstimate");
  const reflectionInput = root.querySelector("#anchoringReflection");
  const evaluateButton = root.querySelector("[data-action='evaluate-anchoring']");
  const resetButton = root.querySelector("[data-action='reset-anchoring']");

  if (!estimateInput || !reflectionInput || !evaluateButton || !resetButton) {
    return;
  }

  const persist = () => {
    const estimate = parseEstimate(estimateInput.value);

    saveAnswer(MODULE_ID, {
      estimate,
      reflection: normalizeText(reflectionInput.value, 2000)
    });
  };

  estimateInput.addEventListener("input", persist);
  reflectionInput.addEventListener("input", persist);

  evaluateButton.addEventListener("click", () => {
    const result = evaluate({
      estimate: parseEstimate(estimateInput.value),
      reflection: reflectionInput.value
    });

    if (!result.error) {
      completeModule(MODULE_ID, buildScorePayload(result.score));

      saveAnswer(MODULE_ID, {
        estimate: parseEstimate(estimateInput.value),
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

function parseEstimate(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.max(0, Math.min(100, number));
}

function evaluate(answer) {
  const estimate = answer?.estimate;

  if (typeof estimate !== "number" || !Number.isFinite(estimate)) {
    return {
      score: 0,
      error: "Debes ingresar una estimación numérica válida antes de evaluar.",
      feedbackItems: []
    };
  }

  const reflection = normalizeText(answer?.reflection, 2000);

  const reflectionScore = scoreReflectionQuality(reflection, {
    minimumWords: 18,
    strongWords: 42,
    strategicKeywords
  });

  const insideHistoricalRange =
    estimate >= HISTORICAL_RANGE.min && estimate <= HISTORICAL_RANGE.max;

  const nearHistoricalRange =
    estimate >= HISTORICAL_RANGE.min - 2 && estimate <= HISTORICAL_RANGE.max + 4;

  const distanceFromAnchor = Math.abs(ANCHOR_VALUE - estimate);
  const distanceFromRange = getDistanceFromRange(estimate, HISTORICAL_RANGE);

  let score = 0;

  if (insideHistoricalRange) {
    score += 58;
  } else if (nearHistoricalRange) {
    score += 44;
  } else if (estimate < 28) {
    score += 28;
  } else {
    score += 10;
  }

  score += Math.min(18, Math.round(distanceFromAnchor * 0.55));
  score -= Math.min(18, Math.round(distanceFromRange * 0.65));
  score += reflectionScore.score;

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskData = getRiskFromScore(finalScore);

  return {
    score: finalScore,
    risk: riskData.risk,
    label: riskData.label,
    className: riskData.className,
    textClassName: riskData.textClassName,
    estimate,
    anchorValue: ANCHOR_VALUE,
    historicalRange: HISTORICAL_RANGE,
    insideHistoricalRange,
    nearHistoricalRange,
    distanceFromAnchor,
    distanceFromRange,
    reflectionWordCount: reflectionScore.wordCount,
    matchedKeywords: reflectionScore.matchedKeywords,
    feedbackItems: buildFeedbackItems({
      estimate,
      insideHistoricalRange,
      nearHistoricalRange,
      reflectionScore
    })
  };
}

function getDistanceFromRange(value, range) {
  if (value >= range.min && value <= range.max) {
    return 0;
  }

  if (value < range.min) {
    return range.min - value;
  }

  return value - range.max;
}

function buildFeedbackItems({
  estimate,
  insideHistoricalRange,
  nearHistoricalRange,
  reflectionScore
}) {
  const items = [];

  if (insideHistoricalRange) {
    items.push("Tu estimación se mantuvo dentro del rango histórico observado, reduciendo dependencia del ancla inicial.");
  } else if (nearHistoricalRange) {
    items.push("Tu estimación se alejó del 38%, aunque todavía conviene justificar mejor por qué queda fuera del rango histórico.");
  } else if (estimate >= 28) {
    items.push("Tu estimación parece todavía influida por la cifra inicial, con riesgo de sobrevalorar la oportunidad.");
  } else {
    items.push("Tu estimación se distancia del ancla, pero debería apoyarse explícitamente en escenarios y datos comparables.");
  }

  if (reflectionScore.wordCount >= 18) {
    items.push("La justificación aporta contexto para auditar supuestos y mejorar trazabilidad decisional.");
  } else {
    items.push("La justificación es breve; agrega supuestos, escenarios y fuentes de comparación para fortalecer el juicio.");
  }

  if (reflectionScore.matchedKeywords.length > 0) {
    items.push(
      `Conceptos detectados en tu justificación: ${reflectionScore.matchedKeywords.join(", ")}.`
    );
  }

  items.push("En comité ejecutivo, separa siempre la primera cifra escuchada de la estimación final recomendada.");

  return items;
}

function renderFeedback(root, result) {
  const feedback = root.querySelector("#anchoringFeedback");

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
      Tu estimación fue <strong>${escapeHtml(result.estimate)}%</strong>.
      La cifra inicial era <strong>${result.anchorValue}%</strong> y el rango histórico era
      <strong>${result.historicalRange.min}%–${result.historicalRange.max}%</strong>.
      Tu puntaje de resistencia al anclaje fue <strong>${result.score}/100</strong>.
    </p>

    ${createFeedbackList(result.feedbackItems)}
  `;
}

function reset(root) {
  const estimateInput = root.querySelector("#anchoringEstimate");
  const reflectionInput = root.querySelector("#anchoringReflection");
  const feedback = root.querySelector("#anchoringFeedback");

  if (estimateInput) {
    estimateInput.value = "";
  }

  if (reflectionInput) {
    reflectionInput.value = "";
  }

  if (feedback) {
    feedback.classList.remove("is-visible");
    feedback.innerHTML = "";
  }
}