// =============================================================================
// recalcular.js - Recalcula los kg de las respuestas guardadas
// -----------------------------------------------------------------------------
// Cuando el equipo corrige un factor de emisión en la base, las respuestas ya
// guardadas conservan los kg calculados con el factor anterior y las
// estadísticas mezclarían dos versiones. Como cada respuesta guarda su
// "detalle" (las respuestas del cuestionario), este script vuelve a calcular
// sus kg con los factores actuales, con el mismo código que usa la API.
//
// Uso (desde la carpeta del proyecto):
//   docker compose run --rm recalcular
//
// - Todo ocurre en una transacción: o se actualizan todas o ninguna.
// - Las respuestas ficticias (db/ejemplos/) no tienen cuestionario, así que
//   no se tocan.
// - Usa el usuario administrador de la base (ver docker-compose.yml): el
//   usuario de la API no tiene permiso de modificar respuestas.
// =============================================================================

const { transaccion, cerrar } = require('./db');
const { kgParaGuardar } = require('./calculo');
const { leerFactores } = require('./factoresEmision');

async function recalcular() {
  return transaccion(async (consultar) => {
    const factores = await leerFactores(consultar);

    // Solo las respuestas que tienen el cuestionario completo ("medio" es la
    // primera pregunta); las ficticias solo traen {"ficticio": true}.
    const { rows } = await consultar(`SELECT id, detalle FROM respuestas WHERE detalle ? 'medio' ORDER BY id`);
    const omitidas = await consultar(`SELECT count(*)::int AS n FROM respuestas WHERE NOT (detalle ? 'medio')`);

    let actualizadas = 0;
    for (const fila of rows) {
      const { kg, total } = kgParaGuardar(fila.detalle, factores);
      // Solo se escribe si algún valor cambió (IS DISTINCT FROM compara también NULL).
      const resultado = await consultar(
        `UPDATE respuestas
            SET transporte_kg = $1, energia_kg = $2, alimentacion_kg = $3, consumo_kg = $4, total_kg = $5
          WHERE id = $6
            AND (transporte_kg, energia_kg, alimentacion_kg, consumo_kg, total_kg)
                IS DISTINCT FROM ($1::numeric, $2::numeric, $3::numeric, $4::numeric, $5::numeric)`,
        [kg.transporte, kg.energia, kg.alimentacion, kg.consumo, total, fila.id]
      );
      actualizadas += resultado.rowCount;
    }

    return { revisadas: rows.length, actualizadas, omitidas: omitidas.rows[0].n };
  });
}

recalcular()
  .then(({ revisadas, actualizadas, omitidas }) => {
    console.log(`Respuestas revisadas: ${revisadas}. Actualizadas: ${actualizadas}.`);
    if (omitidas > 0) console.log(`Sin cuestionario (ficticias), no se tocaron: ${omitidas}.`);
  })
  .catch((error) => {
    console.error('No se pudo recalcular; no se cambió nada:', error.message);
    process.exitCode = 1;
  })
  .finally(() => cerrar());
