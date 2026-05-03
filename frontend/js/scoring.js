export const RISK_LEVELS = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high"
});

export function clampScore(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getRiskFromScore(score) {
  const safeScore = clampScore(score);

  if (safeScore >= 76) {
    return {
      risk: RISK_LEVELS.LOW,
      label: "Bajo riesgo de punto ciego",
      className: "low",
      textClassName: "risk-low"
    };
  }

  if (safeScore >= 46) {
    return {
      risk: RISK_LEVELS.MEDIUM,
      label: "Riesgo medio de punto ciego",
      className: "medium",
      textClassName: "risk-medium"
    };
  }

  return {
    risk: RISK_LEVELS.HIGH,
    label: "Alto riesgo de punto ciego",
    className: "high",
    textClassName: "risk-high"
  };
}

export function normalizeText(value, maxLength = 2000) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function countWords(value) {
  const normalized = normalizeText(value, 4000);

  if (!normalized) {
    return 0;
  }

  return normalized.split(" ").filter(Boolean).length;
}

export function scoreReflectionQuality(text, options = {}) {
  const {
    minimumWords = 18,
    strongWords = 45,
    strategicKeywords = []
  } = options;

  const wordCount = countWords(text);

  let score = 0;

  if (wordCount >= minimumWords) {
    score += 12;
  }

  if (wordCount >= strongWords) {
    score += 10;
  }

  const normalized = normalizeText(text, 4000).toLowerCase();

  const matchedKeywords = strategicKeywords.filter(keyword =>
    normalized.includes(String(keyword).toLowerCase())
  );

  score += Math.min(18, matchedKeywords.length * 4);

  return {
    score: clampScore(score),
    wordCount,
    matchedKeywords
  };
}

export function buildScorePayload(score) {
  const safeScore = clampScore(score);
  const riskData = getRiskFromScore(safeScore);

  return {
    score: safeScore,
    risk: riskData.risk,
    label: riskData.label
  };
}

export function createFeedbackList(items) {
  if (!Array.isArray(items)) {
    return "";
  }

  const safeItems = items
    .filter(item => typeof item === "string" && item.trim().length > 0)
    .map(item => `<li>${escapeHtml(item.trim())}</li>`);

  if (safeItems.length === 0) {
    return "";
  }

  return `<ul>${safeItems.join("")}</ul>`;
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#039;");
}

export function formatPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0%";
  }

  return `${Math.round(number)}%`;
}

export function average(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return null;
  }

  const validValues = values.filter(value =>
    typeof value === "number" && Number.isFinite(value)
  );

  if (validValues.length === 0) {
    return null;
  }

  return Math.round(
    validValues.reduce((sum, value) => sum + value, 0) / validValues.length
  );
}