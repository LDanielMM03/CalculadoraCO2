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
// - Solo se recalculan las respuestas de la versión vigente del método
//   (VERSION_CALCULO). Las de versiones anteriores tienen otras preguntas
//   (por ejemplo, la versión 1 no tiene cerdo ni huevo): recalcularlas
//   obligaría a inventar respuestas, así que se conservan como estaban.
// - Las respuestas ficticias (db/ejemplos/) no tienen cuestionario, así que
//   no se tocan.
// - Usa el usuario administrador de la base (ver docker-compose.yml): el
//   usuario de la API no tiene permiso de modificar respuestas.
// =============================================================================

const { transaccion, cerrar } = require('./db');
const { kgParaGuardar, VERSION_CALCULO } = require('./calculo');
const { leerFactores } = require('./factoresEmision');

async function recalcular() {
  return transaccion(async (consultar) => {
    const factores = await leerFactores(consultar);

    // Solo las respuestas de la versión vigente que tienen el cuestionario
    // completo ("medio" es la primera pregunta); las ficticias solo traen
    // {"ficticio": true}.
    const { rows } = await consultar(
      `SELECT id, detalle FROM respuestas
        WHERE version_calculo = $1 AND detalle ? 'medio'
        ORDER BY id`,
      [VERSION_CALCULO]
    );
    // Lo que no se toca, para avisarlo al terminar.
    const omitidas = await consultar(
      `SELECT count(*) FILTER (WHERE version_calculo <> $1)::int                        AS anteriores,
              count(*) FILTER (WHERE version_calculo = $1 AND NOT (detalle ? 'medio'))::int AS ficticias
         FROM respuestas`,
      [VERSION_CALCULO]
    );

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

    return { revisadas: rows.length, actualizadas, ...omitidas.rows[0] };
  });
}

recalcular()
  .then(({ revisadas, actualizadas, anteriores, ficticias }) => {
    console.log(`Respuestas revisadas (método versión ${VERSION_CALCULO}): ${revisadas}. Actualizadas: ${actualizadas}.`);
    if (anteriores > 0) console.log(`De versiones anteriores del método, no se tocaron: ${anteriores}.`);
    if (ficticias > 0) console.log(`Sin cuestionario (ficticias), no se tocaron: ${ficticias}.`);
  })
  .catch((error) => {
    console.error('No se pudo recalcular; no se cambió nada:', error.message);
    process.exitCode = 1;
  })
  .finally(() => cerrar());
