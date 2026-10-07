// =============================================================================
// comparacion.js - Compara una cifra del estudiante contra el promedio
// -----------------------------------------------------------------------------
// Funciones puras: reciben números y devuelven el resultado, sin modificar
// nada más. Las usa la sección "Tú frente al promedio del Tec".
// =============================================================================

import { formatearKg } from './calculo';

/**
 * @param {number} tuyo      kg del estudiante
 * @param {number} promedio  kg promedio del grupo
 * @returns {{ sentido: 'menos'|'mas'|'igual', kg: number, porcentaje: number|null }}
 *   kg: diferencia absoluta. porcentaje: diferencia respecto al promedio,
 *   redondeada; null si el promedio es 0 (no se puede dividir entre cero).
 */
export function compararConPromedio(tuyo, promedio) {
  const diferencia = tuyo - promedio;
  const kg = Math.abs(diferencia);
  const porcentaje = promedio > 0 ? Math.round((kg / promedio) * 100) : null;

  // Menos de medio kilo o menos de 1% de diferencia cuenta como "igual".
  const igual = kg < 0.5 || porcentaje === 0;
  return { sentido: igual ? 'igual' : diferencia < 0 ? 'menos' : 'mas', kg, porcentaje };
}

/** Texto corto para una categoría: "31% menos", "12% más" o "Igual al promedio". */
export function textoDiferencia({ sentido, kg, porcentaje }) {
  if (sentido === 'igual') return kg < 0.5 ? 'Igual al promedio' : 'Casi igual al promedio';
  const palabra = sentido === 'menos' ? 'menos' : 'más';
  // Sin porcentaje (promedio en cero) se dice la diferencia en kg.
  return porcentaje === null ? `${formatearKg(kg)} kg ${palabra}` : `${porcentaje}% ${palabra}`;
}
