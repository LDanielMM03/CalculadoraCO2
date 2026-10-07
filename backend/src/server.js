// =============================================================================
// server.js - Punto de entrada de la API
// -----------------------------------------------------------------------------
// Crea la aplicación Express, registra las rutas y arranca el servidor.
// Nginx reenvía aquí todas las peticiones que empiezan con /api.
// =============================================================================

const express = require('express');
const { cerrar } = require('./db');
const rutaSalud = require('./routes/salud');
const rutaFactores = require('./routes/factores');
const rutaRespuestas = require('./routes/respuestas');
const rutaEstadisticas = require('./routes/estadisticas');

const PUERTO = Number(process.env.PUERTO) || 3000;

const app = express();

// No revelar que el servidor usa Express (cabecera X-Powered-By).
app.disable('x-powered-by');

// La API solo recibe peticiones a través de Nginx (un proxy). Con esto,
// req.ip es la IP que Nginx informa en X-Forwarded-For y no la de Nginx.
// Se usa únicamente para el límite de envíos por minuto.
app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// Rutas
// ---------------------------------------------------------------------------
app.use('/api/salud', rutaSalud);
app.use('/api/factores', rutaFactores);
app.use('/api/respuestas', rutaRespuestas);
app.use('/api/estadisticas', rutaEstadisticas);

// Cualquier otra ruta de /api que no exista responde 404.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ---------------------------------------------------------------------------
// Manejo de errores no previstos
// ---------------------------------------------------------------------------
// Express identifica este middleware como manejador de errores porque recibe
// cuatro parámetros. Al usuario solo se le muestra un mensaje genérico; el
// detalle técnico queda en los registros del contenedor.
app.use((error, req, res, next) => {
  // Errores al leer el cuerpo JSON: son culpa de la petición, no del servidor.
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La petición es demasiado grande.' });
  }
  console.error('Error no controlado:', error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ---------------------------------------------------------------------------
// Arranque y apagado
// ---------------------------------------------------------------------------
const servidor = app.listen(PUERTO, () => {
  console.log(`API escuchando en el puerto ${PUERTO}`);
});

// Docker envía SIGTERM al detener el contenedor. Cerramos el servidor y las
// conexiones a la base de forma ordenada antes de salir.
function apagar(senal) {
  console.log(`Señal ${senal} recibida. Cerrando la API...`);
  servidor.close(async () => {
    await cerrar();
    console.log('API detenida correctamente.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => apagar('SIGTERM'));
process.on('SIGINT', () => apagar('SIGINT'));
