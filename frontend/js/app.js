import {
  getActiveModuleId,
  getTheme,
  resetAllProgress,
  setActiveModuleId,
  setTheme,
  toggleTheme
} from "./state.js";

import {
  getDefaultModule,
  getModuleById,
  isValidModuleId,
  modules
} from "./modules/index.js";

import {
  renderActiveModule,
  renderModuleNavigation
} from "./router.js";

import { renderDashboard } from "./dashboard.js";

const moduleContainer = document.getElementById("moduleContainer");
const themeToggleButton = document.getElementById("themeToggleButton");
const resetProgressButton = document.getElementById("resetProgressButton");

boot();

function boot() {
  validateCriticalDom();
  initializeTheme();
  initializeActiveModule();
  renderApplication();
  bindGlobalEvents();
}

function validateCriticalDom() {
  const missing = [];

  if (!moduleContainer) missing.push("#moduleContainer");
  if (!themeToggleButton) missing.push("#themeToggleButton");
  if (!resetProgressButton) missing.push("#resetProgressButton");

  if (missing.length > 0) {
    throw new Error(
      `No se encontraron elementos críticos de la interfaz: ${missing.join(", ")}`
    );
  }
}

function initializeTheme() {
  const savedTheme = getTheme();
  applyTheme(savedTheme);
}

function initializeActiveModule() {
  const activeModuleId = getActiveModuleId();

  if (!isValidModuleId(activeModuleId)) {
    setActiveModuleId(getDefaultModule().id);
  }
}

function renderApplication() {
  const activeModuleId = getActiveModuleId();
  const activeModule = getModuleById(activeModuleId);

  renderModuleNavigation({
    modules,
    activeModuleId,
    onSelectModule: moduleId => {
      setActiveModuleId(moduleId);
      renderApplication();
    }
  });

  renderActiveModule({
    module: activeModule,
    container: moduleContainer,
    refreshDashboard: () => renderDashboard(modules),
    refreshNavigation: renderApplication
  });

  renderDashboard(modules);
}

function bindGlobalEvents() {
  themeToggleButton.addEventListener("click", () => {
    const nextTheme = toggleTheme();
    applyTheme(nextTheme);
  });

  resetProgressButton.addEventListener("click", () => {
    const confirmed = window.confirm(
      "¿Seguro que quieres reiniciar todo el progreso del entrenamiento?"
    );

    if (!confirmed) {
      return;
    }

    resetAllProgress();
    initializeActiveModule();
    renderApplication();
  });

  window.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      const activeElement = document.activeElement;

      if (activeElement instanceof HTMLElement) {
        activeElement.blur();
      }
    }
  });
}

function applyTheme(theme) {
  const safeTheme = theme === "dark" ? "dark" : "light";

  document.documentElement.dataset.theme = safeTheme;
  setTheme(safeTheme);

  if (themeToggleButton) {
    themeToggleButton.textContent = safeTheme === "dark" ? "Tema claro" : "Tema oscuro";
    themeToggleButton.setAttribute(
      "aria-label",
      safeTheme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"
    );
  }
}