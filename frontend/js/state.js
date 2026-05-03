const STORAGE_KEY = "pdc.training.state.v1";

const initialState = Object.freeze({
  activeModuleId: "sesgo-confirmacion",
  theme: "light",
  completedModules: {},
  scores: {},
  answers: {}
});

let state = loadState();

function loadState() {
  try {
    const rawState = window.localStorage.getItem(STORAGE_KEY);

    if (!rawState) {
      return structuredClone(initialState);
    }

    const parsedState = JSON.parse(rawState);

    return {
      ...structuredClone(initialState),
      ...sanitizeState(parsedState)
    };
  } catch (error) {
    console.warn("No se pudo cargar el estado local. Se usará el estado inicial.", error);
    return structuredClone(initialState);
  }
}

function sanitizeState(candidate) {
  if (!candidate || typeof candidate !== "object") {
    return structuredClone(initialState);
  }

  return {
    activeModuleId:
      typeof candidate.activeModuleId === "string"
        ? candidate.activeModuleId
        : initialState.activeModuleId,

    theme:
      candidate.theme === "dark" || candidate.theme === "light"
        ? candidate.theme
        : initialState.theme,

    completedModules:
      isPlainObject(candidate.completedModules)
        ? candidate.completedModules
        : {},

    scores:
      isPlainObject(candidate.scores)
        ? candidate.scores
        : {},

    answers:
      isPlainObject(candidate.answers)
        ? candidate.answers
        : {}
  };
}

function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function persistState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("No se pudo guardar el estado local.", error);
  }
}

export function getState() {
  return structuredClone(state);
}

export function getActiveModuleId() {
  return state.activeModuleId;
}

export function setActiveModuleId(moduleId) {
  if (typeof moduleId !== "string" || moduleId.trim().length === 0) {
    throw new TypeError("El identificador del módulo debe ser un string válido.");
  }

  state = {
    ...state,
    activeModuleId: moduleId
  };

  persistState();
}

export function getTheme() {
  return state.theme;
}

export function setTheme(theme) {
  if (theme !== "light" && theme !== "dark") {
    throw new TypeError("El tema debe ser 'light' o 'dark'.");
  }

  state = {
    ...state,
    theme
  };

  persistState();
}

export function toggleTheme() {
  const nextTheme = state.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
  return nextTheme;
}

export function saveModuleAnswer(moduleId, answerPayload) {
  if (typeof moduleId !== "string" || moduleId.trim().length === 0) {
    throw new TypeError("El identificador del módulo debe ser válido.");
  }

  state = {
    ...state,
    answers: {
      ...state.answers,
      [moduleId]: structuredClone(answerPayload)
    }
  };

  persistState();
}

export function getModuleAnswer(moduleId) {
  const answer = state.answers[moduleId];

  if (!answer) {
    return null;
  }

  return structuredClone(answer);
}

export function completeModule(moduleId, scorePayload) {
  if (typeof moduleId !== "string" || moduleId.trim().length === 0) {
    throw new TypeError("El identificador del módulo debe ser válido.");
  }

  const safeScore = normalizeScorePayload(scorePayload);

  state = {
    ...state,
    completedModules: {
      ...state.completedModules,
      [moduleId]: true
    },
    scores: {
      ...state.scores,
      [moduleId]: safeScore
    }
  };

  persistState();
}

function normalizeScorePayload(scorePayload) {
  const score =
    typeof scorePayload?.score === "number" && Number.isFinite(scorePayload.score)
      ? Math.max(0, Math.min(100, Math.round(scorePayload.score)))
      : 0;

  const risk =
    ["low", "medium", "high"].includes(scorePayload?.risk)
      ? scorePayload.risk
      : "high";

  const label =
    typeof scorePayload?.label === "string"
      ? scorePayload.label.slice(0, 120)
      : "Resultado no clasificado";

  return {
    score,
    risk,
    label,
    evaluatedAt: new Date().toISOString()
  };
}

export function resetModule(moduleId) {
  const nextCompletedModules = { ...state.completedModules };
  const nextScores = { ...state.scores };
  const nextAnswers = { ...state.answers };

  delete nextCompletedModules[moduleId];
  delete nextScores[moduleId];
  delete nextAnswers[moduleId];

  state = {
    ...state,
    completedModules: nextCompletedModules,
    scores: nextScores,
    answers: nextAnswers
  };

  persistState();
}

export function resetAllProgress() {
  state = {
    ...structuredClone(initialState),
    theme: state.theme
  };

  persistState();
}

export function getProgressSummary(totalModules) {
  const total = Number.isInteger(totalModules) && totalModules >= 0
    ? totalModules
    : 0;

  const completed = Object.values(state.completedModules).filter(Boolean).length;

  const scores = Object.values(state.scores)
    .filter(item => item && typeof item.score === "number")
    .map(item => item.score);

  const averageScore = scores.length
    ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
    : null;

  return {
    total,
    completed: Math.min(completed, total),
    averageScore,
    progressPercent: total > 0 ? Math.round((Math.min(completed, total) / total) * 100) : 0
  };
}