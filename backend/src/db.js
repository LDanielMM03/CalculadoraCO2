// =============================================================================
// db.js - Conexión con PostgreSQL
// -----------------------------------------------------------------------------
// Usamos un "pool" de conexiones: en lugar de abrir y cerrar una conexión en
// cada petición, se reutilizan unas cuantas conexiones abiertas. Es más rápido
// y evita saturar la base.
// =============================================================================

const { Pool } = require('pg');

// Los datos de conexión llegan como variables de entorno desde
// docker-compose.yml (que a su vez las toma del archivo .env).
const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT) || 5432,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  max: 10, // Máximo de conexiones simultáneas
});

// Si una conexión inactiva falla (por ejemplo, la base se reinicia), lo
// registramos en lugar de dejar que el proceso termine.
pool.on('error', (error) => {
  console.error('Error inesperado en una conexión de PostgreSQL:', error.message);
});

/**
 * Ejecuta una consulta SQL PARAMETRIZADA.
 *
 * Los valores nunca se pegan dentro del texto SQL; se envían por separado en
 * el arreglo "parametros" y se referencian como $1, $2, ... Así se evita la
 * inyección SQL.
 *
 * Ejemplo:
 *   consulta('SELECT * FROM respuestas WHERE semestre = $1', [5]);
 *
 * @param {string} texto       Consulta SQL con marcadores $1, $2, ...
 * @param {Array}  parametros  Valores para cada marcador
 * @returns {Promise<import('pg').QueryResult>}
 */
function consulta(texto, parametros = []) {
  return pool.query(texto, parametros);
}

/**
 * Ejecuta varias consultas como una sola TRANSACCIÓN: o se aplican todas o
 * ninguna. Todas deben usar la misma conexión, por eso se toma una del pool y
 * se le pasa a "trabajo" su propia función de consulta.
 *
 * Ejemplo:
 *   await transaccion(async (consultar) => {
 *     await consultar('UPDATE ...', [...]);
 *     await consultar('UPDATE ...', [...]);
 *   });
 *
 * @param {(consultar: Function) => Promise<T>} trabajo
 * @returns {Promise<T>}
 * @template T
 */
async function transaccion(trabajo) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await trabajo((texto, parametros = []) => cliente.query(texto, parametros));
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release(); // Devuelve la conexión al pool
  }
}

/** Cierra todas las conexiones del pool (se usa al apagar el servidor). */
function cerrar() {
  return pool.end();
}

module.exports = { consulta, transaccion, cerrar };
