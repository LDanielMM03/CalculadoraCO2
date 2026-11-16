// =============================================================================
// simulador.js - Cálculo del simulador de escenarios
// -----------------------------------------------------------------------------
// El simulador NO tiene fórmulas propias: arma una COPIA de las respuestas con
// los cambios y la pasa por calcularHuella(), el mismo cálculo de resultados.
// Nada se guarda ni se envía a la API, y las respuestas reales no cambian.
// Funciones puras: reciben datos y devuelven un resultado.
// =============================================================================

import { CONTROLES } from '../datos/simulador';

/** Valores de partida de cada control según las respuestas de la persona. */
export function valoresIniciales(respuestas) {
  return Object.fromEntries(CONTROLES.map((c) => [c.id, c.inicial(respuestas)]));
}

/** Controles que se muestran con las respuestas y los valores actuales. */
export function controlesVisibles(respuestas, valores) {
  return CONTROLES.filter((c) => !c.mostrarSi || c.mostrarSi(respuestas, valores));
}

/**
 * Devuelve una copia de las respuestas con los cambios del simulador.
 * @param {object} respuestas  Respuestas reales (no se modifican)
 * @param {object} valores     Valor de cada control, por id
 */
export function aplicarCambios(respuestas, valores) {
  const copia = { ...respuestas };

  // Transporte: los días a pie o en bici dejan de usar el medio motorizado.
  // Ejemplo: 5 días en camión y 2 a pie -> 3 días en el medio elegido.
  if (respuestas.medio !== 'a_pie_bici') {
    const dias = Number(respuestas.diasSemana);
    const motorizados = dias - valores.diasActivos;
    if (motorizados > 0) {
      copia.medio = valores.medio;
      copia.diasSemana = motorizados;
    } else {
      copia.medio = 'a_pie_bici'; // Todos los días a pie o en bici: cero emisiones.
    }
  }

  // El resto de los controles reemplaza directamente su respuesta.
  const reemplazos = [
    'kwhBimestre',
    'gasKgMes',
    'res',
    'cerdo',
    'pollo',
    'huevo',
    'lacteos',
    'horasInternet',
    'celular',
    'prendasAnio',
  ];
  for (const id of reemplazos) {
    const control = CONTROLES.find((c) => c.id === id);
    if (!control.mostrarSi || control.mostrarSi(respuestas, valores)) copia[id] = valores[id];
  }

  return copia;
}

/** kg de una actividad en un resultado (0 si esa actividad no emite). */
export function kgDeActividad(resultado, actividad) {
  return resultado.actividades.find((a) => a.id === actividad)?.kg ?? 0;
}

/**
 * Actividades cuyo ahorro muestra un control: las de "ahorroDe" (las tres
 * carnes muestran el de las comidas principales) o solo la suya.
 */
export function actividadesDeAhorro(control) {
  return control.ahorroDe ?? [control.actividad];
}

/**
 * Compara el resultado real con el simulado.
 * @returns {{ ahorroKg: number, porcentaje: number, ahorroDeActividades: (ids: string[]) => number }}
 *   ahorroKg positivo = se reduce la huella; negativo = aumenta.
 *   ahorroDeActividades suma el ahorro de varias actividades juntas.
 */
export function compararEscenario(real, simulado) {
  const ahorroKg = real.total - simulado.total;
  return {
    ahorroKg,
    porcentaje: real.total > 0 ? (ahorroKg / real.total) * 100 : 0,
    ahorroDeActividades: (ids) =>
      ids.reduce((suma, id) => suma + kgDeActividad(real, id) - kgDeActividad(simulado, id), 0),
  };
}
