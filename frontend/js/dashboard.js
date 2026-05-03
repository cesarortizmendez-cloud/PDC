import { getProgressSummary, getState } from "./state.js";
import { getRiskFromScore } from "./scoring.js";

export function renderDashboard(modules) {
  const state = getState();
  const summary = getProgressSummary(modules.length);

  updateText("availableModulesMetric", String(modules.length));

  const activeModule = modules.find(module => module.id === state.activeModuleId) ?? modules[0];

  updateText(
    "activeModuleMetric",
    activeModule ? activeModule.shortTitle : "—"
  );

  updateText(
    "completedMetric",
    `${summary.completed}/${summary.total}`
  );

  updateAverageRisk(summary.averageScore);
  updateProgressBar(summary.progressPercent);
}

function updateAverageRisk(averageScore) {
  const metric = document.getElementById("averageRiskMetric");

  if (!metric) {
    return;
  }

  metric.classList.remove("risk-low", "risk-medium", "risk-high");

  if (averageScore === null) {
    metric.textContent = "Sin datos";
    return;
  }

  const riskData = getRiskFromScore(averageScore);

  metric.textContent = riskData.label.replace(" de punto ciego", "");
  metric.classList.add(riskData.textClassName);
}

function updateProgressBar(progressPercent) {
  const progressBarFill = document.getElementById("progressBarFill");
  const progressBar = progressBarFill?.parentElement;

  if (!progressBarFill || !progressBar) {
    return;
  }

  const safePercent = Math.max(0, Math.min(100, Number(progressPercent) || 0));

  progressBarFill.style.width = `${safePercent}%`;
  progressBar.setAttribute("aria-valuenow", String(safePercent));
}

function updateText(elementId, value) {
  const element = document.getElementById(elementId);

  if (!element) {
    return;
  }

  element.textContent = value;
}