// =============================================================================
// factoresEmision.js - Lee los factores de emisión para calcular en el servidor
// -----------------------------------------------------------------------------
// Los usan el envío de respuestas (routes/respuestas.js) y el recálculo de las
// respuestas guardadas (recalcular.js). Se leen de la base cada vez: son pocas
// filas y así un factor corregido se usa de inmediato.
// =============================================================================

const { consulta } = require('./db');

/**
 * @param {Function} [ejecutar]  Función de consulta; por defecto la del pool.
 *                               Dentro de una transacción se pasa la de esa conexión.
 * @returns {Promise<Object<string, number>>}  { clave: valor }
 */
async function leerFactores(ejecutar = consulta) {
  const resultado = await ejecutar('SELECT clave, valor FROM factores_emision');
  // PostgreSQL entrega los NUMERIC como texto; se convierten a número.
  return Object.fromEntries(resultado.rows.map((fila) => [fila.clave, Number(fila.valor)]));
}

module.exports = { leerFactores };
