import {
  completeModule,
  getModuleAnswer,
  saveModuleAnswer,
  setActiveModuleId,
  resetModule
} from "./state.js";

import { escapeHtml } from "./scoring.js";

export function renderModuleNavigation({
  modules,
  activeModuleId,
  onSelectModule
}) {
  const navigation = document.getElementById("moduleNavigation");

  if (!navigation) {
    return;
  }

  navigation.innerHTML = modules
    .map(module => createModuleButton(module, activeModuleId))
    .join("");

  navigation.addEventListener("click", event => {
    const button = event.target.closest("[data-module-navigation-id]");

    if (!button) {
      return;
    }

    const moduleId = button.dataset.moduleNavigationId;

    if (!moduleId) {
      return;
    }

    setActiveModuleId(moduleId);
    onSelectModule(moduleId);
  });
}

function createModuleButton(module, activeModuleId) {
  const isActive = module.id === activeModuleId;

  return `
    <button
      class="module-button"
      type="button"
      role="listitem"
      data-module-navigation-id="${escapeHtml(module.id)}"
      aria-current="${isActive ? "true" : "false"}"
    >
      <span class="module-button-header">
        <span class="module-button-title">
          ${escapeHtml(module.shortTitle)}
        </span>

        <span class="module-button-index">
          ${String(module.order).padStart(2, "0")}
        </span>
      </span>

      <span class="module-button-description">
        ${escapeHtml(module.description)}
      </span>
    </button>
  `;
}

export function renderActiveModule({
  module,
  container,
  refreshDashboard,
  refreshNavigation
}) {
  if (!module || !container) {
    return;
  }

  const savedAnswer = getModuleAnswer(module.id);

  container.innerHTML = module.render(savedAnswer);

  module.hydrate({
    root: container,
    saveAnswer: saveModuleAnswer,
    completeModule,
    resetModule,
    refreshDashboard,
    refreshNavigation
  });

  const heading = container.querySelector("#moduleTitle");

  if (heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
}