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

/** Cierra todas las conexiones del pool (se usa al apagar el servidor). */
function cerrar() {
  return pool.end();
}

module.exports = { consulta, cerrar };
