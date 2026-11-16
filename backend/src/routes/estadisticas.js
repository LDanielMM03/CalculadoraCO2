// =============================================================================
// routes/estadisticas.js - Ruta GET /api/estadisticas
// -----------------------------------------------------------------------------
// Devuelve promedios ANÓNIMOS de las respuestas guardadas. Acepta dos filtros
// opcionales en la URL:
//   /api/estadisticas?carrera=Ingeniería%20Civil&semestre=5
//
// Respuesta:
//   - respuestas:           cuántas respuestas hay en el grupo filtrado
//   - promedioTotal:        promedio de total_kg del grupo
//   - promedioPorCategoria: promedio de cada categoría del grupo
//   - promedioPorCarrera:   promedio de cada carrera (ver nota abajo)
//
// VERSIÓN DEL MÉTODO: solo se promedian las respuestas calculadas con el
// método vigente (VERSION_CALCULO, ver calculo.js). Las de versiones
// anteriores siguen en la base como historial, pero sus kg no son
// comparables con los actuales y no entran en ningún promedio ni conteo.
//
// ANONIMATO: si el grupo tiene menos de MINIMO_RESPUESTAS, no se devuelve
// ningún promedio; solo el número de respuestas y un mensaje. La misma regla
// se aplica a cada carrera de "promedioPorCarrera", para que una carrera con
// una sola respuesta no muestre el dato de esa persona.
//
// Limitación conocida: alguien podría intentar deducir un grupo oculto
// restando promedios visibles (por ejemplo, el promedio general menos el de
// las carreras visibles). El equipo decidió aceptar este riesgo porque los
// datos son de poca sensibilidad y documentarlo en el README.
// =============================================================================

const express = require('express');
const { consulta } = require('../db');
const { CARRERAS } = require('../validacion');
const { VERSION_CALCULO } = require('../calculo');

const router = express.Router();

// Mínimo de respuestas para mostrar un promedio sin delatar a nadie.
const MINIMO_RESPUESTAS = 5;

const MENSAJE_INSUFICIENTE =
  `No hay datos suficientes: se necesitan al menos ${MINIMO_RESPUESTAS} respuestas ` +
  'para mostrar promedios sin que se pueda identificar a nadie.';

// PostgreSQL entrega los NUMERIC como texto; aquí se convierten a número.
const aNumero = (valor) => (valor === null ? null : Number(valor));

/**
 * Lee y valida los filtros de la URL.
 * Un filtro ausente o vacío significa "todos" y se representa con null.
 * @returns {{ filtros: { carrera: string|null, semestre: number|null }, errores: string[] }}
 */
function leerFiltros(query) {
  const errores = [];
  const filtros = { carrera: null, semestre: null };

  const { carrera, semestre } = query;

  if (carrera !== undefined && carrera !== '') {
    // typeof evita listas como ?carrera=a&carrera=b
    if (typeof carrera !== 'string' || !CARRERAS.includes(carrera)) {
      errores.push('"carrera" debe ser una de las carreras del ITO.');
    } else {
      filtros.carrera = carrera;
    }
  }

  if (semestre !== undefined && semestre !== '') {
    // Solo dígitos: rechaza "5.5", "5abc", "-1", etc.
    const numero = typeof semestre === 'string' && /^\d{1,2}$/.test(semestre) ? Number(semestre) : NaN;
    if (!Number.isInteger(numero) || numero < 1 || numero > 12) {
      errores.push('"semestre" debe ser un número entero entre 1 y 12.');
    } else {
      filtros.semestre = numero;
    }
  }

  return { filtros, errores };
}

router.get('/', async (req, res) => {
  const { filtros, errores } = leerFiltros(req.query);
  if (errores.length > 0) {
    return res.status(400).json({ error: 'Los filtros no son válidos.', errores });
  }

  try {
    // Las dos consultas son PARAMETRIZADAS: los filtros viajan aparte del
    // texto SQL. "$1::text IS NULL OR ..." significa: si no hay filtro de
    // carrera, la condición se cumple para todas las filas. Ambas cuentan solo
    // la versión vigente del método de cálculo.
    //
    // Se ejecutan al mismo tiempo (Promise.all) porque no dependen entre sí.
    const [grupo, carreras] = await Promise.all([
      // 1. Promedios del grupo filtrado (carrera y semestre).
      consulta(
        `SELECT COUNT(*)::int                AS respuestas,
                ROUND(AVG(total_kg), 1)        AS total,
                ROUND(AVG(transporte_kg), 1)   AS transporte,
                ROUND(AVG(energia_kg), 1)      AS energia,
                ROUND(AVG(alimentacion_kg), 1) AS alimentacion,
                ROUND(AVG(consumo_kg), 1)      AS consumo
           FROM respuestas
          WHERE version_calculo = $3::smallint
            AND ($1::text IS NULL OR carrera = $1::text)
            AND ($2::smallint IS NULL OR semestre = $2::smallint)`,
        [filtros.carrera, filtros.semestre, VERSION_CALCULO]
      ),
      // 2. Promedio de cada carrera. Solo respeta el filtro de semestre: así
      //    se pueden comparar todas las carreras y la pantalla resalta la
      //    carrera elegida.
      consulta(
        `SELECT carrera,
                COUNT(*)::int           AS respuestas,
                ROUND(AVG(total_kg), 1) AS total
           FROM respuestas
          WHERE version_calculo = $2::smallint
            AND ($1::smallint IS NULL OR semestre = $1::smallint)
          GROUP BY carrera`,
        [filtros.semestre, VERSION_CALCULO]
      ),
    ]);

    // Sin caché: las estadísticas deben reflejar al instante cada envío nuevo.
    res.set('Cache-Control', 'no-store');

    const fila = grupo.rows[0];
    const suficientes = fila.respuestas >= MINIMO_RESPUESTAS;

    // Grupo con pocos datos: ningún promedio, solo el conteo y el aviso.
    if (!suficientes) {
      return res.json({
        filtros,
        minimo: MINIMO_RESPUESTAS,
        respuestas: fila.respuestas,
        suficientes: false,
        mensaje: MENSAJE_INSUFICIENTE,
        promedioTotal: null,
        promedioPorCategoria: null,
        promedioPorCarrera: null,
      });
    }

    // Se listan las 10 carreras, aunque no tengan respuestas, y a cada una
    // se le aplica el mismo mínimo.
    const porCarrera = new Map(carreras.rows.map((c) => [c.carrera, c]));
    const promedioPorCarrera = CARRERAS.map((carrera) => {
      const datos = porCarrera.get(carrera);
      const respuestas = datos ? datos.respuestas : 0;
      const alcanza = respuestas >= MINIMO_RESPUESTAS;
      return {
        carrera,
        respuestas,
        suficientes: alcanza,
        promedioTotal: alcanza ? aNumero(datos.total) : null,
      };
    });

    // Primero las carreras con promedio, de mayor a menor; al final las que
    // no tienen datos suficientes, en el orden de la lista oficial.
    promedioPorCarrera.sort((a, b) => {
      if (a.suficientes !== b.suficientes) return a.suficientes ? -1 : 1;
      return a.suficientes ? b.promedioTotal - a.promedioTotal : 0;
    });

    res.json({
      filtros,
      minimo: MINIMO_RESPUESTAS,
      respuestas: fila.respuestas,
      suficientes: true,
      promedioTotal: aNumero(fila.total),
      promedioPorCategoria: {
        transporte: aNumero(fila.transporte),
        energia: aNumero(fila.energia),
        alimentacion: aNumero(fila.alimentacion),
        consumo: aNumero(fila.consumo),
      },
      promedioPorCarrera,
    });
  } catch (error) {
    console.error('Fallo al calcular las estadísticas:', error.message);
    res.status(503).json({ error: 'No fue posible obtener las estadísticas. Inténtalo más tarde.' });
  }
});

module.exports = router;
