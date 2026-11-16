// =============================================================================
// envio.js - Prepara la respuesta anónima que se envía a POST /api/respuestas
// -----------------------------------------------------------------------------
// Convierte las respuestas del formulario (que llegan como texto) a los tipos
// que exige el servidor, y redondea los kg a 2 decimales como en la base.
// =============================================================================

import { CATEGORIAS } from './calculo';

// Preguntas cuyo valor es un número (el resto son opciones de una lista).
const NUMERICAS = ['distanciaKm', 'diasSemana', 'kwhBimestre', 'habitantes', 'gasKgMes', 'horasInternet', 'prendasAnio'];
const OPCIONES = ['medio', 'tipoGas', 'res', 'cerdo', 'pollo', 'huevo', 'lacteos', 'celular', 'computadora'];

const redondear = (n) => Math.round(n * 100) / 100;

/**
 * @param {object} respuestas  Respuestas del cuestionario
 * @param {object} resultado   Resultado de calcularHuella()
 * @returns {object} Cuerpo listo para enviar
 */
export function construirEnvio(respuestas, resultado) {
  const detalle = {};
  for (const clave of OPCIONES) detalle[clave] = respuestas[clave];
  for (const clave of NUMERICAS) detalle[clave] = Number(respuestas[clave]);

  // Si la casa no usa gas, no se envía la cantidad (aunque se haya escrito antes).
  if (respuestas.tipoGas === 'ninguno') delete detalle.gasKgMes;

  const kg = Object.fromEntries(CATEGORIAS.map((c) => [c, redondear(resultado.porCategoria[c])]));
  // El total se suma de los valores ya redondeados para que cuadre en el servidor.
  const totalKg = redondear(CATEGORIAS.reduce((suma, c) => suma + kg[c], 0));

  return {
    carrera: respuestas.carrera,
    semestre: Number(respuestas.semestre),
    kg,
    total_kg: totalKg,
    detalle,
  };
}
