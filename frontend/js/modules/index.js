import { sesgoConfirmacionModule } from "./sesgo-confirmacion.js";
import { efectoAnclajeModule } from "./efecto-anclaje.js";
import { excesoConfianzaModule } from "./exceso-confianza.js";
import { falaciaCostoHundidoModule } from "./falacia-costo-hundido.js";
import { pensamientoGrupoModule } from "./pensamiento-grupo.js";
import { aversionPerdidaModule } from "./aversion-perdida.js";
import { sesgoDisponibilidadModule } from "./sesgo-disponibilidad.js";
import { sesgoStatuQuoModule } from "./sesgo-statu-quo.js";
import { realismoIngenuoModule } from "./realismo-ingenuo.js";
import { negligenciaTasaBaseModule } from "./negligencia-tasa-base.js";
import { efectoHaloModule } from "./efecto-halo.js";
import { sesgoAtribucionFundamentalModule } from "./sesgo-atribucion-fundamental.js";
import { ilusionControlModule } from "./ilusion-control.js";
import { sesgoOptimismoModule } from "./sesgo-optimismo.js";
import { sesgoRetrospectivoModule } from "./sesgo-retrospectivo.js";
import { falaciaPlanificacionModule } from "./falacia-planificacion.js";
import { efectoMarcoModule } from "./efecto-marco.js";
import { sesgoAutoridadModule } from "./sesgo-autoridad.js";
import { sesgoSupervivenciaModule } from "./sesgo-supervivencia.js";
import { falsoConsensoModule } from "./falso-consenso.js";
import { maldicionConocimientoModule } from "./maldicion-conocimiento.js";
import { sesgoNegatividadModule } from "./sesgo-negatividad.js";
import { sesgoFamiliaridadModule } from "./sesgo-familiaridad.js";
import { sesgoRecenciaModule } from "./sesgo-recencia.js";
import { sesgoAccionModule } from "./sesgo-accion.js";
import { sesgoResultadoModule } from "./sesgo-resultado.js";
import { sesgoRepresentatividadModule } from "./sesgo-representatividad.js";
import { sesgoProyeccionModule } from "./sesgo-proyeccion.js";
import { sesgoNormalidadModule } from "./sesgo-normalidad.js";
import { sesgoOmisionModule } from "./sesgo-omision.js";
import { efectoDotacionModule } from "./efecto-dotacion.js";
import { efectoDunningKrugerModule } from "./efecto-dunning-kruger.js";

export const modules = Object.freeze([
  sesgoConfirmacionModule,
  efectoAnclajeModule,
  excesoConfianzaModule,
  falaciaCostoHundidoModule,
  pensamientoGrupoModule,
  aversionPerdidaModule,
  sesgoDisponibilidadModule,
  sesgoStatuQuoModule,
  realismoIngenuoModule,
  negligenciaTasaBaseModule,
  efectoHaloModule,
  sesgoAtribucionFundamentalModule,
  ilusionControlModule,
  sesgoOptimismoModule,
  sesgoRetrospectivoModule,
  falaciaPlanificacionModule,
  efectoMarcoModule,
  sesgoAutoridadModule,
  sesgoSupervivenciaModule,
  falsoConsensoModule,
  maldicionConocimientoModule,
  sesgoNegatividadModule,
  sesgoFamiliaridadModule,
  sesgoRecenciaModule,
  sesgoAccionModule, 
  sesgoResultadoModule,
  sesgoRepresentatividadModule, 
  sesgoProyeccionModule,
  sesgoNormalidadModule,
  sesgoOmisionModule, 
  efectoDotacionModule,
  efectoDunningKrugerModule
].sort((a, b) => a.order - b.order));

export function getModuleById(moduleId) {
  return modules.find(module => module.id === moduleId) ?? modules[0];
}

export function getDefaultModule() {
  return modules[0];
}

export function isValidModuleId(moduleId) {
  return modules.some(module => module.id === moduleId);
}

export function getModuleCount() {
  return modules.length;
}