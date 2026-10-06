// =============================================================================
// recomendaciones.js - Elige las 3 recomendaciones para la persona
// -----------------------------------------------------------------------------
// Pasos:
//   1. Se toma la categoría que más pesa en su huella.
//   2. De esa categoría se quedan solo las recomendaciones cuya condición
//      se cumple con sus respuestas.
//   3. Se ordenan por la actividad que atacan, de la que tiene más kg a la
//      que tiene menos, alternando actividades para no repetir la misma
//      (primero la mejor de cada actividad, luego la segunda...).
//   4. Las recomendaciones generales (sin actividad) van al final como respaldo.
// Es una función pura: recibe datos y devuelve una lista, sin modificar nada.
// =============================================================================

import { RECOMENDACIONES } from '../datos/recomendaciones';

const CANTIDAD = 3;

/**
 * @param {object} respuestas  Respuestas del cuestionario
 * @param {object} resultado   Resultado de calcularHuella()
 * @returns {Array<{id: string, texto: string, actividad: object|null}>}
 *          actividad = { nombre, kg } de la actividad que atiende, o null
 */
export function elegirRecomendaciones(respuestas, resultado) {
  const categoria = resultado.ordenadas[0].categoria;

  // Paso 2: recomendaciones de la categoría cuya condición se cumple.
  const aplicables = RECOMENDACIONES.filter(
    (rec) => rec.categoria === categoria && (!rec.aplica || rec.aplica(respuestas))
  );

  // kg de cada actividad de la persona (0 si no tiene esa actividad).
  const kgDe = (id) => resultado.actividades.find((a) => a.id === id)?.kg ?? 0;

  // Paso 3: agrupar por actividad y ordenar las actividades por kg.
  const porActividad = new Map();
  for (const rec of aplicables.filter((r) => r.actividad)) {
    if (!porActividad.has(rec.actividad)) porActividad.set(rec.actividad, []);
    porActividad.get(rec.actividad).push(rec);
  }
  const grupos = [...porActividad.entries()].sort(([a], [b]) => kgDe(b) - kgDe(a));

  // Alternar: primera recomendación de cada actividad, luego la segunda, etc.
  const ordenadas = [];
  for (let ronda = 0; grupos.some(([, recs]) => recs.length > ronda); ronda++) {
    for (const [, recs] of grupos) if (recs[ronda]) ordenadas.push(recs[ronda]);
  }

  // Paso 4: las generales al final.
  ordenadas.push(...aplicables.filter((r) => !r.actividad));

  return ordenadas.slice(0, CANTIDAD).map((rec) => {
    const actividad = resultado.actividades.find((a) => a.id === rec.actividad);
    return {
      id: rec.id,
      texto: rec.texto(respuestas),
      actividad: actividad ? { nombre: actividad.nombre, kg: actividad.kg } : null,
    };
  });
}
